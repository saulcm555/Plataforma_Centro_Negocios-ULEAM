import { Check, ChevronDown, ChevronUp, ClipboardList, Heart } from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import {
  ESTADO_POSTULACION_LABELS,
  RepositoryError,
  useDatos,
  type EstadoPostulacion,
  type Postulacion,
} from '@/data'
import { TONO_POSTULACION } from '@/features/vacantes-empresa/ats'
import { Encabezado } from '@/features/vacantes-empresa/Encabezado'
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
            <h4>Historial del proceso</h4>
            <ol className={styles.eventosPostulacion}>
              {historial.map(({ estado, fecha, nota }, indice) => (
                <li key={`${fecha}-${indice}`}>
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
            {puedeRetirar(postulacion) && (
              <Button size="sm" variant="secondary" onClick={retirar}>
                Retirar postulación
              </Button>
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
  const guardadas = datos?.resultados.filter(({ vacante }) => datos.guardadas.has(vacante.id)) ?? []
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
    <div className={styles.pagina}>
      <Encabezado
        migas={MIGAS}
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
                        guardada={datos.guardadas.get(vacante.id)}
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
        </div>
      )}
      <Modal
        open={Boolean(objetivo)}
        onClose={() => {
          if (!retirando) setObjetivo(null)
        }}
        title="Retirar postulación"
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
