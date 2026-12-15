import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PATHS } from '@/app/paths'
import { registrarUsuario, useSession } from '@/auth'
import {
  CONSENTIMIENTOS_VIGENTES,
  empresasRepo,
  registrarConsentimiento,
  type DocumentoEmpresa,
} from '@/data'
import { PublicLayout } from '@/layouts'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  FileInput,
  PageHeader,
  Select,
  Stepper,
  TextField,
  useToast,
} from '@/ui'
import { validar, type ArchivoLike } from '@/validation'

const PASOS = [
  { id: 'datos', label: 'Datos de la empresa' },
  { id: 'documentos', label: 'Documentos habilitantes' },
  { id: 'consentimiento', label: 'Revisión y envío' },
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
  const { toast } = useToast()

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

  useEffect(() => {
    if (!docLogo) {
      setLogoPreview(null)
      return
    }
    const url = URL.createObjectURL(docLogo)
    setLogoPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [docLogo])

  const actualizarCampo = <K extends keyof FormDatos>(campo: K, valor: FormDatos[K]) => {
    setDatos((prev) => ({ ...prev, [campo]: valor }))
    setErrores((prev) => ({ ...prev, [campo]: null }))
  }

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
      const empresas = await empresasRepo.list()
      if (empresas.some((e) => e.ruc.trim() === datos.ruc.trim())) {
        nuevos.ruc = 'Ya existe una empresa registrada con este RUC.'
      }
    }

    setErrores(nuevos)
    return Object.values(nuevos).every((e) => e === null)
  }

  const validarPaso2 = (): boolean => {
    const toArchivoLike = (f: File | null): ArchivoLike | null =>
      f ? { name: f.name, size: f.size, type: f.type } : null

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
    return Object.values(nuevos).every((e) => e === null)
  }

  const avanzar = async () => {
    setErrorGeneral(null)
    if (paso === 0) {
      const ok = await validarPaso1()
      if (ok) setPaso(1)
    } else if (paso === 1) {
      if (validarPaso2()) setPaso(2)
    }
  }

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setErrorGeneral(null)

    const errConsentimiento = validar.consentimiento(aceptaConsentimiento)
    if (errConsentimiento) {
      setErrores({ consentimiento: errConsentimiento })
      return
    }

    setEnviando(true)
    try {
      let usuarioId = user?.id
      let esCuentaNueva = false

      if (!usuarioId) {
        const resUsuario = await registrarUsuario({
          nombre: datos.contactoNombre.trim(),
          correo: datos.contactoCorreo.trim().toLowerCase(),
          contrasena: datos.contrasena,
          rol: 'empresa',
        })
        if (!resUsuario.ok) {
          setErrorGeneral(resUsuario.error)
          setPaso(0)
          return
        }
        usuarioId = resUsuario.usuario.id
        esCuentaNueva = true
      }

      const documentos: DocumentoEmpresa[] = [
        { tipo: 'ruc', archivoNombre: docRuc!.name, tamanoBytes: docRuc!.size },
        {
          tipo: 'nombramiento',
          archivoNombre: docNombramiento!.name,
          tamanoBytes: docNombramiento!.size,
        },
        { tipo: 'logo', archivoNombre: docLogo!.name, tamanoBytes: docLogo!.size },
      ]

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

      await registrarConsentimiento({
        usuarioId,
        tipo: 'registroEmpresa',
        referenciaId: empresa.id,
      })

      toast({
        tone: 'success',
        title: 'Solicitud enviada',
        description: 'Tu empresa quedó en revisión (máximo 48 horas laborables).',
      })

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
    <PublicLayout>
      <div style={{ maxWidth: 780, margin: '0 auto', padding: '1.5rem 1rem 3rem' }}>
        <PageHeader
          title="Registro de empresa"
          subtitle="Registra tu organización para publicar vacantes y participar en ferias laborales ULEAM."
        />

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

        <Card>
          <form onSubmit={enviar} noValidate>
            {paso === 0 && (
              <div style={{ display: 'grid', gap: '1rem' }}>
                <TextField
                  label="Razón social"
                  required
                  value={datos.razonSocial}
                  onChange={(e) => actualizarCampo('razonSocial', e.target.value)}
                  error={errores.razonSocial ?? undefined}
                  placeholder="Ej. TechManabí S.A."
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <TextField
                    label="Nombre comercial"
                    required
                    value={datos.nombreComercial}
                    onChange={(e) => actualizarCampo('nombreComercial', e.target.value)}
                    error={errores.nombreComercial ?? undefined}
                    placeholder="Ej. TechManabí"
                  />
                  <TextField
                    label="RUC"
                    required
                    value={datos.ruc}
                    onChange={(e) => actualizarCampo('ruc', e.target.value)}
                    error={errores.ruc ?? undefined}
                    helperText="13 dígitos terminados en 001"
                    placeholder="1390012345001"
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <Select
                    label="Sector productivo"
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
                <TextField
                  label="Sitio web oficial"
                  required
                  value={datos.sitioWeb}
                  onChange={(e) => actualizarCampo('sitioWeb', e.target.value)}
                  error={errores.sitioWeb ?? undefined}
                  helperText="Debe iniciar con https://"
                  placeholder="https://www.miempresa.ec"
                />
                <TextField
                  label="Nombre de la persona de contacto"
                  required
                  value={datos.contactoNombre}
                  onChange={(e) => actualizarCampo('contactoNombre', e.target.value)}
                  error={errores.contactoNombre ?? undefined}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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
                    value={datos.contactoCelular}
                    onChange={(e) => actualizarCampo('contactoCelular', e.target.value)}
                    error={errores.contactoCelular ?? undefined}
                    placeholder="0991234567"
                  />
                </div>

                {!user && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <TextField
                      label="Contraseña"
                      type="password"
                      required
                      value={datos.contrasena}
                      onChange={(e) => actualizarCampo('contrasena', e.target.value)}
                      error={errores.contrasena ?? undefined}
                      helperText="Mín. 10 caracteres, mayúscula, minúscula, número y símbolo"
                    />
                    <TextField
                      label="Confirmar contraseña"
                      type="password"
                      required
                      value={datos.confirmarContrasena}
                      onChange={(e) => actualizarCampo('confirmarContrasena', e.target.value)}
                      error={errores.confirmarContrasena ?? undefined}
                    />
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                  <Link to={PATHS.registro}>Volver</Link>
                  <Button type="button" onClick={avanzar}>
                    Siguiente: Documentos
                  </Button>
                </div>
              </div>
            )}

            {paso === 1 && (
              <div style={{ display: 'grid', gap: '1.25rem' }}>
                <FileInput
                  label="Certificado de RUC (PDF, máx. 5 MB)"
                  accept=".pdf,application/pdf"
                  file={docRuc}
                  onFileChange={(f) => {
                    setDocRuc(f)
                    setErrores((prev) => ({ ...prev, docRuc: null }))
                  }}
                  error={errores.docRuc ?? undefined}
                />
                <FileInput
                  label="Nombramiento del representante legal (PDF, máx. 5 MB)"
                  accept=".pdf,application/pdf"
                  file={docNombramiento}
                  onFileChange={(f) => {
                    setDocNombramiento(f)
                    setErrores((prev) => ({ ...prev, docNombramiento: null }))
                  }}
                  error={errores.docNombramiento ?? undefined}
                />
                <FileInput
                  label="Logotipo de la empresa (JPG o PNG, máx. 2 MB)"
                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                  file={docLogo}
                  onFileChange={(f) => {
                    setDocLogo(f)
                    setErrores((prev) => ({ ...prev, docLogo: null }))
                  }}
                  error={errores.docLogo ?? undefined}
                />

                {logoPreview && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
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
                    <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted, #64748b)' }}>
                      Vista previa del logotipo ({docLogo?.name})
                    </span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                  <Button type="button" variant="secondary" onClick={() => setPaso(0)}>
                    Anterior
                  </Button>
                  <Button type="button" onClick={avanzar}>
                    Siguiente: Revisión
                  </Button>
                </div>
              </div>
            )}

            {paso === 2 && (
              <div style={{ display: 'grid', gap: '1rem' }}>
                <Alert tone="info" title="Resumen de solicitud">
                  <p style={{ margin: 0 }}>
                    <strong>{datos.razonSocial}</strong> (RUC: {datos.ruc}) · {datos.sector} ·{' '}
                    {datos.ciudad}
                  </p>
                  <p style={{ margin: '0.25rem 0 0' }}>
                    Contacto: {datos.contactoNombre} ({datos.contactoCorreo} / {datos.contactoCelular})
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
                    Declaración de veracidad (versión {CONSENTIMIENTOS_VIGENTES.registroEmpresa.version})
                  </p>
                  <p style={{ margin: '0 0 0.75rem' }}>
                    {CONSENTIMIENTOS_VIGENTES.registroEmpresa.texto}
                  </p>
                  <Checkbox
                    label="Acepto la declaración de veracidad y el tratamiento de datos de la empresa."
                    checked={aceptaConsentimiento}
                    onChange={(e) => {
                      setAceptaConsentimiento(e.target.checked)
                      setErrores((prev) => ({ ...prev, consentimiento: null }))
                    }}
                    error={errores.consentimiento ?? undefined}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                  <Button type="button" variant="secondary" onClick={() => setPaso(1)}>
                    Anterior
                  </Button>
                  <Button type="submit" disabled={enviando}>
                    {enviando ? 'Enviando solicitud…' : 'Enviar solicitud de verificación'}
                  </Button>
                </div>
              </div>
            )}
          </form>
        </Card>
      </div>
    </PublicLayout>
  )
}
