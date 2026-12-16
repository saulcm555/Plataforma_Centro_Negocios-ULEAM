import {
  CircleCheck,
  CircleX,
  Clock,
  Eye,
  FileText,
  Lock,
  Plus,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import { empresasRepo, suscribirseADatos, type Empresa, type EstadoEmpresa } from '@/data'
import { cx } from '@/lib/cx'
import { formatDate, formatFileSize } from '@/lib/format'
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  LoadingState,
  Modal,
  PageHeader,
  TextField,
  type BadgeTone,
} from '@/ui'
import { validar } from '@/validation'
import { calcularFechaLimite } from './plazo'
import { puedePublicar } from './puedePublicar'
import styles from './EstadoVerificacion.module.css'

const horaFormatter = new Intl.DateTimeFormat('es-EC', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/** "13/12/2026 a las 10:15". Si la fecha no es válida devuelve `null`. */
function fechaYHora(fecha: Date): string | null {
  if (Number.isNaN(fecha.getTime())) return null
  return `${formatDate(fecha)} a las ${horaFormatter.format(fecha)}`
}

interface PresentacionEstado {
  tone: BadgeTone
  badge: string
  icon: LucideIcon
}

const PRESENTACION: Record<EstadoEmpresa, PresentacionEstado> = {
  Pendiente: { tone: 'warning', badge: 'Pendiente', icon: Clock },
  Aprobada: { tone: 'success', badge: 'Aprobada', icon: ShieldCheck },
  Rechazada: { tone: 'danger', badge: 'Rechazada', icon: CircleX },
}

const ESTADOS_POSIBLES: readonly { estado: EstadoEmpresa; texto: string }[] = [
  { estado: 'Pendiente', texto: 'En revisión. No puedes publicar vacantes todavía.' },
  { estado: 'Aprobada', texto: 'Puedes publicar vacantes y gestionar postulantes.' },
  { estado: 'Rechazada', texto: 'Revisa el motivo indicado, corrige y reenvía.' },
]

const DOCUMENTO_LABELS: Record<Empresa['documentos'][number]['tipo'], string> = {
  ruc: 'Certificado RUC',
  nombramiento: 'Nombramiento del representante',
  logo: 'Logotipo',
}

function EstadoBadge({ estado }: { estado: EstadoEmpresa }) {
  return <Badge tone={PRESENTACION[estado].tone}>{PRESENTACION[estado].badge}</Badge>
}

/** Franja principal con el estado actual (Figma B2: «Tu empresa está en verificación»). */
function BannerEstado({ empresa, onVerDatos }: { empresa: Empresa; onVerDatos: () => void }) {
  const { icon: Icon } = PRESENTACION[empresa.estado]
  const enviado = fechaYHora(new Date(empresa.fechaEnvio))
  const limite = calcularFechaLimite(empresa.fechaEnvio)
  const limiteTexto = limite ? fechaYHora(limite) : null

  const contenido = {
    Pendiente: {
      titulo: 'Tu empresa está en verificación',
      texto: (
        <>
          {enviado ? `Enviado el ${enviado}. ` : ''}El Centro de Negocios responderá{' '}
          {limiteTexto ? (
            <>
              a más tardar el <strong>{limiteTexto}</strong>
            </>
          ) : (
            'en un plazo máximo'
          )}{' '}
          (48 horas laborables). Te avisaremos por correo.
        </>
      ),
    },
    Aprobada: {
      titulo: 'Tu empresa está verificada',
      texto: (
        <>
          Cumples los requisitos institucionales. Ya puedes publicar vacantes y gestionar
          postulantes.
        </>
      ),
    },
    Rechazada: {
      titulo: empresa.devueltaParaCambios
        ? 'Tu solicitud fue devuelta para cambios'
        : 'Tu solicitud fue rechazada',
      texto: (
        <>
          <strong>Motivo:</strong> {empresa.motivoRechazo || 'Los documentos requieren corrección.'}{' '}
          Corrige los datos y vuelve a enviarlos.
        </>
      ),
    },
  }[empresa.estado]

  return (
    <section
      className={cx(styles.banner, styles[`banner${empresa.estado}`])}
      aria-labelledby="estado-titulo"
    >
      <span className={styles.bannerIcon} aria-hidden="true">
        <Icon size={24} />
      </span>
      <div className={styles.bannerBody}>
        <div className={styles.bannerTitleRow}>
          <h2 id="estado-titulo" className={styles.bannerTitle}>
            {contenido.titulo}
          </h2>
          {empresa.devueltaParaCambios ? (
            <Badge tone="warning">Devuelta para cambios</Badge>
          ) : (
            <EstadoBadge estado={empresa.estado} />
          )}
        </div>
        <p>{contenido.texto}</p>
      </div>
      <Button variant="secondary" icon={<Eye size={18} />} onClick={onVerDatos}>
        Ver datos enviados
      </Button>
    </section>
  )
}

interface PasoSeguimiento {
  titulo: string
  detalle: string
  texto: string
  estado: 'hecho' | 'actual' | 'pendiente' | 'error'
}

function pasosSeguimiento(empresa: Empresa): PasoSeguimiento[] {
  const limite = calcularFechaLimite(empresa.fechaEnvio)
  const enviado = fechaYHora(new Date(empresa.fechaEnvio)) ?? 'Fecha no disponible'
  const revisado = empresa.fechaRevision ? fechaYHora(new Date(empresa.fechaRevision)) : null
  const documentos = empresa.documentos.length

  return [
    {
      titulo: 'Registro enviado',
      detalle: enviado,
      texto: `Datos legales y ${documentos} ${documentos === 1 ? 'documento recibido' : 'documentos recibidos'}.`,
      estado: 'hecho',
    },
    {
      titulo: 'Revisión del Centro de Negocios',
      detalle:
        empresa.estado === 'Pendiente'
          ? `En curso · plazo hasta ${limite ? formatDate(limite) : '48 h laborables'}`
          : 'Completada',
      texto: 'Validación del RUC y de los documentos.',
      estado: empresa.estado === 'Pendiente' ? 'actual' : 'hecho',
    },
    {
      titulo: 'Resultado: Aprobada o Rechazada',
      detalle:
        empresa.estado === 'Pendiente'
          ? 'Pendiente'
          : `${empresa.devueltaParaCambios ? 'Devuelta para cambios' : empresa.estado}${revisado ? ` · ${revisado}` : ''}`,
      texto:
        empresa.estado === 'Rechazada'
          ? 'Revisa el motivo, corrige los datos y reenvía la solicitud.'
          : empresa.estado === 'Aprobada'
            ? 'Tu empresa ya puede publicar vacantes.'
            : 'Si es Rechazada verás el motivo y podrás corregir y reenviar.',
      estado:
        empresa.estado === 'Pendiente'
          ? 'pendiente'
          : empresa.estado === 'Rechazada'
            ? 'error'
            : 'hecho',
    },
  ]
}

const ICONO_PASO: Record<PasoSeguimiento['estado'], LucideIcon> = {
  hecho: CircleCheck,
  actual: Clock,
  pendiente: ShieldCheck,
  error: CircleX,
}

const TEXTO_PASO: Record<PasoSeguimiento['estado'], string> = {
  hecho: 'Completado',
  actual: 'En curso',
  pendiente: 'Pendiente',
  error: 'Con observaciones',
}

function Seguimiento({ empresa }: { empresa: Empresa }) {
  return (
    <Card>
      <h2 className={styles.cardTitle}>Seguimiento de la verificación</h2>
      <ol className={styles.timeline}>
        {pasosSeguimiento(empresa).map((paso) => {
          const Icon = ICONO_PASO[paso.estado]
          return (
            <li key={paso.titulo} className={styles[`paso_${paso.estado}`]}>
              <Icon size={20} className={styles.pasoIcon} aria-hidden="true" />
              <div>
                <p className={styles.pasoTitulo}>
                  {paso.titulo}
                  <span className="visually-hidden"> ({TEXTO_PASO[paso.estado]})</span>
                </p>
                <p className={styles.pasoDetalle}>{paso.detalle}</p>
                <p className={styles.pasoTexto}>{paso.texto}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

function EstadosPosibles() {
  return (
    <Card>
      <h2 className={styles.cardTitle}>Estados posibles de tu empresa</h2>
      <dl className={styles.estados}>
        {ESTADOS_POSIBLES.map(({ estado, texto }) => (
          <div key={estado}>
            <dt>
              <EstadoBadge estado={estado} />
            </dt>
            <dd>{texto}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

function DatosEnviados({ empresa }: { empresa: Empresa }) {
  const filas: readonly [string, string][] = [
    ['Razón social', empresa.razonSocial],
    ['Nombre comercial', empresa.nombreComercial],
    ['RUC', empresa.ruc],
    ['Sector', empresa.sector],
    ['Ciudad', empresa.ciudad],
    ['Sitio web', empresa.sitioWeb],
    ['Contacto', empresa.contactoNombre],
    ['Correo corporativo', empresa.contactoCorreo],
    ['Celular', empresa.contactoCelular],
  ]
  return (
    <>
      <dl className={styles.datos}>
        {filas.map(([etiqueta, valor]) => (
          <div key={etiqueta}>
            <dt>{etiqueta}</dt>
            <dd>{valor || '—'}</dd>
          </div>
        ))}
      </dl>
      <h3 className={styles.datosSubtitulo}>Documentos</h3>
      {empresa.documentos.length === 0 ? (
        <p>No se adjuntaron documentos.</p>
      ) : (
        <ul className={styles.documentos}>
          {empresa.documentos.map((doc) => (
            <li key={doc.tipo}>
              <FileText size={18} aria-hidden="true" />
              <span>
                <strong>{doc.archivoNombre}</strong>
                <span className={styles.pasoTexto}>
                  {DOCUMENTO_LABELS[doc.tipo]} · {formatFileSize(doc.tamanoBytes)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/** Tarjeta inferior: vacantes bloqueadas hasta la aprobación (Figma B2) o acceso a publicar. */
function BloqueVacantes({ empresa }: { empresa: Empresa }) {
  const habilitada = puedePublicar(empresa)
  return (
    <Card>
      <div className={styles.vacantes}>
        <span className={styles.vacantesIcon} aria-hidden="true">
          {habilitada ? <Plus size={24} /> : <Lock size={24} />}
        </span>
        <h2 className={styles.vacantesTitulo}>
          {habilitada ? 'Publica tu próxima vacante' : 'Aún no puedes publicar vacantes'}
        </h2>
        <p className={styles.vacantesTexto}>
          {habilitada
            ? 'Crea una vacante o pasantía. Antes de publicarse pasa por la moderación del Centro de Negocios.'
            : 'Cuando tu empresa sea Aprobada podrás crear tu primera vacante o pasantía.'}
        </p>
        <div className={styles.vacantesAcciones}>
          {habilitada ? (
            <>
              <ButtonLink to={PATHS.empresa.nuevaVacante} icon={<Plus size={18} />}>
                Publicar vacante
              </ButtonLink>
              <ButtonLink to={PATHS.empresa.vacantes} variant="secondary">
                Ver mis vacantes
              </ButtonLink>
            </>
          ) : (
            <Button disabled icon={<Lock size={18} />} aria-describedby="publicar-ayuda">
              Publicar vacante
            </Button>
          )}
        </div>
        {!habilitada && (
          <p id="publicar-ayuda" className={styles.vacantesNota}>
            El botón «Publicar vacante» se habilita automáticamente al aprobarse la verificación.
          </p>
        )}
      </div>
    </Card>
  )
}

/** PARTE 4 – Cristopher · B2 Inicio de empresa y estado de verificación. */
export default function EstadoVerificacionPage() {
  const { user } = useSession()

  // Estados de carga y consulta
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [verDatos, setVerDatos] = useState(false)

  // Estados del formulario
  const [editando, setEditando] = useState(false)
  const [razonSocial, setRazonSocial] = useState('')
  const [sitioWeb, setSitioWeb] = useState('')
  const [contactoCorreo, setContactoCorreo] = useState('')
  const [contactoCelular, setContactoCelular] = useState('')
  const [errores, setErrores] = useState<Record<string, string | null>>({})
  const [guardando, setGuardando] = useState(false)

  // Mensajes de respuesta
  const [mensaje, setMensaje] = useState<{
    tone: 'success' | 'danger'
    title: string
    description: string
  } | null>(null)

  // Cargar empresas
  const cargarEmpresas = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const resultado = await empresasRepo.list()
      setEmpresas(resultado)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo cargar la información de la empresa.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  // Carga inicial: el estado se actualiza en .then/.catch (no de forma síncrona en el efecto),
  // igual que useDatos. `cargarEmpresas` queda para "Reintentar" y para recargar tras una acción.
  useEffect(() => {
    let vigente = true
    empresasRepo
      .list()
      .then((resultado) => {
        if (vigente) setEmpresas(resultado)
      })
      .catch((err: unknown) => {
        if (vigente) {
          setError(
            err instanceof Error ? err.message : 'No se pudo cargar la información de la empresa.',
          )
        }
      })
      .finally(() => {
        if (vigente) setLoading(false)
      })
    return () => {
      vigente = false
    }
  }, [])

  useEffect(
    () =>
      suscribirseADatos((entidad) => {
        if (entidad === 'empresas' || entidad === '*') void cargarEmpresas()
      }),
    [cargarEmpresas],
  )

  // Buscar empresa del usuario actual
  const empresa: Empresa | null = empresas.find((e: Empresa) => e.usuarioId === user?.id) ?? null

  // Iniciar corrección
  const iniciarCorreccion = (emp: Empresa) => {
    setRazonSocial(emp.razonSocial)
    setSitioWeb(emp.sitioWeb)
    setContactoCorreo(emp.contactoCorreo)
    setContactoCelular(emp.contactoCelular)
    setErrores({})
    setMensaje(null)
    setEditando(true)
  }

  // Reenviar solicitud
  const reenviarSolicitud = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!empresa) return

    const nuevos = {
      razonSocial: validar.requerido(razonSocial, 'La razón social'),
      sitioWeb: validar.url(sitioWeb),
      contactoCorreo: validar.correo(contactoCorreo),
      contactoCelular: validar.celular(contactoCelular),
    }

    setErrores(nuevos)

    if (Object.values(nuevos).some((err) => err !== null)) {
      return
    }

    setGuardando(true)
    setMensaje(null)

    try {
      await empresasRepo.update(empresa.id, {
        razonSocial: razonSocial.trim(),
        sitioWeb: sitioWeb.trim(),
        contactoCorreo: contactoCorreo.trim().toLowerCase(),
        contactoCelular: contactoCelular.trim(),
        estado: 'Pendiente',
        fechaEnvio: new Date().toISOString(),
        fechaRevision: undefined,
        devueltaParaCambios: undefined,
        motivoRechazo: undefined,
      })

      setEditando(false)

      setMensaje({
        tone: 'success',
        title: 'Solicitud reenviada',
        description: 'Tu empresa volvió a estado Pendiente para revisión.',
      })
    } catch (err) {
      setMensaje({
        tone: 'danger',
        title: 'Error al reenviar',
        description: err instanceof Error ? err.message : 'Intenta nuevamente.',
      })
    } finally {
      setGuardando(false)
    }
  }

  const habilitada = empresa ? puedePublicar(empresa) : false

  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: 'Portal empresarial', to: PATHS.empresa.inicio },
          { label: 'Inicio' },
        ]}
        title={empresa ? `Hola, ${empresa.nombreComercial || empresa.razonSocial}` : 'Inicio'}
        description="Este es el estado de tu cuenta empresarial."
        actions={
          empresa &&
          (habilitada ? (
            <ButtonLink to={PATHS.empresa.nuevaVacante} icon={<Plus size={18} />}>
              Publicar vacante
            </ButtonLink>
          ) : (
            <Button disabled icon={<Plus size={18} />} aria-describedby="publicar-ayuda">
              Publicar vacante
            </Button>
          ))
        }
      />

      <div className={styles.page}>
        {mensaje && (
          <Alert tone={mensaje.tone} title={mensaje.title} live>
            {mensaje.description}
          </Alert>
        )}

        {loading && <LoadingState label="Cargando estado de verificación…" />}

        {!loading && error && (
          <Alert
            tone="danger"
            title="Error al consultar la empresa"
            actions={
              <Button variant="secondary" onClick={() => void cargarEmpresas()}>
                Intentar nuevamente
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {!loading && !error && !empresa && (
          <Card>
            <h2 className={styles.cardTitle}>Aún no has registrado una empresa</h2>
            <p className={styles.vacantesTexto}>
              Completa el registro de tu organización para solicitar la verificación institucional.
            </p>
            <ButtonLink to={PATHS.registroEmpresa}>Registrar mi empresa</ButtonLink>
          </Card>
        )}

        {!loading && !error && empresa && (
          <>
            <BannerEstado empresa={empresa} onVerDatos={() => setVerDatos(true)} />

            {empresa.estado === 'Rechazada' && !editando && (
              <div>
                <Button onClick={() => iniciarCorreccion(empresa)}>Corregir y reenviar</Button>
              </div>
            )}

            {editando && empresa.estado === 'Rechazada' && (
              <Card>
                <h2 className={styles.cardTitle}>Corregir datos y reenviar</h2>
                <form onSubmit={reenviarSolicitud} className={styles.form} noValidate>
                  <TextField
                    label="Razón social"
                    required
                    value={razonSocial}
                    onChange={(e) => setRazonSocial(e.target.value)}
                    error={errores.razonSocial ?? undefined}
                  />
                  <TextField
                    label="Sitio web oficial"
                    required
                    value={sitioWeb}
                    onChange={(e) => setSitioWeb(e.target.value)}
                    error={errores.sitioWeb ?? undefined}
                  />
                  <div className={styles.formGrid}>
                    <TextField
                      label="Correo de contacto"
                      required
                      value={contactoCorreo}
                      onChange={(e) => setContactoCorreo(e.target.value)}
                      error={errores.contactoCorreo ?? undefined}
                    />
                    <TextField
                      label="Celular de contacto"
                      required
                      value={contactoCelular}
                      onChange={(e) => setContactoCelular(e.target.value)}
                      error={errores.contactoCelular ?? undefined}
                    />
                  </div>
                  <div className={styles.formActions}>
                    <Button type="button" variant="secondary" onClick={() => setEditando(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" loading={guardando}>
                      {guardando ? 'Reenviando…' : 'Reenviar solicitud'}
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            <div className={styles.columns}>
              <Seguimiento empresa={empresa} />
              <EstadosPosibles />
            </div>

            <BloqueVacantes empresa={empresa} />

            <Modal
              open={verDatos}
              onClose={() => setVerDatos(false)}
              title="Datos enviados para la verificación"
              size="lg"
            >
              <DatosEnviados empresa={empresa} />
            </Modal>
          </>
        )}
      </div>
    </>
  )
}
