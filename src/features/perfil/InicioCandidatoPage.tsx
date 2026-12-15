import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  FileText,
  MapPin,
  Search,
  Ticket,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import { ESTADO_POSTULACION_LABELS, useDatos } from '@/data'
import { fechaCorta, TONO_POSTULACION, tonoAfinidad } from '@/features/vacantes-empresa/ats'
import { Encabezado } from '@/features/vacantes-empresa/Encabezado'
import { mostrarSalario } from '@/features/vacantes-empresa/vacantesEmpresa'
import { Alert, Badge, Button, ButtonLink, Card, EmptyState, ErrorState, LoadingState } from '@/ui'
import { cargarInicio, progresoPerfil } from './perfil'
import styles from './perfil.module.css'
import { Progreso } from './Progreso'

const MIGAS = [{ label: 'Portal del candidato' }, { label: 'Inicio' }]
const mesCorto = new Intl.DateTimeFormat('es-EC', { month: 'short' })
const hora = new Intl.DateTimeFormat('es-EC', { hour: '2-digit', minute: '2-digit' })

interface IndicadorProps {
  icon: LucideIcon
  titulo: string
  valor: number
  detalle: string
}

function Indicador({ icon: Icon, titulo, valor, detalle }: IndicadorProps) {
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
    </Card>
  )
}

/** C1 – Inicio del candidato. */
export default function InicioCandidatoPage() {
  const { user } = useSession()
  const usuarioId = user?.id ?? ''
  const { estado, datos, error, recargar } = useDatos(() => cargarInicio(usuarioId), [usuarioId])

  if (estado !== 'listo' || !datos) {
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

  const { candidato, postulaciones, activas, entrevistas, recomendadas, ferias } = datos
  const { porcentaje, pasos } = progresoPerfil(candidato)
  const completo = porcentaje === 100
  const inscritas = ferias.filter((f) => f.inscrito).length
  const [entrevista] = entrevistas
  let resumen = 'Completa tu perfil y postula a tu primera vacante. El servicio es gratuito.'
  if (entrevista) {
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
            detalle={`${postulaciones.length} en total`}
          />
          <Indicador
            icon={CalendarCheck}
            titulo="En entrevista"
            valor={entrevistas.length}
            detalle={
              entrevista
                ? [entrevista.empresa, entrevista.nota].filter(Boolean).join(': ')
                : 'Aún no tienes entrevistas'
            }
          />
          <Indicador
            icon={Ticket}
            titulo="Ferias y eventos"
            valor={inscritas}
            detalle={inscritas === 1 ? 'Inscripción activa' : 'Inscripciones activas'}
          />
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
                No hay vacantes afines por ahora. Agrega competencias en{' '}
                <Link to={PATHS.candidato.perfil}>tu perfil</Link> para recibir sugerencias.
              </p>
            ) : (
              <>
                <Alert>
                  Sugerencias orientativas: solo comparan tus competencias con las que pide la
                  vacante. No reemplazan tu criterio ni la decisión de la empresa.
                </Alert>
                <ul className={styles.lista}>
                  {recomendadas.map(({ vacante, empresa, afinidad }) => (
                    <li key={vacante.id} className={styles.recomendada}>
                      <h3 className={styles.filaTitulo}>
                        <Link to={PATHS.candidato.vacante(vacante.id)}>{vacante.titulo}</Link>
                      </h3>
                      <p className={styles.secundario}>{empresa}</p>
                      <p className={styles.ubicacion}>
                        <MapPin size={16} aria-hidden="true" />
                        {vacante.ubicacion} · {vacante.modalidad}
                      </p>
                      <p className={styles.secundario}>{mostrarSalario(vacante)}</p>
                      <div className={styles.chips}>
                        <Badge>{vacante.tipo}</Badge>
                        <Badge tone={tonoAfinidad(afinidad)}>{afinidad} % afín a tu perfil</Badge>
                      </div>
                    </li>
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
    </>
  )
}
