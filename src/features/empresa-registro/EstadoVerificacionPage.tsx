import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import { empresasRepo, useDatos, type Empresa } from '@/data'
import { AppShell } from '@/layouts'
import { formatDate } from '@/lib/format'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  TextField,
  useToast,
} from '@/ui'
import { validar } from '@/validation'
import { puedePublicar } from './puedePublicar'

function calcularFechaEstimada48hLaborables(fechaIso: string): string {
  const fecha = new Date(fechaIso)
  if (Number.isNaN(fecha.getTime())) return 'en 2 días laborables'
  let diasHabiles = 0
  while (diasHabiles < 2) {
    fecha.setDate(fecha.getDate() + 1)
    const dia = fecha.getDay()
    if (dia !== 0 && dia !== 6) {
      diasHabiles += 1
    }
  }
  return formatDate(fecha.toISOString())
}

const BADGE_POR_ESTADO: Record<Empresa['estado'], { tone: 'warning' | 'success' | 'danger'; label: string }> = {
  Pendiente: { tone: 'warning', label: 'Pendiente de verificación' },
  Aprobada: { tone: 'success', label: 'Aprobada' },
  Rechazada: { tone: 'danger', label: 'Rechazada' },
}

export default function EstadoVerificacionPage() {
  const navigate = useNavigate()
  const { user } = useSession()
  const { toast } = useToast()

  const { data: empresas, loading, error, reload } = useDatos(() => empresasRepo.list(), [])
  const empresa = empresas?.find((e) => e.usuarioId === user?.id) ?? null

  const [editando, setEditando] = useState(false)
  const [razonSocial, setRazonSocial] = useState('')
  const [sitioWeb, setSitioWeb] = useState('')
  const [contactoCorreo, setContactoCorreo] = useState('')
  const [contactoCelular, setContactoCelular] = useState('')
  const [errores, setErrores] = useState<Record<string, string | null>>({})
  const [guardando, setGuardando] = useState(false)

  const iniciarCorreccion = (emp: Empresa) => {
    setRazonSocial(emp.razonSocial)
    setSitioWeb(emp.sitioWeb)
    setContactoCorreo(emp.contactoCorreo)
    setContactoCelular(emp.contactoCelular)
    setErrores({})
    setEditando(true)
  }

  const reenviarSolicitud = async (e: FormEvent) => {
    e.preventDefault()
    if (!empresa) return

    const nuevos = {
      razonSocial: validar.requerido(razonSocial, 'La razón social'),
      sitioWeb: validar.url(sitioWeb),
      contactoCorreo: validar.correo(contactoCorreo),
      contactoCelular: validar.celular(contactoCelular),
    }
    setErrores(nuevos)
    if (Object.values(nuevos).some((err) => err !== null)) return

    setGuardando(true)
    try {
      await empresasRepo.update(empresa.id, {
        razonSocial: razonSocial.trim(),
        sitioWeb: sitioWeb.trim(),
        contactoCorreo: contactoCorreo.trim().toLowerCase(),
        contactoCelular: contactoCelular.trim(),
        estado: 'Pendiente',
        fechaEnvio: new Date().toISOString(),
        motivoRechazo: undefined,
      })
      toast({
        tone: 'success',
        title: 'Solicitud reenviada',
        description: 'Tu empresa volvió a estado Pendiente para revisión.',
      })
      setEditando(false)
      reload()
    } catch (err) {
      toast({
        tone: 'danger',
        title: 'Error al reenviar',
        description: err instanceof Error ? err.message : 'Intenta nuevamente.',
      })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Estado de verificación"
        subtitle="Consulta si tu empresa está habilitada para publicar vacantes en la plataforma ULEAM."
      />

      {loading && <LoadingState label="Cargando estado de verificación…" />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && !empresa && (
        <EmptyState
          title="Aún no has registrado una empresa"
          description="Completa el registro de tu organización para solicitar la verificación institucional."
          action={
            <Button onClick={() => navigate(PATHS.registroEmpresa)}>Registrar mi empresa</Button>
          }
        />
      )}

      {!loading && !error && empresa && (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <Card>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <div>
                <h2 style={{ margin: '0 0 0.25rem' }}>{empresa.razonSocial}</h2>
                <p style={{ margin: 0, color: 'var(--color-text-muted, #64748b)' }}>
                  RUC: {empresa.ruc} · {empresa.sector} · {empresa.ciudad}
                </p>
              </div>
              <Badge tone={BADGE_POR_ESTADO[empresa.estado].tone}>
                {BADGE_POR_ESTADO[empresa.estado].label}
              </Badge>
            </div>

            <div style={{ marginTop: '1.25rem' }}>
              {empresa.estado === 'Pendiente' && (
                <Alert tone="warning" title="Verificación en curso">
                  Tu solicitud fue enviada el {formatDate(empresa.fechaEnvio)}. El equipo del Centro
                  de Negocios revisa los documentos en un plazo de{' '}
                  <strong>máximo 48 horas laborables</strong> (fecha estimada:{' '}
                  <strong>{calcularFechaEstimada48hLaborables(empresa.fechaEnvio)}</strong>).
                </Alert>
              )}

              {empresa.estado === 'Rechazada' && (
                <Alert tone="danger" title="Solicitud rechazada">
                  <p style={{ margin: 0 }}>
                    <strong>Motivo:</strong>{' '}
                    {empresa.motivoRechazo || 'Los documentos requieren corrección.'}
                  </p>
                  {!editando && (
                    <div style={{ marginTop: '0.75rem' }}>
                      <Button variant="secondary" onClick={() => iniciarCorreccion(empresa)}>
                        Corregir y reenviar
                      </Button>
                    </div>
                  )}
                </Alert>
              )}

              {empresa.estado === 'Aprobada' && (
                <Alert tone="success" title="Empresa verificada">
                  Tu empresa cumple con los requisitos institucionales. Ya puedes publicar vacantes
                  y gestionar postulantes.
                </Alert>
              )}
            </div>

            <div
              style={{
                marginTop: '1.25rem',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <Button
                disabled={!puedePublicar(empresa)}
                onClick={() => navigate(PATHS.empresa.nuevaVacante)}
              >
                Publicar vacante
              </Button>
              {!puedePublicar(empresa) && (
                <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted, #64748b)' }}>
                  El botón se habilitará automáticamente cuando tu empresa sea aprobada.
                </span>
              )}
            </div>
          </Card>

          {editando && empresa.estado === 'Rechazada' && (
            <Card>
              <h3 style={{ marginTop: 0 }}>Corregir datos y reenviar</h3>
              <form onSubmit={reenviarSolicitud} style={{ display: 'grid', gap: '1rem' }} noValidate>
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
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                  <Button type="button" variant="secondary" onClick={() => setEditando(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={guardando}>
                    {guardando ? 'Reenviando…' : 'Reenviar solicitud'}
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      )}
    </AppShell>
  )
}
