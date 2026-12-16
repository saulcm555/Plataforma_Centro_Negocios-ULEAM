import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Clock,
  FileText,
  Heart,
  MapPin,
  Search,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import { cambiarVacanteGuardada, ESTADO_POSTULACION_LABELS, useDatos, type Candidato } from '@/data'
import { fechaCorta, TONO_POSTULACION, tonoAfinidad } from '@/features/vacantes-empresa/ats'
import { Encabezado } from '@/features/vacantes-empresa/Encabezado'
import { mostrarSalario } from '@/features/vacantes-empresa/vacantesEmpresa'
import { formatDate } from '@/lib/format'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  LinkCard,
  LinkCardLink,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  useToast,
} from '@/ui'
import { cargarInicio, haceDias, progresoPerfil, type VacanteInicio } from './perfil'
import styles from './perfil.module.css'
import { Progreso } from './Progreso'

const MIGAS = [{ label: 'Portal del candidato' }, { label: 'Inicio' }]
const mesCorto = new Intl.DateTimeFormat('es-EC', { month: 'short' })
const hora = new Intl.DateTimeFormat('es-EC', { hour: '2-digit', minute: '2-digit' })

interface IndicadorProps {
  icon: LucideIcon
  titulo: string
  valor: ReactNode
  detalle: string
  children?: ReactNode
}

function Indicador({ icon: Icon, titulo, valor, detalle, children }: IndicadorProps) {
  return (
    <Card compact>
      <h2 className={styles.indicadorTitulo}>
        <span className={styles.icono} aria-hidden="true">
          <Icon size={18} />
        </span>
        {titulo}
      </h2>
      <p className={styles.indicadorValor}>{valor}</p>
      <p className={styles.secundario}>{detalle}</p>
      {children}
    </Card>
  )
}

interface TarjetaVacanteProps {
  item: VacanteInicio
  guardada: boolean
  guardando: boolean
  onGuardar: () => void
}

function TarjetaVacante({ item, guardada, guardando, onGuardar }: TarjetaVacanteProps) {
  const { vacante, empresa, estadoEmpresa, afinidad } = item
  return (
    <LinkCard as="li" className={styles.recomendada}>
      <div className={styles.recomendadaCabecera}>
        <Avatar name={empresa} decorative />
        <div className={styles.filaTexto}>
          <h3 className={styles.filaTitulo}>
            <LinkCardLink to={PATHS.candidato.vacante(vacante.id)}>{vacante.titulo}</LinkCardLink>
          </h3>
          <p className={styles.ubicacion}>
            {empresa}
            {estadoEmpresa === 'Aprobada' && (
              <>
                <ShieldCheck className={styles.verificada} size={16} aria-hidden="true" />
                <span className="visually-hidden">(empresa verificada)</span>
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          className={`${styles.accion} ${styles.corazon}`}
          aria-pressed={guardada}
          aria-label={`Guardar ${vacante.titulo}`}
          disabled={guardando}
          onClick={onGuardar}
        >
          <Heart size={20} aria-hidden="true" />
        </button>
      </div>
      <p className={styles.ubicacion}>
        <MapPin size={16} aria-hidden="true" />
        {vacante.ubicacion} · {vacante.modalidad}
      </p>
      <p className={styles.secundario}>{mostrarSalario(vacante)}</p>
      <div className={styles.chips}>
        <Badge tone="brand">{vacante.tipo}</Badge>
        <Badge>{vacante.area}</Badge>
      </div>
      <div className={styles.recomendadaPie}>
        <p className={styles.ubicacion}>
          <Clock size={16} aria-hidden="true" />
          Publicada {haceDias(vacante.fechaPublicacion)}
        </p>
        {afinidad > 0 ? (
          <Badge tone={tonoAfinidad(afinidad)}>{afinidad} % afín a tu perfil</Badge>
        ) : (
          <Badge>Reciente</Badge>
        )}
      </div>
    </LinkCard>
  )
}

/** C1 – Inicio del candidato. */
export default function InicioCandidatoPage() {
  const { user } = useSession()
  const { showToast } = useToast()
  const [guardando, setGuardando] = useState(false)
  const [guardadoEnCurso, setGuardadoEnCurso] = useState<{
    perfil: Candidato
    vacantes: string[]
  } | null>(null)
  const [verGuardadas, setVerGuardadas] = useState(false)
  const usuarioId = user?.id ?? ''
  const { estado, datos, error, recargar } = useDatos(() => cargarInicio(usuarioId), [usuarioId], {
    escuchar: ['candidatos'],
  })

  if (estado === 'error' || !datos) {
    return (
      <>
        <Encabezado migas={MIGAS} title="Inicio" />
        {estado === 'error' ? (
          <ErrorState
            title="No pudimos cargar tu inicio"
            description={error ?? undefined}
            actions={<Button onClick={recargar}>Reintentar</Button>}
          />
        ) : (
          <LoadingState label="Cargando tu inicio…" />
        )}
      </>
    )
  }

  const {
    candidato,
    postulaciones,
    activas,
    entrevistas,
    proxima,
    vigentes,
    recomendadas,
    ferias,
    enUnaSemana,
  } = datos
  const { porcentaje, pasos } = progresoPerfil(candidato)
  const completo = porcentaje === 100
  const idsGuardadas =
    guardadoEnCurso?.perfil === candidato
      ? guardadoEnCurso.vacantes
      : (candidato.vacantesGuardadas ?? [])
  const guardadas = vigentes.filter((v) => idsGuardadas.includes(v.vacante.id))
  const porCerrar = guardadas.filter((v) => v.vacante.fechaCierre <= enUnaSemana).length

  async function alternarGuardada(id: string) {
    const guardar = !idsGuardadas.includes(id)
    const vacantes = guardar ? [...idsGuardadas, id] : idsGuardadas.filter((item) => item !== id)
    setGuardando(true)
    setGuardadoEnCurso({ perfil: candidato, vacantes })
    try {
      await cambiarVacanteGuardada(candidato.id, id, guardar)
    } catch {
      setGuardadoEnCurso(null)
      showToast({
        tone: 'danger',
        title: 'No pudimos guardar el cambio',
        message: 'Inténtalo de nuevo.',
      })
    } finally {
      setGuardando(false)
    }
  }

  let resumen = 'Completa tu perfil y postula a tu primera vacante. El servicio es gratuito.'
  if (entrevistas.length > 0) {
    resumen = `Tienes ${entrevistas.length} ${entrevistas.length === 1 ? 'postulación' : 'postulaciones'} en etapa de entrevista.`
  } else if (postulaciones.length > 0) {
    resumen = 'Revisa el avance de tus postulaciones y las vacantes afines a tu perfil.'
  }

  return (
    <>
      <Encabezado
        migas={MIGAS}
        title={`Hola, ${candidato.nombres}`}
        description={resumen}
        actions={
          <>
            <ButtonLink
              to={PATHS.candidato.hojaDeVida}
              variant="secondary"
              icon={<FileText size={18} />}
            >
              Ver mi hoja de vida
            </ButtonLink>
            <ButtonLink to={PATHS.candidato.vacantes} icon={<Search size={18} />}>
              Buscar vacantes
            </ButtonLink>
          </>
        }
      />
      <div className={styles.columna}>
        <div className={styles.resumen}>
          <Card
            title={`Tu perfil está al ${porcentaje} %`}
            actions={
              <Badge tone={completo ? 'success' : 'warning'}>
                {completo ? 'Completo' : 'Incompleto'}
              </Badge>
            }
          >
            <Progreso porcentaje={porcentaje} />
            <ul className={styles.pasos}>
              {pasos.map((paso) => (
                <li key={paso.id} className={paso.completo ? undefined : styles.pendiente}>
                  {paso.completo ? (
                    <CircleCheck size={18} aria-hidden="true" />
                  ) : (
                    <CircleAlert size={18} aria-hidden="true" />
                  )}
                  <span>
                    {paso.titulo}
                    {paso.id === 'competencias' &&
                      paso.completo &&
                      ` (${candidato.competencias.length})`}
                    {paso.completo ? (
                      <span className="visually-hidden"> (completo)</span>
                    ) : (
                      `: ${paso.pendiente}`
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <div>
              <ButtonLink
                to={PATHS.candidato.perfil}
                size="sm"
                variant={completo ? 'secondary' : 'primary'}
                icon={<ArrowRight size={16} />}
              >
                {completo ? 'Actualizar perfil' : 'Completar perfil'}
              </ButtonLink>
            </div>
          </Card>
          <Indicador
            icon={Briefcase}
            titulo="Postulaciones activas"
            valor={activas}
            detalle={`${entrevistas.length} en etapa de entrevista`}
          />
          <Indicador
            icon={CalendarDays}
            titulo="Próxima entrevista"
            valor={
              proxima?.cita
                ? formatDate(proxima.cita.fecha).slice(0, 5)
                : entrevistas.length > 0
                  ? 'Por definir'
                  : '—'
            }
            detalle={
              proxima?.cita
                ? [
                    proxima.empresa,
                    [proxima.cita.hora, proxima.cita.modalidad && `(${proxima.cita.modalidad})`]
                      .filter(Boolean)
                      .join(' '),
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : entrevistas.length > 0
                  ? 'La empresa te confirmará la fecha'
                  : 'Aún no tienes entrevistas'
            }
          />
          <Indicador
            icon={Heart}
            titulo="Vacantes guardadas"
            valor={guardadas.length}
            detalle={
              guardadas.length === 0
                ? 'Usa el corazón para guardar'
                : `${porCerrar} ${porCerrar === 1 ? 'cierra' : 'cierran'} esta semana`
            }
          >
            {guardadas.length > 0 && (
              <Button variant="tertiary" size="sm" onClick={() => setVerGuardadas(true)}>
                Ver guardadas
              </Button>
            )}
          </Indicador>
        </div>

        <div className={styles.dosColumnas}>
          <Card
            as="section"
            title="Postulaciones recientes"
            actions={
              postulaciones.length > 0 && (
                <Link to={PATHS.candidato.postulaciones}>
                  Ver todas<span className="visually-hidden"> las postulaciones</span>
                </Link>
              )
            }
          >
            {postulaciones.length === 0 ? (
              <EmptyState
                titleAs="h3"
                title="Aún no has postulado"
                description="Cuando postules a una vacante, aquí verás en qué etapa está."
                actions={
                  <ButtonLink to={PATHS.candidato.vacantes} variant="secondary">
                    Explorar vacantes
                  </ButtonLink>
                }
              />
            ) : (
              <ul className={styles.lista}>
                {postulaciones.slice(0, 4).map((p) => (
                  <li key={p.id} className={styles.fila}>
                    <span className={styles.iconoNeutro} aria-hidden="true">
                      <Building2 size={18} />
                    </span>
                    <div className={styles.filaTexto}>
                      <h3 className={styles.filaTitulo}>{p.titulo}</h3>
                      <p className={styles.secundario}>
                        {p.empresa} · {fechaCorta(p.actualizada)}
                      </p>
                    </div>
                    <Badge tone={TONO_POSTULACION[p.estado]}>
                      {ESTADO_POSTULACION_LABELS[p.estado]}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            as="section"
            title="Recomendadas para ti"
            actions={
              <Link to={PATHS.candidato.vacantes}>
                Ver más<span className="visually-hidden"> vacantes</span>
              </Link>
            }
          >
            {recomendadas.length === 0 ? (
              <p className={styles.secundario}>
                No hay vacantes nuevas que cumplan tus preferencias. Puedes cambiarlas en{' '}
                <Link to={PATHS.candidato.perfil}>tu perfil</Link>.
              </p>
            ) : (
              <>
                <Alert>
                  Sugerencias orientativas según tus competencias. No reemplazan tu criterio ni la
                  decisión de la empresa.
                  <details className={styles.porQue}>
                    <summary>¿Por qué veo esto?</summary>
                    Comparamos solo tus competencias con las que pide cada vacante, y aplicamos tus
                    preferencias. Nunca usamos tu edad, sexo ni otros datos personales.
                  </details>
                </Alert>
                <ul className={styles.lista}>
                  {recomendadas.map((item) => (
                    <TarjetaVacante
                      key={item.vacante.id}
                      item={item}
                      guardada={idsGuardadas.includes(item.vacante.id)}
                      guardando={guardando}
                      onGuardar={() => alternarGuardada(item.vacante.id)}
                    />
                  ))}
                </ul>
              </>
            )}
          </Card>
        </div>

        <section className={styles.ferias} aria-labelledby="proximas-ferias">
          <h2 id="proximas-ferias" className={styles.tituloSeccion}>
            Próximas ferias y eventos
          </h2>
          {ferias.length === 0 && (
            <p className={styles.secundario}>No hay eventos programados por ahora.</p>
          )}
          {ferias.slice(0, 2).map(({ evento, inscrito }) => {
            const inicio = new Date(evento.inicio)
            return (
              <div key={evento.id} className={styles.feria}>
                <p className={styles.feriaFecha}>
                  <span className={styles.feriaDia}>{inicio.getDate()}</span>
                  {mesCorto.format(inicio)}
                </p>
                <div className={styles.filaTexto}>
                  <h3 className={styles.tituloSeccion}>{evento.titulo}</h3>
                  <p className={styles.feriaDetalle}>
                    {hora.format(inicio)} · {evento.lugar} · {evento.modalidad}
                  </p>
                </div>
                <ButtonLink
                  to={PATHS.candidato.eventos}
                  variant={inscrito ? 'inverse' : 'primary'}
                  icon={<CalendarDays size={18} />}
                >
                  {inscrito ? 'Ver inscripción' : 'Inscribirme'}
                  <span className="visually-hidden">: {evento.titulo}</span>
                </ButtonLink>
              </div>
            )
          })}
        </section>
      </div>
      <Modal
        open={verGuardadas}
        onClose={() => setVerGuardadas(false)}
        title="Vacantes guardadas"
        description="Solo se muestran las que siguen abiertas."
      >
        {guardadas.length === 0 ? (
          <p>Ya no tienes vacantes guardadas.</p>
        ) : (
          <ul className={styles.lista}>
            {guardadas.map((item) => (
              <TarjetaVacante
                key={item.vacante.id}
                item={item}
                guardada
                guardando={guardando}
                onGuardar={() => alternarGuardada(item.vacante.id)}
              />
            ))}
          </ul>
        )}
      </Modal>
    </>
  )
}
