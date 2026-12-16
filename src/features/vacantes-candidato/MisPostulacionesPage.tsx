import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  ClipboardList,
  Heart,
} from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { PATHS } from '@/app/paths'
import { CONTACTO_CENTRO } from '@/app/contacto'
import { useSession } from '@/auth'
import {
  ESTADO_POSTULACION_LABELS,
  RepositoryError,
  useDatos,
  type EstadoPostulacion,
  type Postulacion,
} from '@/data'
import { TONO_POSTULACION } from '@/features/vacantes-empresa/ats'
import { leerCita } from '@/features/perfil/perfil'
import { cx } from '@/lib/cx'
import { formatDate } from '@/lib/format'
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  Tabs,
  useToast,
} from '@/ui'
import { REPOS_CATALOGO } from './catalogo'
import {
  cargarSeguimiento,
  puedeRetirar,
  retirarPostulacion,
  type FilaPostulacion,
} from './seguimiento'
import { TarjetaVacante } from './TarjetaVacante'
import styles from './vacantesCandidato.module.css'

type Tab = 'activas' | 'finalizadas' | 'guardadas'
const MIGAS = [
  { label: 'Portal del candidato', to: PATHS.candidato.inicio },
  { label: 'Mis postulaciones' },
]
const ETAPAS: EstadoPostulacion[] = ['Recibida', 'EnRevision', 'Entrevista', 'Seleccionada']
const hora = new Intl.DateTimeFormat('es-EC', { hour: '2-digit', minute: '2-digit' })

function ProgresoPostulacion({ postulacion }: { postulacion: Postulacion }) {
  const terminal = postulacion.estado === 'Descartada' || postulacion.estado === 'Retirada'
  const etapas = terminal ? [...ETAPAS.slice(0, -1), postulacion.estado] : ETAPAS
  const completadas = new Set(postulacion.historial.map(({ estado }) => estado))
  return (
    <ol className={styles.progresoPostulacion} aria-label="Progreso del proceso">
      {etapas.map((etapa) => {
        const actual = postulacion.estado === etapa
        const completada = !actual && completadas.has(etapa)
        return (
          <li key={etapa} aria-current={actual ? 'step' : undefined}>
            <span
              className={cx(
                styles.punto,
                actual && styles.puntoActual,
                completada && styles.puntoCumplido,
              )}
              aria-hidden="true"
            >
              {completada && <Check size={12} />}
            </span>
            <span className="visually-hidden">
              {ESTADO_POSTULACION_LABELS[etapa]}
              {completada ? ', completada' : ''}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function RegistroPostulacion({
  fila,
  expandida,
  alternar,
  retirar,
}: {
  fila: FilaPostulacion
  expandida: boolean
  alternar: () => void
  retirar: () => void
}) {
  const { postulacion, vacante, empresa } = fila
  const historialId = useId()
  const titulo = vacante?.titulo ?? 'Vacante no disponible'
  const historial = postulacion.historial.length
    ? postulacion.historial
    : [{ estado: postulacion.estado, fecha: postulacion.fechaPostulacion }]
  const notaEntrevista =
    postulacion.estado === 'Entrevista'
      ? historial.findLast(({ estado }) => estado === 'Entrevista')?.nota
      : undefined
  const cita = leerCita(notaEntrevista)
  return (
    <li className={styles.registroPostulacion}>
      <div className={cx(styles.filaPostulacion, expandida && styles.filaExpandida)}>
        <div>
          <h3>
            {vacante ? <Link to={PATHS.candidato.vacante(vacante.id)}>{titulo}</Link> : titulo}
          </h3>
          {empresa && <p className={styles.secundario}>{empresa.nombreComercial}</p>}
        </div>
        <time className={styles.secundario} dateTime={postulacion.fechaPostulacion}>
          {formatDate(new Date(postulacion.fechaPostulacion))}
        </time>
        <Badge tone={TONO_POSTULACION[postulacion.estado]}>
          {ESTADO_POSTULACION_LABELS[postulacion.estado]}
        </Badge>
        <ProgresoPostulacion postulacion={postulacion} />
        <Button
          size="sm"
          variant="tertiary"
          aria-expanded={expandida}
          aria-controls={historialId}
          aria-label={`${expandida ? 'Ocultar' : 'Ver'} historial de ${titulo}`}
          onClick={alternar}
          icon={expandida ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        >
          {expandida ? 'Ocultar' : 'Detalle'}
        </Button>
      </div>
      <div id={historialId} className={styles.historialPostulacion} hidden={!expandida}>
        {expandida && (
          <>
            <div>
              <h4>Historial del proceso</h4>
              <ol className={styles.eventosPostulacion}>
                {historial.map(({ estado, fecha, nota }, indice) => (
                  <li key={`${fecha}-${indice}`}>
                    {estado === 'Entrevista' ? (
                      <CalendarDays size={15} aria-hidden="true" />
                    ) : (
                      <CircleCheck size={15} aria-hidden="true" />
                    )}
                    <p>
                      <strong>{ESTADO_POSTULACION_LABELS[estado]}</strong>
                    </p>
                    <time className={styles.secundario} dateTime={fecha}>
                      {formatDate(new Date(fecha))} · {hora.format(new Date(fecha))}
                    </time>
                    {nota && <p>{nota}</p>}
                  </li>
                ))}
              </ol>
            </div>
            {puedeRetirar(postulacion) && (
              <aside className={styles.accionesSeguimiento} aria-label="Acciones de la postulación">
                {postulacion.estado === 'Entrevista' && (
                  <>
                    <h4>Prepárate para tu entrevista</h4>
                    <p>
                      {cita
                        ? `${formatDate(cita.fecha)}${cita.hora ? ` · ${cita.hora}` : ''}${cita.modalidad ? ` · ${cita.modalidad}` : ''}`
                        : 'Consulta el historial para conocer los detalles de la entrevista.'}
                    </p>
                  </>
                )}
                <div className={styles.accionesEntrevista}>
                  {postulacion.estado === 'Entrevista' && (
                    <a
                      href={`mailto:${CONTACTO_CENTRO.correo}?subject=Asesor%C3%ADa%20para%20entrevista`}
                    >
                      <CalendarDays size={14} aria-hidden="true" /> Agendar asesoría
                    </a>
                  )}
                  <Button size="sm" variant="tertiary" onClick={retirar}>
                    Retirar postulación
                  </Button>
                </div>
              </aside>
            )}
          </>
        )}
      </div>
    </li>
  )
}

export default function MisPostulacionesPage() {
  const { user } = useSession()
  const usuarioId = user?.id ?? ''
  const { state } = useLocation()
  const enviadaId = typeof state?.enviada === 'string' ? state.enviada : null
  const [tab, setTab] = useState<Tab>('activas')
  const [expandida, setExpandida] = useState<string | null>(enviadaId)
  const [objetivo, setObjetivo] = useState<FilaPostulacion | null>(null)
  const [retirando, setRetirando] = useState(false)
  const [errorRetiro, setErrorRetiro] = useState<string | null>(null)
  const { showToast } = useToast()
  const { estado, datos, error, recargar } = useDatos(
    () => cargarSeguimiento(usuarioId),
    [usuarioId],
    {
      escuchar: [...REPOS_CATALOGO, 'postulaciones'],
    },
  )

  async function confirmarRetiro() {
    if (!objetivo || !datos?.candidato || retirando) return
    setRetirando(true)
    try {
      await retirarPostulacion(objetivo.postulacion.id, datos.candidato.id)
      setObjetivo(null)
      showToast({
        tone: 'success',
        title: 'Postulación retirada',
        message: 'Puedes consultar el historial en Finalizadas.',
      })
    } catch (causa) {
      setErrorRetiro(
        causa instanceof RepositoryError
          ? causa.message
          : 'No pudimos retirar la postulación. Inténtalo de nuevo.',
      )
    } finally {
      setRetirando(false)
    }
  }

  const activas = datos?.postulaciones.filter(({ postulacion }) => puedeRetirar(postulacion)) ?? []
  const finalizadas =
    datos?.postulaciones.filter(({ postulacion }) => !puedeRetirar(postulacion)) ?? []
  const idsGuardadas = new Set(datos?.candidato?.vacantesGuardadas)
  const guardadas = datos?.resultados.filter(({ vacante }) => idsGuardadas.has(vacante.id)) ?? []
  const enviada = datos?.postulaciones.find(
    ({ postulacion }) => postulacion.id === enviadaId && puedeRetirar(postulacion),
  )

  function lista(filas: FilaPostulacion[], tipo: 'activas' | 'finalizadas') {
    if (!filas.length)
      return (
        <EmptyState
          title={`Aún no tienes postulaciones ${tipo}`}
          description={
            tipo === 'activas'
              ? 'Busca una vacante y envía tu hoja de vida para iniciar un proceso.'
              : 'Aquí aparecerán los procesos que hayan terminado.'
          }
          icon={ClipboardList}
          actions={
            tipo === 'activas' ? (
              <ButtonLink to={PATHS.candidato.vacantes}>Buscar vacantes</ButtonLink>
            ) : undefined
          }
        />
      )
    return (
      <Card compact className={styles.listaPostulaciones}>
        <div className={styles.cabeceraPostulaciones} aria-hidden="true">
          <span>Vacante</span>
          <span>Fecha</span>
          <span>Estado</span>
          <span>Progreso del proceso</span>
          <span />
        </div>
        <ul className={styles.registros}>
          {filas.map((fila) => (
            <RegistroPostulacion
              key={fila.postulacion.id}
              fila={fila}
              expandida={expandida === fila.postulacion.id}
              alternar={() =>
                setExpandida(expandida === fila.postulacion.id ? null : fila.postulacion.id)
              }
              retirar={() => {
                setErrorRetiro(null)
                setObjetivo(fila)
              }}
            />
          ))}
        </ul>
      </Card>
    )
  }

  return (
    <div className={cx(styles.pagina, styles.cabeceraPantalla)}>
      <PageHeader
        breadcrumbs={MIGAS}
        title="Mis postulaciones"
        description="Sigue el estado de tus procesos y consulta las vacantes que guardaste."
      />
      {estado === 'cargando' && !datos && <LoadingState label="Cargando postulaciones…" />}
      {estado === 'error' && (
        <ErrorState
          title="No pudimos cargar tus postulaciones"
          description={error ?? undefined}
          actions={<Button onClick={recargar}>Reintentar</Button>}
        />
      )}
      {datos && estado !== 'error' && (
        <div className={styles.seguimiento}>
          {enviada && (
            <Alert tone="success" title="Postulación enviada correctamente" live>
              {enviada.vacante?.titulo ?? 'Tu postulación'} ·{' '}
              {ESTADO_POSTULACION_LABELS[enviada.postulacion.estado]}
            </Alert>
          )}
          <Tabs
            label="Postulaciones y vacantes guardadas"
            value={tab}
            onChange={setTab}
            items={[
              {
                id: 'activas',
                label: 'Activas',
                count: activas.length,
                content: lista(activas, 'activas'),
              },
              {
                id: 'finalizadas',
                label: 'Finalizadas',
                count: finalizadas.length,
                content: lista(finalizadas, 'finalizadas'),
              },
              {
                id: 'guardadas',
                label: 'Guardadas',
                count: guardadas.length,
                content: guardadas.length ? (
                  <div className={styles.tarjetas}>
                    {guardadas.map(({ vacante, empresa }) => (
                      <TarjetaVacante
                        key={vacante.id}
                        vacante={vacante}
                        empresa={empresa}
                        candidato={datos.candidato}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="Aún no tienes vacantes guardadas"
                    icon={Heart}
                    description="Usa el corazón de una vacante para guardarla y volver a verla aquí."
                    actions={<ButtonLink to={PATHS.candidato.vacantes}>Buscar vacantes</ButtonLink>}
                  />
                ),
              },
            ]}
          />
          {((tab === 'activas' && activas.length > 0) ||
            (tab === 'finalizadas' && finalizadas.length > 0)) && (
            <p className={styles.secundario}>
              <strong>Etapas:</strong>{' '}
              {ETAPAS.map((etapa) => ESTADO_POSTULACION_LABELS[etapa]).join(' → ')}
            </p>
          )}
        </div>
      )}
      <Modal
        open={Boolean(objetivo)}
        onClose={() => {
          if (!retirando) setObjetivo(null)
        }}
        title="Retirar postulación"
        className={styles.retiro}
        description={`Se cerrará tu participación en «${objetivo?.vacante?.titulo ?? 'esta vacante'}». Podrás consultar el historial en Finalizadas.`}
        footer={
          <>
            <Button variant="secondary" disabled={retirando} onClick={() => setObjetivo(null)}>
              Cancelar
            </Button>
            <Button variant="danger" loading={retirando} onClick={() => void confirmarRetiro()}>
              Confirmar retiro
            </Button>
          </>
        }
      >
        {errorRetiro && (
          <Alert tone="danger" live>
            {errorRetiro}
          </Alert>
        )}
      </Modal>
    </div>
  )
}
