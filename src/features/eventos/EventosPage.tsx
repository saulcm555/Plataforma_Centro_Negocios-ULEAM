import { CalendarDays, CalendarPlus, Check, CircleCheck, MapPin, Ticket, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import { eventosRepo, inscripcionesRepo, type Evento, type TipoEvento } from '@/data'
import { cx } from '@/lib/cx'
import { formatDayMonth, formatLongDate, formatTime } from '@/lib/format'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  ToggleChip,
  type BadgeTone,
} from '@/ui'
import styles from './Eventos.module.css'

type FiltroTipo = 'todos' | TipoEvento

const FILTROS_TIPO: readonly { value: FiltroTipo; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'Feria', label: 'Ferias de empleo' },
  { value: 'Taller', label: 'Talleres' },
  { value: 'Charla', label: 'Charlas' },
]

type Inscripcion = Awaited<ReturnType<typeof inscripcionesRepo.list>>[number]

type Notificacion = {
  tone: 'success' | 'danger' | 'info'
  title: string
  description: string
}

function formatearFechaIcs(iso: string): string {
  const fecha = new Date(iso)

  if (Number.isNaN(fecha.getTime())) {
    return new Date()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z')
  }

  return fecha
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z')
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

/** "Feria presencial", "Taller en línea"… (Figma E1). */
function etiquetaEvento(evento: Evento): string {
  const modalidad = evento.modalidad === 'Remota' ? 'en línea' : evento.modalidad.toLowerCase()
  return `${evento.tipo} ${modalidad}`
}

function horario(evento: Evento): string {
  return `${formatTime(new Date(evento.inicio))} – ${formatTime(new Date(evento.fin))}`
}

type EstadoEvento = 'inscrito' | 'abierto' | 'agotado' | 'finalizado'

const PRESENTACION_ESTADO: Record<EstadoEvento, { tone: BadgeTone; label: string }> = {
  inscrito: { tone: 'success', label: 'Inscrito' },
  abierto: { tone: 'info', label: 'Abierto' },
  agotado: { tone: 'danger', label: 'Agotado' },
  finalizado: { tone: 'neutral', label: 'Finalizado' },
}

function FechaBloque({ iso, oscuro = false }: { iso: string; oscuro?: boolean }) {
  const { day, month } = formatDayMonth(new Date(iso))
  return (
    <span className={cx(styles.fecha, oscuro && styles.fechaOscura)} aria-hidden="true">
      <span className={styles.fechaDia}>{day}</span>
      <span className={styles.fechaMes}>{month}</span>
    </span>
  )
}

/** PARTE 4 – Cristopher · E1 Ferias y eventos (funcionalidad adicional). */
export default function EventosPage() {
  const { user } = useSession()

  const [eventos, setEventos] = useState<Evento[]>([])
  const [inscripciones, setInscripciones] = useState<Inscripcion[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [notificacion, setNotificacion] = useState<Notificacion | null>(null)

  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('todos')
  const [soloEnLinea, setSoloEnLinea] = useState(false)
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null)
  const [procesando, setProcesando] = useState(false)
  // Referencia fija para saber qué eventos ya terminaron (no cambia en cada render).
  const [ahora] = useState(() => Date.now())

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
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los eventos.')
    } finally {
      setLoading(false)
    }
  }, [])

  // Carga inicial: el estado se actualiza en .then/.catch (no de forma síncrona en el efecto),
  // igual que useDatos. `cargarDatos` queda para "Reintentar" y para recargar tras una acción.
  useEffect(() => {
    let vigente = true
    Promise.all([eventosRepo.list(), inscripcionesRepo.list()])
      .then(([listaEventos, listaInscripciones]) => {
        if (!vigente) return
        setEventos(listaEventos)
        setInscripciones(listaInscripciones)
      })
      .catch((err: unknown) => {
        if (vigente) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar los eventos.')
        }
      })
      .finally(() => {
        if (vigente) setLoading(false)
      })
    return () => {
      vigente = false
    }
  }, [])

  // Obtener inscripciones activas del usuario actual
  const misInscripcionesActivas = useMemo(
    () =>
      inscripciones.filter(
        (inscripcion) => inscripcion.usuarioId === user?.id && inscripcion.estado === 'Activa',
      ),
    [inscripciones, user?.id],
  )

  // Calcular cupos ocupados
  const cuposOcupadosPorEvento = useMemo(() => {
    const mapa = new Map<string, number>()

    for (const inscripcion of inscripciones) {
      if (inscripcion.estado === 'Activa') {
        mapa.set(inscripcion.eventoId, (mapa.get(inscripcion.eventoId) ?? 0) + 1)
      }
    }

    return mapa
  }, [inscripciones])

  // Próximos primero; los ya finalizados quedan al final.
  const eventosFiltrados = useMemo(() => {
    const finalizado = (evento: Evento) => new Date(evento.fin).getTime() < ahora
    return eventos
      .filter((evento) => filtroTipo === 'todos' || evento.tipo === filtroTipo)
      .filter((evento) => !soloEnLinea || evento.modalidad === 'Remota')
      .toSorted(
        (a, b) => Number(finalizado(a)) - Number(finalizado(b)) || a.inicio.localeCompare(b.inicio),
      )
  }, [eventos, filtroTipo, soloEnLinea, ahora])

  // Comprobar si el usuario ya está inscrito
  const inscripcionDe = (eventoId: string): Inscripcion | undefined =>
    misInscripcionesActivas.find((inscripcion) => inscripcion.eventoId === eventoId)
  const yaInscrito = (eventoId: string): boolean => Boolean(inscripcionDe(eventoId))

  const disponiblesDe = (evento: Evento) =>
    Math.max(0, evento.cupos - (cuposOcupadosPorEvento.get(evento.id) ?? 0))

  const estadoDe = (evento: Evento): EstadoEvento => {
    if (yaInscrito(evento.id)) return 'inscrito'
    if (new Date(evento.fin).getTime() < ahora) return 'finalizado'
    return disponiblesDe(evento) > 0 ? 'abierto' : 'agotado'
  }

  // El evento destacado es el elegido en la lista o, si no hay, el próximo del filtro.
  const destacado =
    eventosFiltrados.find((evento) => evento.id === seleccionadoId) ?? eventosFiltrados[0] ?? null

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

    if (disponiblesDe(evento) <= 0) {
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
        description: err instanceof Error ? err.message : 'Intenta nuevamente.',
      })
    } finally {
      setProcesando(false)
    }
  }

  // Cancelar inscripción
  const cancelarInscripcion = async (inscripcionId: string, titulo: string) => {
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
        description: err instanceof Error ? err.message : 'Intenta nuevamente.',
      })
    } finally {
      setProcesando(false)
    }
  }

  if (!user) {
    return null
  }

  const limpiarFiltros = () => {
    setFiltroTipo('todos')
    setSoloEnLinea(false)
  }

  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: 'Portal del candidato', to: PATHS.candidato.inicio },
          { label: 'Ferias y eventos' },
        ]}
        title="Ferias y eventos"
        description="Funcionalidad adicional: inscríbete a ferias de empleo, talleres y charlas del Centro de Negocios."
      />

      <div className={styles.filtros} role="group" aria-label="Filtrar eventos">
        {FILTROS_TIPO.map((filtro) => (
          <ToggleChip
            key={filtro.value}
            selected={filtroTipo === filtro.value}
            onToggle={() => setFiltroTipo(filtro.value)}
          >
            {filtro.label}
          </ToggleChip>
        ))}
        <ToggleChip selected={soloEnLinea} onToggle={() => setSoloEnLinea((valor) => !valor)}>
          En línea
        </ToggleChip>
      </div>

      {notificacion && (
        <div className={styles.notificacion}>
          <Alert tone={notificacion.tone} title={notificacion.title} live>
            {notificacion.description}
          </Alert>
        </div>
      )}

      {loading && <LoadingState label="Cargando ferias y eventos…" />}

      {!loading && error && (
        <ErrorState
          title="Error al cargar los eventos"
          description={error}
          actions={<Button onClick={() => void cargarDatos()}>Reintentar</Button>}
        />
      )}

      {!loading && !error && (
        <div className={styles.layout}>
          <div className={styles.principal}>
            {destacado ? (
              <EventoDestacado
                evento={destacado}
                estado={estadoDe(destacado)}
                disponibles={disponiblesDe(destacado)}
                procesando={procesando}
                onInscribirse={() => void inscribirse(destacado)}
                onCancelar={() => {
                  const inscripcion = inscripcionDe(destacado.id)
                  if (inscripcion) void cancelarInscripcion(inscripcion.id, destacado.titulo)
                }}
              />
            ) : (
              <EmptyState
                title="No hay eventos con esos filtros"
                description="Prueba con otro tipo de evento o quita el filtro «En línea»."
                actions={
                  <Button variant="secondary" onClick={limpiarFiltros}>
                    Limpiar filtros
                  </Button>
                }
              />
            )}
          </div>

          <aside className={styles.lateral} aria-label="Mis inscripciones y otros eventos">
            <Card title="Mis inscripciones" titleAs="h2" compact>
              {misInscripcionesActivas.length === 0 ? (
                <p className={styles.textoSuave}>
                  Aún no tienes inscripciones activas. Elige un evento y confirma tu cupo.
                </p>
              ) : (
                <ul className={styles.misInscripciones}>
                  {misInscripcionesActivas.map((inscripcion) => {
                    const evento = eventos.find((item) => item.id === inscripcion.eventoId)
                    if (!evento) return null
                    return (
                      <li key={inscripcion.id}>
                        <CircleCheck size={18} aria-hidden="true" />
                        <span>
                          <strong>{evento.titulo}</strong>
                          <span className={styles.textoSuave}>
                            {formatLongDate(new Date(evento.inicio))} ·{' '}
                            {formatTime(new Date(evento.inicio))}
                          </span>
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>

            {eventosFiltrados.length > 0 && (
              <ul className={styles.lista} aria-label="Eventos">
                {eventosFiltrados.map((evento) => {
                  const estado = estadoDe(evento)
                  const actual = destacado?.id === evento.id
                  return (
                    <li key={evento.id}>
                      <button
                        type="button"
                        className={cx(styles.itemEvento, actual && styles.itemActual)}
                        aria-current={actual ? 'true' : undefined}
                        onClick={() => setSeleccionadoId(evento.id)}
                      >
                        <FechaBloque iso={evento.inicio} oscuro={estado !== 'inscrito'} />
                        <span className={styles.itemTexto}>
                          <span className={styles.itemTitulo}>{evento.titulo}</span>
                          <span className={styles.textoSuave}>
                            <span className="visually-hidden">
                              {formatLongDate(new Date(evento.inicio))},{' '}
                            </span>
                            {evento.modalidad === 'Remota' ? 'En línea' : evento.lugar} ·{' '}
                            {formatTime(new Date(evento.inicio))}
                          </span>
                          <Badge tone={PRESENTACION_ESTADO[estado].tone}>
                            {PRESENTACION_ESTADO[estado].label}
                          </Badge>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </aside>
        </div>
      )}
    </>
  )
}

interface EventoDestacadoProps {
  evento: Evento
  estado: EstadoEvento
  disponibles: number
  procesando: boolean
  onInscribirse: () => void
  onCancelar: () => void
}

/** Tarjeta principal del evento elegido (Figma E1: cabecera roja, datos y cupos). */
function EventoDestacado({
  evento,
  estado,
  disponibles,
  procesando,
  onInscribirse,
  onCancelar,
}: EventoDestacadoProps) {
  const inicio = new Date(evento.inicio)
  const ocupacion =
    evento.cupos > 0 ? Math.round(((evento.cupos - disponibles) / evento.cupos) * 100) : 100

  return (
    <article className={styles.destacado} aria-labelledby="evento-destacado">
      <header className={styles.destacadoCabecera}>
        <span className={styles.destacadoEtiqueta}>{etiquetaEvento(evento)}</span>
        <h2 id="evento-destacado" className={styles.destacadoTitulo}>
          {evento.titulo}
        </h2>
        <p>{evento.descripcion}</p>
      </header>

      <div className={styles.destacadoCuerpo}>
        <ul className={styles.datos}>
          <li>
            <span className={styles.datoIcono} aria-hidden="true">
              <CalendarDays size={18} />
            </span>
            <span>
              <strong className={styles.capitalizar}>{formatLongDate(inicio)}</strong>
              <span className={styles.textoSuave}>{horario(evento)}</span>
            </span>
          </li>
          <li>
            <span className={styles.datoIcono} aria-hidden="true">
              <MapPin size={18} />
            </span>
            <span>
              <strong>{evento.lugar}</strong>
              <span className={styles.textoSuave}>Organiza: {evento.organizador}</span>
            </span>
          </li>
          <li>
            <span className={styles.datoIcono} aria-hidden="true">
              <Ticket size={18} />
            </span>
            <span>
              <strong>Cupos disponibles</strong>
              <span className={styles.textoSuave}>
                {disponibles} de {evento.cupos}
              </span>
            </span>
          </li>
        </ul>

        <div className={styles.ocupacion}>
          <div className={styles.ocupacionTexto}>
            <span id="ocupacion-etiqueta">Ocupación de cupos</span>
            <strong>{ocupacion} %</strong>
          </div>
          <progress
            className={styles.barra}
            max={100}
            value={ocupacion}
            aria-labelledby="ocupacion-etiqueta"
          />
        </div>

        {estado === 'inscrito' && (
          <Alert tone="success" title="Ya estás inscrito en este evento">
            Te esperamos. Agrega el evento a tu calendario para no olvidarlo.
          </Alert>
        )}
        {estado === 'agotado' && (
          <Alert tone="warning" title="Cupos agotados">
            Ya no hay cupos disponibles para este evento.
          </Alert>
        )}
        {estado === 'finalizado' && (
          <Alert tone="info" title="Este evento ya finalizó">
            Revisa los próximos eventos en la lista.
          </Alert>
        )}

        <div className={styles.acciones}>
          <Button
            variant="secondary"
            icon={<CalendarPlus size={18} />}
            onClick={() => descargarIcs(evento)}
          >
            Agregar a mi calendario
          </Button>
          {estado === 'inscrito' ? (
            <Button
              variant="danger"
              icon={<X size={18} />}
              loading={procesando}
              onClick={onCancelar}
            >
              Cancelar inscripción
            </Button>
          ) : (
            <Button
              icon={<Check size={18} />}
              loading={procesando}
              disabled={estado !== 'abierto'}
              onClick={onInscribirse}
            >
              Confirmar inscripción
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}
