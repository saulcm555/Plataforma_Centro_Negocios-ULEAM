import { useMemo, useState } from 'react'
import { useSession } from '@/auth'
import { eventosRepo, inscripcionesRepo, useDatos, type Evento, type TipoEvento } from '@/data'
import { AppShell } from '@/layouts'
import { formatDate } from '@/lib/format'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  Tabs,
  TextField,
  useToast,
} from '@/ui'

const TIPOS_EVENTO: { value: string; label: string }[] = [
  { value: 'todos', label: 'Todos los tipos' },
  { value: 'Feria', label: 'Feria' },
  { value: 'Taller', label: 'Taller' },
  { value: 'Charla', label: 'Charla' },
]

const MODALIDADES: { value: string; label: string }[] = [
  { value: 'todas', label: 'Todas las modalidades' },
  { value: 'Presencial', label: 'Presencial' },
  { value: 'Virtual', label: 'Virtual' },
  { value: 'Híbrida', label: 'Híbrida' },
]

function formatearFechaIcs(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '20261216T090000Z'
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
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

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${evento.id}.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

const TONE_TIPO: Record<TipoEvento, 'primary' | 'info' | 'neutral'> = {
  Feria: 'primary',
  Taller: 'info',
  Charla: 'neutral',
}

export default function EventosPage() {
  const { user } = useSession()
  const { toast } = useToast()

  const {
    data: eventos,
    loading: loadingEventos,
    error: errorEventos,
    reload: reloadEventos,
  } = useDatos(() => eventosRepo.list(), [])

  const {
    data: inscripciones,
    loading: loadingInscripciones,
    error: errorInscripciones,
    reload: reloadInscripciones,
  } = useDatos(() => inscripcionesRepo.list(), [])

  const [tab, setTab] = useState<'explorar' | 'mis-inscripciones'>('explorar')
  const [busqueda, setBusqueda] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('todos')
  const [filtroModalidad, setFiltroModalidad] = useState('todas')

  const [eventoDetalle, setEventoDetalle] = useState<Evento | null>(null)
  const [procesando, setProcesando] = useState(false)

  const loading = loadingEventos || loadingInscripciones
  const error = errorEventos || errorInscripciones

  const misInscripcionesActivas = useMemo(
    () =>
      (inscripciones ?? []).filter(
        (i) => i.usuarioId === user?.id && i.estado === 'Activa',
      ),
    [inscripciones, user?.id],
  )

  const cuposOcupadosPorEvento = useMemo(() => {
    const mapa = new Map<string, number>()
    for (const ins of inscripciones ?? []) {
      if (ins.estado === 'Activa') {
        mapa.set(ins.eventoId, (mapa.get(ins.eventoId) ?? 0) + 1)
      }
    }
    return mapa
  }, [inscripciones])

  const eventosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return (eventos ?? []).filter((ev) => {
      if (filtroTipo !== 'todos' && ev.tipo !== filtroTipo) return false
      if (filtroModalidad !== 'todas' && ev.modalidad !== filtroModalidad) return false
      if (
        q &&
        !ev.titulo.toLowerCase().includes(q) &&
        !ev.descripcion.toLowerCase().includes(q) &&
        !ev.lugar.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [eventos, busqueda, filtroTipo, filtroModalidad])

  const inscribirse = async (evento: Evento) => {
    if (!user) return
    setProcesando(true)
    try {
      await inscripcionesRepo.create({
        eventoId: evento.id,
        usuarioId: user.id,
        estado: 'Activa',
        fecha: new Date().toISOString(),
      })
      toast({
        tone: 'success',
        title: 'Inscripción confirmada',
        description: `Te inscribiste en "${evento.titulo}".`,
      })
      setEventoDetalle(null)
      reloadInscripciones()
    } catch (err) {
      toast({
        tone: 'danger',
        title: 'No se pudo inscribir',
        description: err instanceof Error ? err.message : 'Intenta nuevamente.',
      })
    } finally {
      setProcesando(false)
    }
  }

  const cancelarInscripcion = async (inscripcionId: string, titulo: string) => {
    setProcesando(true)
    try {
      await inscripcionesRepo.update(inscripcionId, { estado: 'Cancelada' })
      toast({
        tone: 'info',
        title: 'Inscripción cancelada',
        description: `Cancelaste tu cupo en "${titulo}".`,
      })
      reloadInscripciones()
    } catch (err) {
      toast({
        tone: 'danger',
        title: 'Error al cancelar',
        description: err instanceof Error ? err.message : 'Intenta nuevamente.',
      })
    } finally {
      setProcesando(false)
    }
  }

  const yaInscrito = (eventoId: string) =>
    misInscripcionesActivas.some((i) => i.eventoId === eventoId)

  return (
    <AppShell>
      <PageHeader
        title="Ferias y eventos"
        subtitle="Participa en ferias de empleo, talleres de competencias y charlas con empresas aliadas."
      />

      <div style={{ marginBottom: '1.25rem' }}>
        <Tabs
          active={tab}
          onChange={(id) => setTab(id as 'explorar' | 'mis-inscripciones')}
          items={[
            { id: 'explorar', label: 'Explorar eventos' },
            {
              id: 'mis-inscripciones',
              label: `Mis inscripciones (${misInscripcionesActivas.length})`,
            },
          ]}
        />
      </div>

      {loading && <LoadingState label="Cargando ferias y eventos…" />}
      {error && (
        <ErrorState
          message={error}
          onRetry={() => {
            reloadEventos()
            reloadInscripciones()
          }}
        />
      )}

      {!loading && !error && tab === 'explorar' && (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <Card>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1rem',
              }}
            >
              <TextField
                label="Buscar evento"
                placeholder="Título, lugar o tema…"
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
                onChange={(e) => setFiltroModalidad(e.target.value)}
              />
            </div>
          </Card>

          {eventosFiltrados.length === 0 ? (
            <EmptyState
              title="No hay eventos con esos filtros"
              description="Prueba limpiando la búsqueda o seleccionando otra modalidad."
            />
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '1rem',
              }}
            >
              {eventosFiltrados.map((ev) => {
                const ocupados = cuposOcupadosPorEvento.get(ev.id) ?? 0
                const disponibles = Math.max(0, ev.cupos - ocupados)
                const inscrito = yaInscrito(ev.id)
                return (
                  <Card key={ev.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <Badge tone={TONE_TIPO[ev.tipo]}>{ev.tipo}</Badge>
                      <Badge tone={disponibles > 0 ? 'success' : 'danger'}>
                        {disponibles} cupos
                      </Badge>
                    </div>
                    <h3 style={{ margin: '0.75rem 0 0.25rem' }}>{ev.titulo}</h3>
                    <p
                      style={{
                        margin: '0 0 0.75rem',
                        fontSize: '0.875rem',
                        color: 'var(--color-text-muted, #64748b)',
                      }}
                    >
                      {formatDate(ev.inicio)} · {ev.modalidad} · {ev.lugar}
                    </p>
                    <p style={{ margin: '0 0 1rem', fontSize: '0.9rem' }}>{ev.descripcion}</p>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <Button
                        variant={inscrito ? 'secondary' : 'primary'}
                        onClick={() => setEventoDetalle(ev)}
                      >
                        {inscrito ? 'Ver detalle (Inscrito)' : 'Ver detalle e inscribirme'}
                      </Button>
                      <Button variant="tertiary" onClick={() => descargarIcs(ev)}>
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

      {!loading && !error && tab === 'mis-inscripciones' && (
        <>
          {misInscripcionesActivas.length === 0 ? (
            <EmptyState
              title="Aún no tienes inscripciones activas"
              description="Explora las ferias y talleres disponibles para reservar tu cupo."
              action={<Button onClick={() => setTab('explorar')}>Explorar eventos</Button>}
            />
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {misInscripcionesActivas.map((ins) => {
                const ev = eventos?.find((e) => e.id === ins.eventoId)
                if (!ev) return null
                return (
                  <Card key={ins.id}>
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
                        <h3 style={{ margin: '0 0 0.25rem' }}>{ev.titulo}</h3>
                        <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-text-muted, #64748b)' }}>
                          {formatDate(ev.inicio)} · {ev.modalidad} · {ev.lugar}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Button variant="secondary" onClick={() => descargarIcs(ev)}>
                          Agregar a mi calendario
                        </Button>
                        <Button
                          variant="danger"
                          disabled={procesando}
                          onClick={() => cancelarInscripcion(ins.id, ev.titulo)}
                        >
                          Cancelar inscripción
                        </Button>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </>
      )}

      <Modal
        open={Boolean(eventoDetalle)}
        onClose={() => setEventoDetalle(null)}
        title={eventoDetalle?.titulo ?? 'Detalle del evento'}
      >
        {eventoDetalle && (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            <p style={{ margin: 0 }}>{eventoDetalle.descripcion}</p>
            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              <strong>Organizador:</strong> {eventoDetalle.organizador}
            </p>
            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              <strong>Fecha:</strong> {formatDate(eventoDetalle.inicio)}
            </p>
            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              <strong>Lugar:</strong> {eventoDetalle.lugar} ({eventoDetalle.modalidad})
            </p>
            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              <strong>Cupos disponibles:</strong>{' '}
              {Math.max(0, eventoDetalle.cupos - (cuposOcupadosPorEvento.get(eventoDetalle.id) ?? 0))} de{' '}
              {eventoDetalle.cupos}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
              <Button variant="secondary" onClick={() => descargarIcs(eventoDetalle)}>
                Agregar a mi calendario (.ics)
              </Button>
              {!yaInscrito(eventoDetalle.id) && (
                <Button
                  disabled={
                    procesando ||
                    eventoDetalle.cupos - (cuposOcupadosPorEvento.get(eventoDetalle.id) ?? 0) <= 0
                  }
                  onClick={() => inscribirse(eventoDetalle)}
                >
                  {procesando ? 'Confirmando…' : 'Confirmar inscripción'}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  )
}
