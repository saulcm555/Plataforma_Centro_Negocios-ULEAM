import { ArrowRight, Check, FileText, Lock, RotateCcw, ShieldCheck, Upload } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useBlocker } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import { RepositoryError, useDatos, type Empresa, type EstadoEmpresa } from '@/data'
import { opcionesSector } from '@/features/empresa-registro/sectores'
import { empresaDeUsuario } from '@/features/vacantes-empresa/vacantesEmpresa'
import { formatDate, formatFileSize, initialsOf } from '@/lib/format'
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  FileInput,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  TextField,
  useToast,
  type BadgeTone,
} from '@/ui'
import { TIPOS_ARCHIVO, validar } from '@/validation'
import {
  AVISO_VERIFICACION_EN_CURSO,
  datosDePerfil,
  guardarPerfil,
  hayCambios,
  NOMBRE_DOCUMENTO,
  sinErrores,
  validarPerfil,
  type CampoPerfil,
  type DatosPerfil,
  type DocumentoVerificado,
  type ErroresPerfil,
} from './perfilEmpresa'
import { CambioLegalModal, ReemplazarDocumentoModal } from './SolicitudesVerificacion'
import styles from './perfilEmpresa.module.css'

const ID_FORM = 'perfil-empresa'
const DOCUMENTOS_VERIFICADOS: readonly DocumentoVerificado[] = ['ruc', 'nombramiento']

const ESTADO_VERIFICACION: Record<EstadoEmpresa, { tono: BadgeTone; texto: string }> = {
  Aprobada: { tono: 'success', texto: 'Empresa verificada' },
  Pendiente: { tono: 'warning', texto: 'En verificación' },
  Rechazada: { tono: 'danger', texto: 'Verificación rechazada' },
}

const SIN_ERRORES: Partial<ErroresPerfil> = {}

function fechaCorta(iso: string | undefined): string | null {
  if (!iso) return null
  const fecha = new Date(iso)
  return Number.isNaN(fecha.getTime()) ? null : formatDate(fecha)
}

/** Texto bajo «Identidad legal»: por qué la razón social y el RUC no se editan aquí. */
function notaIdentidad(empresa: Empresa): string {
  if (empresa.estado === 'Pendiente') {
    return 'En revisión por el Centro de Negocios. Podrás solicitar otro cambio cuando responda.'
  }
  if (empresa.estado === 'Rechazada') {
    return 'La verificación fue rechazada. Corrige los datos desde «Inicio y verificación» o solicita el cambio aquí.'
  }
  const fecha = fechaCorta(empresa.fechaRevision)
  return `Verificada por el Centro de Negocios${fecha ? ` el ${fecha}` : ''}. No se edita aquí para no invalidar la verificación.`
}

/** Vista del logo: la imagen recién elegida o, si no hay, las iniciales del nombre comercial. */
function VistaLogo({ archivo, nombre }: { archivo: File | null; nombre: string }) {
  const url = useMemo(() => (archivo ? URL.createObjectURL(archivo) : null), [archivo])
  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])
  return (
    <span className={styles.logo}>
      {url ? (
        <img src={url} alt={`Vista previa del logo de ${nombre}`} />
      ) : (
        <span aria-hidden="true">{initialsOf(nombre)}</span>
      )}
    </span>
  )
}

interface FormularioProps {
  empresa: Empresa
}

function FormularioPerfil({ empresa }: FormularioProps) {
  const { showToast } = useToast()
  const original = datosDePerfil(empresa)
  const [datos, setDatos] = useState<DatosPerfil>(original)
  const [logo, setLogo] = useState<File | null>(null)
  const [errores, setErrores] = useState<Partial<ErroresPerfil>>(SIN_ERRORES)
  const [errorLogo, setErrorLogo] = useState<string | null>(null)
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [cambioLegal, setCambioLegal] = useState(false)
  const [reemplazar, setReemplazar] = useState<DocumentoVerificado | null>(null)

  const sinGuardar = hayCambios(original, datos) || logo !== null
  const enVerificacion = empresa.estado === 'Pendiente'
  const estado = ESTADO_VERIFICACION[empresa.estado]
  const logoActual = empresa.documentos.find((doc) => doc.tipo === 'logo')

  const salida = useBlocker(
    ({ currentLocation, nextLocation }) =>
      sinGuardar && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!sinGuardar) return
    const avisar = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [sinGuardar])

  function cambiar(campo: CampoPerfil, valor: string) {
    setDatos((previos) => ({ ...previos, [campo]: valor }))
    setErrores((previos) => ({ ...previos, [campo]: null }))
  }

  function elegirLogo(archivos: File[]) {
    const elegido = archivos[0] ?? null
    setErrorLogo(elegido ? validar.archivo(elegido, 'imagen') : null)
    setLogo(elegido)
  }

  function descartar() {
    setDatos(original)
    setLogo(null)
    setErrores(SIN_ERRORES)
    setErrorLogo(null)
    setErrorGuardar(null)
  }

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorGuardar(null)
    const nuevos = validarPerfil(datos)
    setErrores(nuevos)
    if (!sinErrores(nuevos) || errorLogo) {
      // Lleva el foco al primer campo con error (el logo muestra su error en el lateral).
      const primero = (Object.keys(nuevos) as CampoPerfil[]).find((campo) => nuevos[campo])
      if (primero) document.getElementsByName(primero)[0]?.focus()
      return
    }
    if (!sinGuardar) {
      showToast({ title: 'No hay cambios por guardar' })
      return
    }
    setGuardando(true)
    try {
      const guardada = await guardarPerfil(empresa.id, datos, logo)
      setDatos(datosDePerfil(guardada))
      setLogo(null)
      showToast({
        tone: 'success',
        title: 'Perfil actualizado',
        message: 'Los candidatos ya ven los datos nuevos en tus vacantes.',
      })
    } catch (causa) {
      setErrorGuardar(
        causa instanceof RepositoryError
          ? causa.message
          : 'No pudimos guardar los cambios. Revisa tu conexión e inténtalo de nuevo.',
      )
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: 'Portal empresarial', to: PATHS.empresa.inicio },
          { label: 'Perfil de empresa' },
        ]}
        title="Perfil de empresa"
        badge={<Badge tone={estado.tono}>{estado.texto}</Badge>}
        description="Mantén al día los datos que ven los candidatos y el equipo del Centro de Negocios."
        actions={
          <>
            <Button
              variant="secondary"
              icon={<RotateCcw size={18} />}
              onClick={descartar}
              disabled={!sinGuardar || guardando}
            >
              Descartar cambios
            </Button>
            <Button type="submit" form={ID_FORM} loading={guardando} icon={<Check size={18} />}>
              Guardar cambios
            </Button>
          </>
        }
      />

      <div className={styles.layout}>
        <form id={ID_FORM} className={styles.formulario} onSubmit={guardar} noValidate>
          {errorGuardar && (
            <Alert tone="danger" live title="No se guardaron los cambios">
              {errorGuardar}
            </Alert>
          )}

          <Card title="Identidad legal" subtitle={notaIdentidad(empresa)} as="section">
            <div className={`${styles.grid} ${styles.soloLectura}`}>
              <TextField
                label="Razón social"
                value={empresa.razonSocial}
                readOnly
                icon={<Lock size={16} />}
                hint="Dato verificado: se cambia con una solicitud."
              />
              <TextField
                label="RUC"
                value={empresa.ruc}
                readOnly
                icon={<Lock size={16} />}
                hint="Dato verificado: se cambia con una solicitud."
              />
            </div>
            <div className={styles.solicitud}>
              <Button
                type="button"
                variant="tertiary"
                size="sm"
                icon={<ShieldCheck size={16} />}
                onClick={() => setCambioLegal(true)}
                disabled={enVerificacion}
                aria-describedby={enVerificacion ? 'aviso-en-curso' : undefined}
              >
                Solicitar cambio de datos legales
              </Button>
              {enVerificacion && (
                <p id="aviso-en-curso" className={styles.nota}>
                  {AVISO_VERIFICACION_EN_CURSO}
                </p>
              )}
            </div>
          </Card>

          <Card
            title="Datos públicos"
            subtitle="Aparecen en tus vacantes y en el directorio de empresas."
            as="section"
          >
            <div className={styles.grid}>
              <TextField
                name="nombreComercial"
                label="Nombre comercial"
                required
                value={datos.nombreComercial}
                onChange={(e) => cambiar('nombreComercial', e.target.value)}
                error={errores.nombreComercial ?? undefined}
              />
              <Select
                name="sector"
                label="Sector económico"
                required
                options={opcionesSector(original.sector)}
                value={datos.sector}
                onChange={(e) => cambiar('sector', e.target.value)}
                error={errores.sector ?? undefined}
              />
              <TextField
                name="ciudad"
                label="Ciudad"
                required
                value={datos.ciudad}
                onChange={(e) => cambiar('ciudad', e.target.value)}
                error={errores.ciudad ?? undefined}
              />
              <TextField
                name="sitioWeb"
                label="Sitio web oficial"
                required
                type="url"
                value={datos.sitioWeb}
                onChange={(e) => cambiar('sitioWeb', e.target.value)}
                error={errores.sitioWeb ?? undefined}
                hint="Debe iniciar con https://"
              />
            </div>
          </Card>

          <Card
            title="Contacto de reclutamiento"
            subtitle="Recibe los avisos de postulaciones y las comunicaciones del Centro de Negocios."
            as="section"
          >
            <div className={styles.grid}>
              <TextField
                name="contactoNombre"
                label="Nombre del contacto"
                required
                value={datos.contactoNombre}
                onChange={(e) => cambiar('contactoNombre', e.target.value)}
                error={errores.contactoNombre ?? undefined}
              />
              <TextField
                name="contactoCorreo"
                label="Correo"
                type="email"
                required
                value={datos.contactoCorreo}
                onChange={(e) => cambiar('contactoCorreo', e.target.value)}
                error={errores.contactoCorreo ?? undefined}
              />
              <TextField
                name="contactoCelular"
                label="Celular"
                required
                inputMode="tel"
                value={datos.contactoCelular}
                onChange={(e) => cambiar('contactoCelular', e.target.value)}
                error={errores.contactoCelular ?? undefined}
                hint="10 dígitos que empiezan con 09."
              />
            </div>
          </Card>

          <Card
            title="Documentos de verificación"
            subtitle="PDF de máximo 5 MB. Reemplazar uno envía tu empresa a una nueva revisión."
            as="section"
          >
            <ul className={styles.documentos}>
              {DOCUMENTOS_VERIFICADOS.map((tipo) => {
                const doc = empresa.documentos.find((item) => item.tipo === tipo)
                return (
                  <li key={tipo} className={styles.documento}>
                    <FileText size={20} aria-hidden="true" className={styles.iconoPdf} />
                    <span className={styles.documentoTexto}>
                      <strong>{NOMBRE_DOCUMENTO[tipo]}</strong>
                      <span>
                        {doc
                          ? `${doc.archivoNombre} · ${formatFileSize(doc.tamanoBytes)}`
                          : 'Sin archivo'}
                      </span>
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      icon={<Upload size={16} />}
                      onClick={() => setReemplazar(tipo)}
                      disabled={enVerificacion}
                      aria-label={`Reemplazar ${NOMBRE_DOCUMENTO[tipo].toLowerCase()}`}
                    >
                      Reemplazar
                    </Button>
                  </li>
                )
              })}
            </ul>
            {enVerificacion && <p className={styles.nota}>{AVISO_VERIFICACION_EN_CURSO}</p>}
          </Card>
        </form>

        <aside className={styles.lateral} aria-label="Logo y vista previa">
          <Card title="Logo" subtitle="JPG o PNG, máximo 2 MB. Se ve en tus vacantes." compact>
            <div className={styles.logoActual}>
              <VistaLogo archivo={errorLogo ? null : logo} nombre={datos.nombreComercial} />
              <span className={styles.nota}>
                {logo
                  ? `Nuevo: ${logo.name} (se aplica al guardar)`
                  : logoActual
                    ? `${logoActual.archivoNombre} · ${formatFileSize(logoActual.tamanoBytes)}`
                    : 'Aún no tienes logo.'}
              </span>
            </div>
            <FileInput
              label="Cambiar logo"
              accept={TIPOS_ARCHIVO.imagen.accept}
              hint="JPG o PNG, máximo 2 MB."
              files={logo ? [logo] : []}
              onFilesChange={elegirLogo}
              error={errorLogo ?? undefined}
            />
          </Card>

          <Card title="Así te ven los candidatos" compact>
            <div className={styles.vistaPrevia}>
              <VistaLogo archivo={errorLogo ? null : logo} nombre={datos.nombreComercial} />
              <span className={styles.documentoTexto}>
                <strong>{datos.nombreComercial.trim() || empresa.razonSocial}</strong>
                <span>{[datos.sector, datos.ciudad].filter((t) => t.trim()).join(' · ')}</span>
                {empresa.estado === 'Aprobada' && <Badge tone="success">Empresa verificada</Badge>}
              </span>
            </div>
          </Card>

          <Card title="Estado de verificación" compact>
            <p className={styles.estado}>
              <Badge tone={estado.tono}>{estado.texto}</Badge>
              {empresa.estado === 'Aprobada' && fechaCorta(empresa.fechaRevision) && (
                <span className={styles.nota}>Desde el {fechaCorta(empresa.fechaRevision)}</span>
              )}
            </p>
            <ButtonLink
              to={PATHS.empresa.inicio}
              variant="tertiary"
              size="sm"
              icon={<ArrowRight size={16} />}
            >
              Ver detalle de verificación
            </ButtonLink>
          </Card>
        </aside>
      </div>

      {cambioLegal && <CambioLegalModal empresa={empresa} onClose={() => setCambioLegal(false)} />}
      {reemplazar && (
        <ReemplazarDocumentoModal
          empresaId={empresa.id}
          tipo={reemplazar}
          onClose={() => setReemplazar(null)}
        />
      )}
      <Modal
        open={salida.state === 'blocked'}
        onClose={() => salida.reset?.()}
        title="¿Salir sin guardar?"
        description="Si sales ahora, perderás los cambios que hiciste en el perfil de la empresa."
        footer={
          <>
            <Button variant="danger" onClick={() => salida.proceed?.()}>
              Salir sin guardar
            </Button>
            <Button onClick={() => salida.reset?.()}>Seguir editando</Button>
          </>
        }
      />
    </>
  )
}

/** B6 · Perfil de empresa: datos públicos, contacto y logo; los datos legales van a verificación. */
export default function PerfilEmpresaPage() {
  const { user } = useSession()
  const usuarioId = user?.id ?? ''
  const { estado, datos, error, recargar } = useDatos(
    () => empresaDeUsuario(usuarioId),
    [usuarioId],
    { escuchar: ['empresas'] },
  )

  if (estado === 'cargando' && datos === undefined) {
    return <LoadingState label="Cargando el perfil de la empresa…" />
  }
  if (estado === 'error' && datos === undefined) {
    return (
      <ErrorState
        title="No pudimos cargar el perfil de la empresa"
        description={error ?? undefined}
        actions={
          <Button icon={<RotateCcw size={18} />} onClick={recargar}>
            Reintentar
          </Button>
        }
      />
    )
  }
  if (!datos) {
    return (
      <EmptyState
        title="Aún no has registrado una empresa"
        description="Completa el registro de tu organización para tener un perfil."
        actions={<ButtonLink to={PATHS.registroEmpresa}>Registrar mi empresa</ButtonLink>}
      />
    )
  }
  // `key`: si cambia la empresa de la sesión, el formulario empieza de nuevo con sus datos.
  return <FormularioPerfil key={datos.id} empresa={datos} />
}
