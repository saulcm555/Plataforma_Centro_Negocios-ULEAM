
import { useEffect, useState, type FormEvent, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router'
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
  Card,
  PageHeader,
  Select,
  Stepper,
  TextField,
} from '@/ui'
import { validar, type ArchivoLike } from '@/validation'

const PASOS: string[] = [
  'Datos de la empresa',
  'Documentos habilitantes',
  'Revisión y envío',
]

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

  const [logoPreview, setLogoPreview] = useState<string | null>(null)

  const [aceptaConsentimiento, setAceptaConsentimiento] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [exito, setExito] = useState<string | null>(null)

  // Vista previa del logotipo
  useEffect(() => {
    if (!docLogo) {
      setLogoPreview(null)
      return
    }

    const url = URL.createObjectURL(docLogo)
    setLogoPreview(url)

    return () => URL.revokeObjectURL(url)
  }, [docLogo])

  // Actualizar campos del formulario
  const actualizarCampo = <K extends keyof FormDatos>(
    campo: K,
    valor: FormDatos[K],
  ) => {
    setDatos((prev) => ({ ...prev, [campo]: valor }))
    setErrores((prev) => ({ ...prev, [campo]: null }))
  }

  // Validar datos de empresa
  const validarPaso1 = async (): Promise<boolean> => {
    const nuevos: Record<string, string | null> = {
      razonSocial: validar.requerido(datos.razonSocial, 'La razón social'),
      nombreComercial: validar.requerido(
        datos.nombreComercial,
        'El nombre comercial',
      ),
      ruc: validar.ruc(datos.ruc),
      sector: validar.requerido(datos.sector, 'El sector'),
      sitioWeb: validar.url(datos.sitioWeb),
      ciudad: validar.requerido(datos.ciudad, 'La ciudad'),
      contactoNombre: validar.requerido(
        datos.contactoNombre,
        'El nombre del contacto',
      ),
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
  const seleccionarArchivo = (
    e: ChangeEvent<HTMLInputElement>,
    actualizar: (archivo: File | null) => void,
    campo: string,
  ) => {
    const archivo = e.target.files?.[0] ?? null

    actualizar(archivo)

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
      await registrarConsentimiento(
        usuarioId,
        'registroEmpresa',
        empresa.id,
      )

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
        err instanceof Error
          ? err.message
          : 'No se pudo completar el registro de la empresa.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div
      style={{
        maxWidth: 780,
        margin: '0 auto',
        padding: '1.5rem 1rem 3rem',
      }}
    >
      <PageHeader title="Registro de empresa" />

      <p style={{ color: 'var(--color-text-muted, #64748b)' }}>
        Registra tu organización para publicar vacantes y participar en ferias
        laborales ULEAM.
      </p>

      <div style={{ marginBottom: '1.5rem' }}>
        <Stepper steps={PASOS} current={paso} />
      </div>

      {errorGeneral && (
        <div style={{ marginBottom: '1rem' }}>
          <Alert tone="danger" title="No se pudo continuar">
            {errorGeneral}
          </Alert>
        </div>
      )}

      {exito && (
        <div style={{ marginBottom: '1rem' }}>
          <Alert tone="success" title="Solicitud enviada">
            {exito}
          </Alert>
        </div>
      )}

      <Card>
        <form onSubmit={enviar} noValidate>
          {/* PASO 1: DATOS DE LA EMPRESA */}
          {paso === 0 && (
            <div style={{ display: 'grid', gap: '1rem' }}>
              <TextField
                label="Razón social"
                required
                value={datos.razonSocial}
                onChange={(e) =>
                  actualizarCampo('razonSocial', e.target.value)
                }
                error={errores.razonSocial ?? undefined}
                placeholder="Ej. TechManabí S.A."
              />

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1rem',
                }}
              >
                <TextField
                  label="Nombre comercial"
                  required
                  value={datos.nombreComercial}
                  onChange={(e) =>
                    actualizarCampo('nombreComercial', e.target.value)
                  }
                  error={errores.nombreComercial ?? undefined}
                  placeholder="Ej. TechManabí"
                />

                <div>
                  <TextField
                    label="RUC"
                    required
                    value={datos.ruc}
                    onChange={(e) =>
                      actualizarCampo('ruc', e.target.value)
                    }
                    error={errores.ruc ?? undefined}
                    placeholder="1390012345001"
                  />
                  <small>13 dígitos terminados en 001</small>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1rem',
                }}
              >
                <Select
                  label="Sector productivo"
                  required
                  options={SECTORES}
                  value={datos.sector}
                  onChange={(e) =>
                    actualizarCampo('sector', e.target.value)
                  }
                  error={errores.sector ?? undefined}
                />

                <TextField
                  label="Ciudad"
                  required
                  value={datos.ciudad}
                  onChange={(e) =>
                    actualizarCampo('ciudad', e.target.value)
                  }
                  error={errores.ciudad ?? undefined}
                />
              </div>

              <div>
                <TextField
                  label="Sitio web oficial"
                  required
                  value={datos.sitioWeb}
                  onChange={(e) =>
                    actualizarCampo('sitioWeb', e.target.value)
                  }
                  error={errores.sitioWeb ?? undefined}
                  placeholder="https://www.miempresa.ec"
                />
                <small>Debe iniciar con https://</small>
              </div>

              <TextField
                label="Nombre de la persona de contacto"
                required
                value={datos.contactoNombre}
                onChange={(e) =>
                  actualizarCampo('contactoNombre', e.target.value)
                }
                error={errores.contactoNombre ?? undefined}
              />

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1rem',
                }}
              >
                <TextField
                  label="Correo corporativo"
                  type="email"
                  required
                  value={datos.contactoCorreo}
                  onChange={(e) =>
                    actualizarCampo('contactoCorreo', e.target.value)
                  }
                  error={errores.contactoCorreo ?? undefined}
                  placeholder="talento@empresa.ec"
                />

                <TextField
                  label="Celular de contacto"
                  required
                  value={datos.contactoCelular}
                  onChange={(e) =>
                    actualizarCampo('contactoCelular', e.target.value)
                  }
                  error={errores.contactoCelular ?? undefined}
                  placeholder="0991234567"
                />
              </div>

              {!user && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <TextField
                      label="Contraseña"
                      type="password"
                      required
                      value={datos.contrasena}
                      onChange={(e) =>
                        actualizarCampo('contrasena', e.target.value)
                      }
                      error={errores.contrasena ?? undefined}
                    />
                    <small>
                      Mín. 10 caracteres, mayúscula, minúscula, número y
                      símbolo.
                    </small>
                  </div>

                  <TextField
                    label="Confirmar contraseña"
                    type="password"
                    required
                    value={datos.confirmarContrasena}
                    onChange={(e) =>
                      actualizarCampo('confirmarContrasena', e.target.value)
                    }
                    error={errores.confirmarContrasena ?? undefined}
                  />
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: '0.5rem',
                }}
              >
                <Link to={PATHS.registro}>Volver</Link>

                <Button type="button" onClick={() => void avanzar()}>
                  Siguiente: Documentos
                </Button>
              </div>
            </div>
          )}

          {/* PASO 2: DOCUMENTOS */}
          {paso === 1 && (
            <div style={{ display: 'grid', gap: '1.25rem' }}>
              <div>
                <label htmlFor="docRuc">
                  Certificado de RUC (PDF, máx. 5 MB)
                </label>
                <input
                  id="docRuc"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) =>
                    seleccionarArchivo(e, setDocRuc, 'docRuc')
                  }
                />
                {errores.docRuc && (
                  <p style={{ color: 'red' }}>{errores.docRuc}</p>
                )}
                {docRuc && <small>{docRuc.name}</small>}
              </div>

              <div>
                <label htmlFor="docNombramiento">
                  Nombramiento del representante legal (PDF, máx. 5 MB)
                </label>
                <input
                  id="docNombramiento"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) =>
                    seleccionarArchivo(
                      e,
                      setDocNombramiento,
                      'docNombramiento',
                    )
                  }
                />
                {errores.docNombramiento && (
                  <p style={{ color: 'red' }}>
                    {errores.docNombramiento}
                  </p>
                )}
                {docNombramiento && (
                  <small>{docNombramiento.name}</small>
                )}
              </div>

              <div>
                <label htmlFor="docLogo">
                  Logotipo de la empresa (JPG o PNG, máx. 2 MB)
                </label>
                <input
                  id="docLogo"
                  type="file"
                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                  onChange={(e) =>
                    seleccionarArchivo(e, setDocLogo, 'docLogo')
                  }
                />
                {errores.docLogo && (
                  <p style={{ color: 'red' }}>{errores.docLogo}</p>
                )}
              </div>

              {logoPreview && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <img
                    src={logoPreview}
                    alt="Vista previa del logotipo"
                    style={{
                      width: 72,
                      height: 72,
                      objectFit: 'contain',
                      borderRadius: 8,
                      border: '1px solid var(--color-border, #e2e8f0)',
                      padding: 4,
                    }}
                  />

                  <span style={{ fontSize: '0.875rem' }}>
                    Vista previa del logotipo ({docLogo?.name})
                  </span>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: '0.5rem',
                }}
              >
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setPaso(0)}
                >
                  Anterior
                </Button>

                <Button type="button" onClick={() => void avanzar()}>
                  Siguiente: Revisión
                </Button>
              </div>
            </div>
          )}

          {/* PASO 3: CONSENTIMIENTO */}
          {paso === 2 && (
            <div style={{ display: 'grid', gap: '1rem' }}>
              <Alert tone="info" title="Resumen de solicitud">
                <p style={{ margin: 0 }}>
                  <strong>{datos.razonSocial}</strong> (RUC: {datos.ruc}) ·{' '}
                  {datos.sector} · {datos.ciudad}
                </p>

                <p style={{ margin: '0.25rem 0 0' }}>
                  Contacto: {datos.contactoNombre} ({datos.contactoCorreo} /{' '}
                  {datos.contactoCelular})
                </p>
              </Alert>

              <div
                style={{
                  padding: '0.875rem',
                  borderRadius: 8,
                  background: 'var(--color-surface-alt, #f8fafc)',
                  border: '1px solid var(--color-border, #e2e8f0)',
                  fontSize: '0.875rem',
                }}
              >
                <p style={{ margin: '0 0 0.5rem', fontWeight: 600 }}>
                  Declaración de veracidad (versión{' '}
                  {CONSENTIMIENTOS_VIGENTES.registroEmpresa.version})
                </p>

                <p style={{ margin: '0 0 0.75rem' }}>
                  {CONSENTIMIENTOS_VIGENTES.registroEmpresa.texto}
                </p>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.5rem',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={aceptaConsentimiento}
                    onChange={(e) => {
                      setAceptaConsentimiento(e.target.checked)
                      setErrores((prev) => ({
                        ...prev,
                        consentimiento: null,
                      }))
                    }}
                  />

                  Acepto la declaración de veracidad y el tratamiento de
                  datos de la empresa.
                </label>

                {errores.consentimiento && (
                  <p style={{ color: 'red' }}>
                    {errores.consentimiento}
                  </p>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: '0.5rem',
                }}
              >
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setPaso(1)}
                >
                  Anterior
                </Button>

                <Button type="submit" disabled={enviando}>
                  {enviando
                    ? 'Enviando solicitud…'
                    : 'Enviar solicitud de verificación'}
                </Button>
              </div>
            </div>
          )}
        </form>
      </Card>
    </div>
  )
}
