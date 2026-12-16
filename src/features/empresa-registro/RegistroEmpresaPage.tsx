import { CircleCheck, Clock, Send, ShieldCheck, TriangleAlert, Upload } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { PATHS } from '@/app/paths'
import { registrarUsuario, useSession } from '@/auth'
import {
  CONSENTIMIENTOS_VIGENTES,
  empresasRepo,
  registrarConsentimiento,
  type DocumentoEmpresa,
} from '@/data'
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  Checkbox,
  FileInput,
  PageHeader,
  Select,
  Stepper,
  TextField,
} from '@/ui'
import { validar, type ArchivoLike } from '@/validation'
import styles from './RegistroEmpresa.module.css'

const PASOS: string[] = ['Datos de la empresa', 'Documentos habilitantes', 'Revisión y envío']

const SECTORES = [
  { value: 'Tecnología y Software', label: 'Tecnología y Software' },
  { value: 'Comercio y Retail', label: 'Comercio y Retail' },
  { value: 'Agroindustria y Pesca', label: 'Agroindustria y Pesca' },
  { value: 'Turismo y Hotelería', label: 'Turismo y Hotelería' },
  { value: 'Construcción e Ingeniería', label: 'Construcción e Ingeniería' },
  { value: 'Salud y Bienestar', label: 'Salud y Bienestar' },
  { value: 'Servicios Profesionales', label: 'Servicios Profesionales' },
  { value: 'Educación', label: 'Educación' },
]

interface FormDatos {
  razonSocial: string
  nombreComercial: string
  ruc: string
  sector: string
  sitioWeb: string
  ciudad: string
  contactoNombre: string
  contactoCorreo: string
  contactoCelular: string
  contrasena: string
  confirmarContrasena: string
}

const INITIAL_DATOS: FormDatos = {
  razonSocial: '',
  nombreComercial: '',
  ruc: '',
  sector: 'Tecnología y Software',
  sitioWeb: '',
  ciudad: 'Manta',
  contactoNombre: '',
  contactoCorreo: '',
  contactoCelular: '',
  contrasena: '',
  confirmarContrasena: '',
}

export default function RegistroEmpresaPage() {
  const navigate = useNavigate()
  const { user } = useSession()

  const [paso, setPaso] = useState(0)

  const [datos, setDatos] = useState<FormDatos>(() => ({
    ...INITIAL_DATOS,
    contactoNombre: user?.nombre ?? '',
    contactoCorreo: user?.correo ?? '',
  }))

  const [errores, setErrores] = useState<Record<string, string | null>>({})

  const [docRuc, setDocRuc] = useState<File | null>(null)
  const [docNombramiento, setDocNombramiento] = useState<File | null>(null)
  const [docLogo, setDocLogo] = useState<File | null>(null)

  const [aceptaConsentimiento, setAceptaConsentimiento] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [exito, setExito] = useState<string | null>(null)

  // Vista previa del logotipo: la URL se deriva del archivo y se libera al cambiarlo.
  const logoPreview = useMemo(() => (docLogo ? URL.createObjectURL(docLogo) : null), [docLogo])
  useEffect(() => {
    if (!logoPreview) return
    return () => URL.revokeObjectURL(logoPreview)
  }, [logoPreview])

  // Actualizar campos del formulario
  const actualizarCampo = <K extends keyof FormDatos>(campo: K, valor: FormDatos[K]) => {
    setDatos((prev) => ({ ...prev, [campo]: valor }))
    setErrores((prev) => ({ ...prev, [campo]: null }))
  }

  // Validar datos de empresa
  const validarPaso1 = async (): Promise<boolean> => {
    const nuevos: Record<string, string | null> = {
      razonSocial: validar.requerido(datos.razonSocial, 'La razón social'),
      nombreComercial: validar.requerido(datos.nombreComercial, 'El nombre comercial'),
      ruc: validar.ruc(datos.ruc),
      sector: validar.requerido(datos.sector, 'El sector'),
      sitioWeb: validar.url(datos.sitioWeb),
      ciudad: validar.requerido(datos.ciudad, 'La ciudad'),
      contactoNombre: validar.requerido(datos.contactoNombre, 'El nombre del contacto'),
      contactoCorreo: validar.correo(datos.contactoCorreo),
      contactoCelular: validar.celular(datos.contactoCelular),
    }

    if (!user) {
      nuevos.contrasena = validar.contrasena(datos.contrasena)

      nuevos.confirmarContrasena = validar.confirmarContrasena(
        datos.confirmarContrasena,
        datos.contrasena,
      )
    }

    // Verificar RUC duplicado
    if (!nuevos.ruc) {
      try {
        const empresas = await empresasRepo.list()

        if (empresas.some((empresa) => empresa.ruc.trim() === datos.ruc.trim())) {
          nuevos.ruc = 'Ya existe una empresa registrada con este RUC.'
        }
      } catch {
        setErrorGeneral('No se pudo verificar el RUC. Intenta nuevamente.')
        return false
      }
    }

    setErrores(nuevos)

    return Object.values(nuevos).every((error) => error === null)
  }

  // Validar documentos
  const validarPaso2 = (): boolean => {
    const toArchivoLike = (archivo: File | null): ArchivoLike | null =>
      archivo
        ? {
            name: archivo.name,
            size: archivo.size,
            type: archivo.type,
          }
        : null

    const nuevos: Record<string, string | null> = {
      docRuc: docRuc
        ? validar.archivo(toArchivoLike(docRuc), 'pdf')
        : 'Adjunta el certificado de RUC en formato PDF (máx. 5 MB).',

      docNombramiento: docNombramiento
        ? validar.archivo(toArchivoLike(docNombramiento), 'pdf')
        : 'Adjunta el nombramiento del representante en PDF (máx. 5 MB).',

      docLogo: docLogo
        ? validar.archivo(toArchivoLike(docLogo), 'imagen')
        : 'Adjunta el logotipo de la empresa en JPG o PNG (máx. 2 MB).',
    }

    setErrores(nuevos)

    return Object.values(nuevos).every((error) => error === null)
  }

  // Avanzar entre pasos
  const avanzar = async () => {
    setErrorGeneral(null)
    setExito(null)

    if (paso === 0) {
      const correcto = await validarPaso1()

      if (correcto) {
        setPaso(1)
      }
    } else if (paso === 1) {
      if (validarPaso2()) {
        setPaso(2)
      }
    }
  }

  // Selección de archivos
  // Selector de archivos (FileInput): guarda el primero y limpia el error del campo.
  const elegirArchivo =
    (actualizar: (archivo: File | null) => void, campo: string) => (archivos: File[]) => {
      actualizar(archivos[0] ?? null)
      setErrores((prev) => ({
        ...prev,
        [campo]: null,
      }))
    }

  // Enviar solicitud
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setErrorGeneral(null)
    setExito(null)

    const errConsentimiento = validar.consentimiento(aceptaConsentimiento)

    if (errConsentimiento) {
      setErrores({ consentimiento: errConsentimiento })
      return
    }

    if (!docRuc || !docNombramiento || !docLogo) {
      setErrorGeneral('Debes adjuntar todos los documentos solicitados.')
      setPaso(1)
      return
    }

    setEnviando(true)

    try {
      let usuarioId: string = user?.id ?? ''
      let esCuentaNueva = false

      // Registrar usuario si todavía no tiene una cuenta
      if (!usuarioId) {
        const resUsuario = await registrarUsuario({
          nombre: datos.contactoNombre.trim(),
          correo: datos.contactoCorreo.trim().toLowerCase(),
          contrasena: datos.contrasena,
          rol: 'empresa',
        })

        // registrarUsuario devuelve directamente un Usuario
        usuarioId = resUsuario.id
        esCuentaNueva = true
      }

      const documentos: DocumentoEmpresa[] = [
        {
          tipo: 'ruc',
          archivoNombre: docRuc.name,
          tamanoBytes: docRuc.size,
        },
        {
          tipo: 'nombramiento',
          archivoNombre: docNombramiento.name,
          tamanoBytes: docNombramiento.size,
        },
        {
          tipo: 'logo',
          archivoNombre: docLogo.name,
          tamanoBytes: docLogo.size,
        },
      ]

      // Crear empresa
      const empresa = await empresasRepo.create({
        usuarioId,
        razonSocial: datos.razonSocial.trim(),
        nombreComercial: datos.nombreComercial.trim(),
        ruc: datos.ruc.trim(),
        sector: datos.sector,
        sitioWeb: datos.sitioWeb.trim(),
        ciudad: datos.ciudad.trim(),
        contactoNombre: datos.contactoNombre.trim(),
        contactoCorreo: datos.contactoCorreo.trim().toLowerCase(),
        contactoCelular: datos.contactoCelular.trim(),
        estado: 'Pendiente',
        fechaEnvio: new Date().toISOString(),
        documentos,
      })

      // Registrar consentimiento
      await registrarConsentimiento(usuarioId, 'registroEmpresa', empresa.id)

      setExito(
        'Solicitud enviada correctamente. Tu empresa quedó en revisión (máximo 48 horas laborables).',
      )

      // Redireccionar según el tipo de cuenta
      if (esCuentaNueva) {
        navigate(PATHS.verificarCorreo)
      } else {
        navigate(PATHS.empresa.inicio)
      }
    } catch (err) {
      setErrorGeneral(
        err instanceof Error ? err.message : 'No se pudo completar el registro de la empresa.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className={`container ${styles.pagina}`}>
      <PageHeader
        breadcrumbs={[
          { label: 'Inicio', to: PATHS.home },
          { label: 'Portal empresarial', to: PATHS.accesoEmpresa },
          { label: 'Registro de empresa' },
        ]}
        title="Registro de la empresa"
        description="Completa los datos legales y adjunta los documentos. El Centro de Negocios verificará la información en máximo 48 horas laborables."
      />

      <div className={styles.pasos}>
        <Stepper steps={PASOS} current={paso} />
      </div>

      <div className={styles.layout}>
        <div className={styles.principal}>
          {errorGeneral && (
            <Alert tone="danger" title="No se pudo continuar" live>
              {errorGeneral}
            </Alert>
          )}

          {exito && (
            <Alert tone="success" title="Solicitud enviada" live>
              {exito}
            </Alert>
          )}

          <form onSubmit={enviar} noValidate className={styles.formulario}>
            {/* PASO 1: DATOS DE LA EMPRESA */}
            {paso === 0 && (
              <>
                <Card
                  title="Datos legales"
                  subtitle="Según el Registro Único de Contribuyentes (SRI)."
                >
                  <div className={styles.grid}>
                    <TextField
                      label="RUC"
                      required
                      inputMode="numeric"
                      value={datos.ruc}
                      onChange={(e) => actualizarCampo('ruc', e.target.value)}
                      error={errores.ruc ?? undefined}
                      hint="13 dígitos terminados en 001."
                      placeholder="1390012345001"
                    />
                    <TextField
                      label="Razón social"
                      required
                      value={datos.razonSocial}
                      onChange={(e) => actualizarCampo('razonSocial', e.target.value)}
                      error={errores.razonSocial ?? undefined}
                      placeholder="Ej. TechManabí S.A."
                    />
                    <TextField
                      label="Nombre comercial"
                      required
                      value={datos.nombreComercial}
                      onChange={(e) => actualizarCampo('nombreComercial', e.target.value)}
                      error={errores.nombreComercial ?? undefined}
                      placeholder="Ej. TechManabí"
                    />
                    <Select
                      label="Sector económico"
                      required
                      options={SECTORES}
                      value={datos.sector}
                      onChange={(e) => actualizarCampo('sector', e.target.value)}
                      error={errores.sector ?? undefined}
                    />
                    <TextField
                      label="Ciudad"
                      required
                      value={datos.ciudad}
                      onChange={(e) => actualizarCampo('ciudad', e.target.value)}
                      error={errores.ciudad ?? undefined}
                    />
                  </div>
                </Card>

                <Card title="Contacto y representante legal">
                  <div className={styles.grid}>
                    <TextField
                      label="Persona de contacto"
                      required
                      value={datos.contactoNombre}
                      onChange={(e) => actualizarCampo('contactoNombre', e.target.value)}
                      error={errores.contactoNombre ?? undefined}
                    />
                    <TextField
                      label="Correo corporativo"
                      type="email"
                      required
                      value={datos.contactoCorreo}
                      onChange={(e) => actualizarCampo('contactoCorreo', e.target.value)}
                      error={errores.contactoCorreo ?? undefined}
                      placeholder="talento@empresa.ec"
                    />
                    <TextField
                      label="Celular de contacto"
                      required
                      inputMode="tel"
                      value={datos.contactoCelular}
                      onChange={(e) => actualizarCampo('contactoCelular', e.target.value)}
                      error={errores.contactoCelular ?? undefined}
                      hint="10 dígitos que empiezan con 09."
                      placeholder="0991234567"
                    />
                    <TextField
                      label="Sitio web oficial"
                      required
                      type="url"
                      value={datos.sitioWeb}
                      onChange={(e) => actualizarCampo('sitioWeb', e.target.value)}
                      error={errores.sitioWeb ?? undefined}
                      hint="Debe iniciar con https://"
                      placeholder="https://www.miempresa.ec"
                    />
                  </div>
                </Card>

                {!user && (
                  <Card
                    title="Cuenta de acceso"
                    subtitle="Con este correo y contraseña ingresarás al portal empresarial."
                  >
                    <div className={styles.grid}>
                      <TextField
                        label="Contraseña"
                        type="password"
                        revealable
                        required
                        autoComplete="new-password"
                        value={datos.contrasena}
                        onChange={(e) => actualizarCampo('contrasena', e.target.value)}
                        error={errores.contrasena ?? undefined}
                        hint="Mín. 10 caracteres, mayúscula, minúscula, número y símbolo."
                      />
                      <TextField
                        label="Confirmar contraseña"
                        type="password"
                        revealable
                        required
                        autoComplete="new-password"
                        value={datos.confirmarContrasena}
                        onChange={(e) => actualizarCampo('confirmarContrasena', e.target.value)}
                        error={errores.confirmarContrasena ?? undefined}
                      />
                    </div>
                  </Card>
                )}

                <div className={styles.acciones}>
                  <ButtonLink to={PATHS.registro} variant="secondary">
                    Volver
                  </ButtonLink>
                  <Button type="button" onClick={() => void avanzar()}>
                    Siguiente: Documentos
                  </Button>
                </div>
              </>
            )}

            {/* PASO 2: DOCUMENTOS */}
            {paso === 1 && (
              <>
                <Card
                  title="Documentos de respaldo"
                  subtitle="PDF de máximo 5 MB. Logotipo en JPG o PNG de máximo 2 MB."
                >
                  <div className={styles.documentos}>
                    <FileInput
                      label="Certificado de RUC"
                      accept=".pdf,application/pdf"
                      hint="PDF, máximo 5 MB."
                      required
                      files={docRuc ? [docRuc] : []}
                      onFilesChange={elegirArchivo(setDocRuc, 'docRuc')}
                      error={errores.docRuc ?? undefined}
                    />
                    <FileInput
                      label="Nombramiento del representante legal"
                      accept=".pdf,application/pdf"
                      hint="PDF, máximo 5 MB."
                      required
                      files={docNombramiento ? [docNombramiento] : []}
                      onFilesChange={elegirArchivo(setDocNombramiento, 'docNombramiento')}
                      error={errores.docNombramiento ?? undefined}
                    />
                    <FileInput
                      label="Logotipo de la empresa"
                      accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                      hint="JPG o PNG, máximo 2 MB."
                      files={docLogo ? [docLogo] : []}
                      onFilesChange={elegirArchivo(setDocLogo, 'docLogo')}
                      error={errores.docLogo ?? undefined}
                    />
                    {logoPreview && (
                      <div className={styles.logoPreview}>
                        <img src={logoPreview} alt="Vista previa del logotipo" />
                        <span>Vista previa del logotipo ({docLogo?.name})</span>
                      </div>
                    )}
                  </div>
                </Card>

                <div className={styles.acciones}>
                  <Button type="button" variant="secondary" onClick={() => setPaso(0)}>
                    Anterior
                  </Button>
                  <Button type="button" onClick={() => void avanzar()}>
                    Siguiente: Revisión
                  </Button>
                </div>
              </>
            )}

            {/* PASO 3: CONSENTIMIENTO */}
            {paso === 2 && (
              <>
                <Card title="Revisión y envío">
                  <dl className={styles.resumen}>
                    <div>
                      <dt>Empresa</dt>
                      <dd>
                        {datos.razonSocial} (RUC {datos.ruc})
                      </dd>
                    </div>
                    <div>
                      <dt>Sector y ciudad</dt>
                      <dd>
                        {datos.sector} · {datos.ciudad}
                      </dd>
                    </div>
                    <div>
                      <dt>Contacto</dt>
                      <dd>
                        {datos.contactoNombre} · {datos.contactoCorreo} · {datos.contactoCelular}
                      </dd>
                    </div>
                    <div>
                      <dt>Documentos</dt>
                      <dd>
                        {[docRuc, docNombramiento, docLogo]
                          .filter((archivo): archivo is File => archivo !== null)
                          .map((archivo) => archivo.name)
                          .join(', ') || 'Ninguno'}
                      </dd>
                    </div>
                  </dl>
                </Card>

                <div className={styles.declaracion}>
                  <p className={styles.declaracionTitulo}>
                    Declaración de veracidad (versión{' '}
                    {CONSENTIMIENTOS_VIGENTES.registroEmpresa.version})
                  </p>
                  <p>{CONSENTIMIENTOS_VIGENTES.registroEmpresa.texto}</p>
                  <Checkbox
                    label="Acepto la declaración de veracidad y el tratamiento de datos de la empresa."
                    required
                    checked={aceptaConsentimiento}
                    onChange={(e) => {
                      setAceptaConsentimiento(e.target.checked)
                      setErrores((prev) => ({
                        ...prev,
                        consentimiento: null,
                      }))
                    }}
                    error={errores.consentimiento ?? undefined}
                  />
                </div>

                <div className={styles.acciones}>
                  <Button type="button" variant="secondary" onClick={() => setPaso(1)}>
                    Anterior
                  </Button>
                  <Button type="submit" loading={enviando} icon={<Send size={18} />}>
                    {enviando ? 'Enviando solicitud…' : 'Enviar a verificación'}
                  </Button>
                </div>
              </>
            )}
          </form>
        </div>

        <aside className={styles.lateral} aria-label="Información sobre la verificación">
          <Card title="¿Cómo funciona la verificación?" titleAs="h2" compact>
            <ol className={styles.comoFunciona}>
              <li>
                <Upload size={18} aria-hidden="true" />
                <span>
                  <strong>1. Envías tus datos</strong>
                  Datos legales, contacto y documentos.
                </span>
              </li>
              <li>
                <Clock size={18} aria-hidden="true" />
                <span>
                  <strong>2. Revisión del Centro</strong>
                  Máximo 48 horas laborables. Estado: Pendiente.
                </span>
              </li>
              <li>
                <ShieldCheck size={18} aria-hidden="true" />
                <span>
                  <strong>3. Resultado</strong>
                  Aprobada: ya puedes publicar. Rechazada: verás el motivo y podrás corregir.
                </span>
              </li>
            </ol>
          </Card>
          <div className={styles.aviso}>
            <TriangleAlert size={18} aria-hidden="true" />
            <div>
              <p className={styles.avisoTitulo}>Aún no puedes publicar vacantes</p>
              <p>La publicación se habilita cuando tu empresa tenga estado Aprobada.</p>
            </div>
          </div>
          {paso > 0 && (
            <p className={styles.progreso}>
              <CircleCheck size={16} aria-hidden="true" />
              Datos de la empresa completos
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}
