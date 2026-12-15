
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSession } from '@/auth'
import {
  eventosRepo,
  inscripcionesRepo,
  type Evento,
  type TipoEvento,
} from '@/data'
import { formatDate } from '@/lib/format'
import {
  Alert,
  Badge,
  Button,
  Card,
  Modal,
  PageHeader,
  Select,
  TextField,
} from '@/ui'

const TIPOS_EVENTO = [
  { value: 'todos', label: 'Todos los tipos' },
  { value: 'Feria', label: 'Feria' },
  { value: 'Taller', label: 'Taller' },
  { value: 'Charla', label: 'Charla' },
]

const MODALIDADES = [
  { value: 'todas', label: 'Todas las modalidades' },
  { value: 'Presencial', label: 'Presencial' },
  { value: 'Virtual', label: 'Virtual' },
  { value: 'Híbrida', label: 'Híbrida' },
]

type Inscripcion = Awaited<
  ReturnType<typeof inscripcionesRepo.list>
>[number]

type Notificacion = {
  tone: 'success' | 'danger' | 'info'
  title: string
  description: string
}

function formatearFechaIcs(iso: string): string {
  const fecha = new Date(iso)

  if (Number.isNaN(fecha.getTime())) {
    return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  }

  return fecha.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function descargarIcs(evento: Evento) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ULEAM//Centro de Negocios//ES',
    'BEGIN:VEVENT',
    `UID:${evento.id}@uleam.edu.ec`,
    `DTSTAMP:${formatearFechaIcs(new Date().toISOString())}`,
    `DTSTART:${formatearFechaIcs(evento.inicio)}`,
    `DTEND:${formatearFechaIcs(evento.fin)}`,
    `SUMMARY:${evento.titulo}`,
    `LOCATION:${evento.lugar} (${evento.modalidad})`,
    `DESCRIPTION:${evento.descripcion.replace(/\r?\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  const blob = new Blob([ics], {
    type: 'text/calendar;charset=utf-8',
  })

  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')

  enlace.href = url
  enlace.download = `${evento.id}.ics`

  document.body.appendChild(enlace)
  enlace.click()
  document.body.removeChild(enlace)

  URL.revokeObjectURL(url)
}

const TONE_TIPO: Record<
  TipoEvento,
  'info' | 'neutral'
> = {
  Feria: 'info',
  Taller: 'info',
  Charla: 'neutral',
}

export default function EventosPage() {
  const { user } = useSession()

  const [eventos, setEventos] = useState<Evento[]>([])
  const [inscripciones, setInscripciones] = useState<Inscripcion[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [notificacion, setNotificacion] =
    useState<Notificacion | null>(null)

  const [tab, setTab] = useState<'explorar' | 'mis-inscripciones'>(
    'explorar',
  )

  const [busqueda, setBusqueda] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('todos')
  const [filtroModalidad, setFiltroModalidad] = useState('todas')

  const [eventoDetalle, setEventoDetalle] = useState<Evento | null>(null)
  const [procesando, setProcesando] = useState(false)

  // Cargar eventos e inscripciones
  const cargarDatos = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const [listaEventos, listaInscripciones] = await Promise.all([
        eventosRepo.list(),
        inscripcionesRepo.list(),
      ])

      setEventos(listaEventos)
      setInscripciones(listaInscripciones)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar los eventos.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void cargarDatos()
  }, [cargarDatos])

  // Obtener inscripciones activas del usuario actual
  const misInscripcionesActivas = useMemo(
    () =>
      inscripciones.filter(
        (inscripcion) =>
          inscripcion.usuarioId === user?.id &&
          inscripcion.estado === 'Activa',
      ),
    [inscripciones, user?.id],
  )

  // Calcular cupos ocupados
  const cuposOcupadosPorEvento = useMemo(() => {
    const mapa = new Map<string, number>()

    for (const inscripcion of inscripciones) {
      if (inscripcion.estado === 'Activa') {
        mapa.set(
          inscripcion.eventoId,
          (mapa.get(inscripcion.eventoId) ?? 0) + 1,
        )
      }
    }

    return mapa
  }, [inscripciones])

  // Aplicar filtros de búsqueda
  const eventosFiltrados = useMemo(() => {
    const consulta = busqueda.trim().toLowerCase()

    return eventos.filter((evento) => {
      if (
        filtroTipo !== 'todos' &&
        evento.tipo !== filtroTipo
      ) {
        return false
      }

      if (
        filtroModalidad !== 'todas' &&
        evento.modalidad !== filtroModalidad
      ) {
        return false
      }

      if (
        consulta &&
        !evento.titulo.toLowerCase().includes(consulta) &&
        !evento.descripcion.toLowerCase().includes(consulta) &&
        !evento.lugar.toLowerCase().includes(consulta)
      ) {
        return false
      }

      return true
    })
  }, [eventos, busqueda, filtroTipo, filtroModalidad])

  // Comprobar si el usuario ya está inscrito
  const yaInscrito = (eventoId: string): boolean =>
    misInscripcionesActivas.some(
      (inscripcion) => inscripcion.eventoId === eventoId,
    )

  // Inscribirse en un evento
  const inscribirse = async (evento: Evento) => {
    if (!user) {
      setNotificacion({
        tone: 'danger',
        title: 'Inicia sesión',
        description: 'Debes iniciar sesión para inscribirte en un evento.',
      })
      return
    }

    if (yaInscrito(evento.id)) {
      setNotificacion({
        tone: 'info',
        title: 'Ya estás inscrito',
        description: 'Ya tienes una inscripción activa para este evento.',
      })
      return
    }

    const ocupados = cuposOcupadosPorEvento.get(evento.id) ?? 0

    if (ocupados >= evento.cupos) {
      setNotificacion({
        tone: 'danger',
        title: 'Evento sin cupos',
        description: 'Ya no hay cupos disponibles para este evento.',
      })
      return
    }

    setProcesando(true)
    setNotificacion(null)

    try {
      await inscripcionesRepo.create({
        eventoId: evento.id,
        usuarioId: user.id,
        estado: 'Activa',
        fecha: new Date().toISOString(),
      })

      setEventoDetalle(null)

      setNotificacion({
        tone: 'success',
        title: 'Inscripción confirmada',
        description: `Te inscribiste en "${evento.titulo}".`,
      })

      await cargarDatos()
    } catch (err) {
      setNotificacion({
        tone: 'danger',
        title: 'No se pudo inscribir',
        description:
          err instanceof Error
            ? err.message
            : 'Intenta nuevamente.',
      })
    } finally {
      setProcesando(false)
    }
  }

  // Cancelar inscripción
  const cancelarInscripcion = async (
    inscripcionId: string,
    titulo: string,
  ) => {
    setProcesando(true)
    setNotificacion(null)

    try {
      await inscripcionesRepo.update(inscripcionId, {
        estado: 'Cancelada',
      })

      setNotificacion({
        tone: 'info',
        title: 'Inscripción cancelada',
        description: `Cancelaste tu cupo en "${titulo}".`,
      })

      await cargarDatos()
    } catch (err) {
      setNotificacion({
        tone: 'danger',
        title: 'Error al cancelar',
        description:
          err instanceof Error
            ? err.message
            : 'Intenta nuevamente.',
      })
    } finally {
      setProcesando(false)
    }
  }
  if (!user) {
    return null
  }

  return (
    <>
      <PageHeader title="Ferias y eventos" />

      <p
        style={{
          color: 'var(--color-text-muted, #64748b)',
          marginTop: 0,
          marginBottom: '1.25rem',
        }}
      >
        Participa en ferias de empleo, talleres de competencias y charlas
        con empresas aliadas.
      </p>

      {/* Notificaciones */}
      {notificacion && (
        <div style={{ marginBottom: '1rem' }}>
          <Alert
            tone={notificacion.tone}
            title={notificacion.title}
          >
            {notificacion.description}
          </Alert>
        </div>
      )}

      {/* Pestañas */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          flexWrap: 'wrap',
          marginBottom: '1.25rem',
        }}
      >
        <Button
          variant={tab === 'explorar' ? 'primary' : 'secondary'}
          onClick={() => setTab('explorar')}
        >
          Explorar eventos
        </Button>

        <Button
          variant={
            tab === 'mis-inscripciones' ? 'primary' : 'secondary'
          }
          onClick={() => setTab('mis-inscripciones')}
        >
          Mis inscripciones ({misInscripcionesActivas.length})
        </Button>
      </div>

      {/* Estado de carga */}
      {loading && (
        <Card>
          <p>Cargando ferias y eventos...</p>
        </Card>
      )}

      {/* Estado de error */}
      {!loading && error && (
        <Card>
          <Alert tone="danger" title="Error al cargar los eventos">
            {error}
          </Alert>

          <div style={{ marginTop: '1rem' }}>
            <Button onClick={() => void cargarDatos()}>
              Reintentar
            </Button>
          </div>
        </Card>
      )}

      {/* Explorar eventos */}
      {!loading && !error && tab === 'explorar' && (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <Card>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1rem',
              }}
            >
              <TextField
                label="Buscar evento"
                placeholder="Título, lugar o tema..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />

              <Select
                label="Tipo"
                options={TIPOS_EVENTO}
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
              />

              <Select
                label="Modalidad"
                options={MODALIDADES}
                value={filtroModalidad}
                onChange={(e) =>
                  setFiltroModalidad(e.target.value)
                }
              />
            </div>
          </Card>

          {eventosFiltrados.length === 0 ? (
            <Card>
              <h3>No hay eventos disponibles</h3>
              <p>
                No se encontraron eventos con esos filtros. Prueba
                cambiando la búsqueda o la modalidad.
              </p>

              <Button
                variant="secondary"
                onClick={() => {
                  setBusqueda('')
                  setFiltroTipo('todos')
                  setFiltroModalidad('todas')
                }}
              >
                Limpiar filtros
              </Button>
            </Card>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '1rem',
              }}
            >
              {eventosFiltrados.map((evento) => {
                const ocupados =
                  cuposOcupadosPorEvento.get(evento.id) ?? 0

                const disponibles = Math.max(
                  0,
                  evento.cupos - ocupados,
                )

                const inscrito = yaInscrito(evento.id)

                return (
                  <Card key={evento.id}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <Badge tone={TONE_TIPO[evento.tipo]}>
                        {evento.tipo}
                      </Badge>

                      <Badge
                        tone={
                          disponibles > 0 ? 'success' : 'danger'
                        }
                      >
                        {disponibles} cupos
                      </Badge>
                    </div>

                    <h3 style={{ margin: '0.75rem 0 0.25rem' }}>
                      {evento.titulo}
                    </h3>

                    <p
                      style={{
                        margin: '0 0 0.75rem',
                        fontSize: '0.875rem',
                        color: 'var(--color-text-muted, #64748b)',
                      }}
                    >
                      {formatDate(new Date(evento.inicio))} ·{' '}
                      {evento.modalidad} · {evento.lugar}
                    </p>

                    <p
                      style={{
                        margin: '0 0 1rem',
                        fontSize: '0.9rem',
                      }}
                    >
                      {evento.descripcion}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        gap: '0.5rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <Button
                        variant={inscrito ? 'secondary' : 'primary'}
                        onClick={() => setEventoDetalle(evento)}
                      >
                        {inscrito
                          ? 'Ver detalle (Inscrito)'
                          : 'Ver detalle e inscribirme'}
                      </Button>

                      <Button
                        variant="tertiary"
                        onClick={() => descargarIcs(evento)}
                      >
                        Agregar a mi calendario
                      </Button>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Mis inscripciones */}
      {!loading &&
        !error &&
        tab === 'mis-inscripciones' && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {misInscripcionesActivas.length === 0 ? (
              <Card>
                <h3>Aún no tienes inscripciones activas</h3>

                <p>
                  Explora las ferias y talleres disponibles para
                  reservar tu cupo.
                </p>

                <Button onClick={() => setTab('explorar')}>
                  Explorar eventos
                </Button>
              </Card>
            ) : (
              misInscripcionesActivas.map((inscripcion) => {
                const evento = eventos.find(
                  (item) => item.id === inscripcion.eventoId,
                )

                if (!evento) return null

                return (
                  <Card key={inscripcion.id}>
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
                        <h3 style={{ margin: '0 0 0.25rem' }}>
                          {evento.titulo}
                        </h3>

                        <p
                          style={{
                            margin: 0,
                            fontSize: '0.875rem',
                            color:
                              'var(--color-text-muted, #64748b)',
                          }}
                        >
                          {formatDate(new Date(evento.inicio))} ·{' '}
                          {evento.modalidad} · {evento.lugar}
                        </p>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          gap: '0.5rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <Button
                          variant="secondary"
                          onClick={() => descargarIcs(evento)}
                        >
                          Agregar a mi calendario
                        </Button>

                        <Button
                          variant="danger"
                          disabled={procesando}
                          onClick={() =>
                            void cancelarInscripcion(
                              inscripcion.id,
                              evento.titulo,
                            )
                          }
                        >
                          Cancelar inscripción
                        </Button>
                      </div>
                    </div>
                  </Card>
                )
              })
            )}
          </div>
        )}

      {/* Modal de detalle */}
      <Modal
        open={Boolean(eventoDetalle)}
        onClose={() => setEventoDetalle(null)}
        title={eventoDetalle?.titulo ?? 'Detalle del evento'}
      >
        {eventoDetalle && (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            <p style={{ margin: 0 }}>
              {eventoDetalle.descripcion}
            </p>

            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              <strong>Organizador:</strong>{' '}
              {eventoDetalle.organizador}
            </p>

            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              <strong>Fecha:</strong>{' '}
              {formatDate(new Date(eventoDetalle.inicio))}
            </p>

            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              <strong>Lugar:</strong> {eventoDetalle.lugar} (
              {eventoDetalle.modalidad})
            </p>

            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              <strong>Cupos disponibles:</strong>{' '}
              {Math.max(
                0,
                eventoDetalle.cupos -
                (cuposOcupadosPorEvento.get(eventoDetalle.id) ?? 0),
              )}{' '}
              de {eventoDetalle.cupos}
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.75rem',
                flexWrap: 'wrap',
                marginTop: '0.5rem',
              }}
            >
              <Button
                variant="secondary"
                onClick={() => descargarIcs(eventoDetalle)}
              >
                Agregar a mi calendario (.ics)
              </Button>

              {!yaInscrito(eventoDetalle.id) && (
                <Button
                  disabled={
                    procesando ||
                    eventoDetalle.cupos -
                    (cuposOcupadosPorEvento.get(eventoDetalle.id) ??
                      0) <=
                    0
                  }
                  onClick={() => void inscribirse(eventoDetalle)}
                >
                  {procesando
                    ? 'Confirmando...'
                    : 'Confirmar inscripción'}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}