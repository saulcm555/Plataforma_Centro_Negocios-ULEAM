import {
  ArrowRight,
  Briefcase,
  Building,
  Check,
  CircleCheck,
  Clock,
  DollarSign,
  GraduationCap,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { SECCIONES_INICIO } from '@/app/navigation'
import { PATHS } from '@/app/paths'
import { useDatos, type Evento, type Vacante } from '@/data'
import {
  formatDayMonth,
  formatIsoDate,
  formatLongDate,
  formatMoney,
  formatTime,
  initialsOf,
} from '@/lib/format'
import { useScrollToHash } from '@/layouts/shared/useScrollToHash'
import { Badge, Button, ButtonLink, EmptyState, ErrorState, Logo, Skeleton } from '@/ui'
import { cargarDatosInicio, DESTACADAS_MAX, EVENTOS_MAX, type VacanteDestacada } from './homeData'
import styles from './HomePage.module.css'

const LOCATION_OPTIONS = [
  { value: '', label: 'Todas' },
  { value: 'manta', label: 'Manta, Manabí' },
  { value: 'portoviejo', label: 'Portoviejo, Manabí' },
  { value: 'chone', label: 'Chone, Manabí' },
  { value: 'remoto', label: 'Remoto' },
] as const

const FREQUENT_SEARCHES = [
  'Pasantías',
  'Ing. de Software',
  'Contabilidad',
  'Turismo y hotelería',
  'Remoto',
] as const

const TRUST_POINTS = [
  'Empresas verificadas por la ULEAM',
  'Servicios básicos gratuitos',
  'Datos protegidos (LOPDP)',
] as const

/**
 * Código de color de la página: azul para estudiantes y graduados, rojo para empresas
 * (el mismo que usa el diagrama del hero). Es un refuerzo visual: el texto siempre lo dice.
 */
type Audience = 'candidate' | 'company'

const AUDIENCE_CLASS: Record<Audience, string> = {
  candidate: styles.audienceCandidate ?? '',
  company: styles.audienceCompany ?? '',
}

// Cifras de vitrina (ficticias) para el prototipo. El icono es decorativo: el texto ya lo explica.
const STATS: readonly { value: string; label: string; icon: LucideIcon; audience: Audience }[] = [
  {
    value: '1 250',
    label: 'vacantes y pasantías publicadas en 2026',
    icon: Briefcase,
    audience: 'candidate',
  },
  {
    value: '380',
    label: 'empresas verificadas por el Centro de Negocios',
    icon: ShieldCheck,
    audience: 'company',
  },
  {
    value: '4 800',
    label: 'estudiantes y graduados con perfil activo',
    icon: Users,
    audience: 'candidate',
  },
  {
    value: '92 %',
    label: 'de empresas verificadas en 48 h laborables o menos',
    icon: Clock,
    audience: 'company',
  },
]

const STATS_SOURCE =
  'Cifras del Centro de Negocios ULEAM, corte a diciembre de 2026 (datos ficticios del prototipo).'

const ROLE_STEPS = {
  candidato: [
    { title: 'Crea tu cuenta', text: 'Con tu correo y verificación en un paso.' },
    {
      title: 'Completa tu perfil por competencias',
      text: 'Formación, experiencia, habilidades y certificados.',
    },
    {
      title: 'Postúlate y da seguimiento',
      text: 'Conoce el estado de cada proceso en tiempo real.',
    },
  ],
  empresa: [
    { title: 'Registra tu empresa', text: 'RUC, datos de contacto y documentos de respaldo.' },
    {
      title: 'Verificación en ≤ 48 h laborables',
      text: 'El Centro de Negocios revisa y aprueba tu registro.',
    },
    {
      title: 'Publica vacantes y gestiona postulantes',
      text: 'Tablero ATS con estados del proceso.',
    },
  ],
} as const

function searchUrl(params: Record<string, string>): string {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString()
  return query ? `${PATHS.candidato.vacantes}?${query}` : PATHS.candidato.vacantes
}

/** "TecnoPacífico" → "TP"; "Brisa Creativa" → "BC". Marca de la empresa cuando no hay logotipo. */
function companyMark(name: string): string {
  const initials = initialsOf(name)
  if (initials.length > 1) return initials
  const capitals = name.match(/\p{Lu}/gu) ?? []
  return capitals.length > 1 ? capitals.slice(0, 2).join('') : initials
}

function salaryLabel(vacante: Vacante): string {
  if (vacante.salario === null) return 'Pasantía sin remuneración fija'
  const minimo = formatMoney(vacante.salario)
  return vacante.salarioMaximo ? `${minimo} – ${formatMoney(vacante.salarioMaximo)}` : minimo
}

// ---------------------------------------------------------------------------
// Hero
// ---------------------------------------------------------------------------

function HeroSearch() {
  const navigate = useNavigate()
  const queryId = useId()
  const locationId = useId()
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigate(searchUrl({ q: query.trim(), ubicacion: location }))
  }

  return (
    <form
      className={styles.search}
      role="search"
      aria-label="Buscar vacantes"
      onSubmit={handleSubmit}
    >
      <div className={styles.searchField}>
        <Search size={20} className={styles.searchIcon} aria-hidden="true" />
        <div className={styles.searchControl}>
          <label htmlFor={queryId}>Puesto o palabra clave</label>
          <input
            id={queryId}
            type="search"
            placeholder="Ej.: Desarrollador, contador…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={80}
            autoComplete="off"
          />
        </div>
      </div>
      <div className={styles.searchField}>
        <MapPin size={20} className={styles.searchIcon} aria-hidden="true" />
        <div className={styles.searchControl}>
          <label htmlFor={locationId}>Ubicación</label>
          <select
            id={locationId}
            value={location}
            onChange={(event) => setLocation(event.target.value)}
          >
            {LOCATION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Button type="submit" className={styles.searchSubmit} icon={<Search size={18} />}>
        Buscar vacantes
      </Button>
    </form>
  )
}

/**
 * Visual del hero (Figma A1 · «Visual · Conexión ULEAM»): explica el titular mostrando quién
 * está a cada lado y qué hace el Centro de Negocios en medio. Es contenido real (no decorativo),
 * por eso se lee como figura con su título; los conectores y los iconos sí son decorativos.
 */
function HeroConnection() {
  const titleId = useId()
  return (
    <figure className={styles.connection} aria-labelledby={titleId}>
      <div className={styles.connectionHeader}>
        <p className={styles.sectionOverline}>Cómo te conectamos</p>
        <p id={titleId} className={styles.connectionTitle}>
          Tu talento y las empresas, con la ULEAM como garantía
        </p>
      </div>

      <ol className={styles.connectionDiagram}>
        <li className={`${styles.connectionNode} ${styles.nodeCandidate}`}>
          <span className={styles.nodeIcon} aria-hidden="true">
            <GraduationCap size={22} />
          </span>
          <strong>Estudiantes y graduados</strong>
          <small>Perfil por competencias y hoja de vida</small>
        </li>
        <li className={styles.connectionHub}>
          <span className={styles.hubSeal} aria-hidden="true">
            <Logo height={28} />
          </span>
          <strong>Centro de Negocios ULEAM</strong>
          <small>Verifica cada empresa en 48 h laborables o menos</small>
        </li>
        <li className={`${styles.connectionNode} ${styles.nodeCompany}`}>
          <span className={styles.nodeIcon} aria-hidden="true">
            <Building size={22} />
          </span>
          <strong>Empresas de Manabí</strong>
          <small>Publican vacantes y pasantías</small>
        </li>
      </ol>

      <p className={styles.connectionResult}>
        <span className={styles.resultIcon} aria-hidden="true">
          <CircleCheck size={18} />
        </span>
        <span>
          <strong>Resultado: postulas solo a empresas verificadas</strong>
          <small>y sigues cada proceso desde tu panel.</small>
        </span>
      </p>
    </figure>
  )
}

/**
 * Fondo del hero: ondas, arco rojo y círculo sobre el azul institucional. Puramente decorativo;
 * `slice` lo recorta como un fondo «cover», así que no se deforma en ningún ancho.
 */
function HeroDecoration() {
  return (
    <svg
      className={styles.heroDecoration}
      viewBox="0 0 1440 880"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <path className={styles.waveLight} d="M0 150C320 70 560 270 900 180S1300 50 1440 120V0H0Z" />
      <path
        className={styles.waveLight}
        d="M0 470C360 380 700 560 1040 460S1380 340 1440 370V560C1200 640 860 510 520 600S120 600 0 640Z"
      />
      <path
        className={styles.waveDark}
        d="M0 680C300 580 600 780 960 660S1320 530 1440 600V880H0Z"
      />
      <circle className={styles.decorArc} cx="-60" cy="1300" r="560" />
      <circle className={styles.decorCircle} cx="1330" cy="250" r="118" />
    </svg>
  )
}

function Hero() {
  return (
    <section
      id={SECCIONES_INICIO.inicio}
      className={`${styles.hero} ${styles.ancla}`}
      aria-labelledby="hero-title"
    >
      <HeroDecoration />
      <div className={`container ${styles.heroInner}`}>
        <div className={styles.heroCopy}>
          <p className={styles.overline}>
            <GraduationCap size={16} aria-hidden="true" />
            Bolsa de Empleo y Centro de Negocios ULEAM
          </p>
          {/* Las comillas son tipográficas: se ocultan al lector para que el nombre se lea limpio. */}
          <h1 id="hero-title" className={styles.heroTitle}>
            <span className={styles.titleLead}>
              Conecta tu <em>talento</em>
            </span>{' '}
            <span className={styles.titleWord}>
              <span className={styles.titleQuote} aria-hidden="true">
                “
              </span>
              ULEAM
              <span className={styles.titleQuote} aria-hidden="true">
                ”
              </span>
            </span>{' '}
            <span className={styles.titleClose}>con las empresas de Manabí</span>
          </h1>
          <p className={styles.heroText}>
            Encuentra empleos y pasantías verificadas, crea tu hoja de vida por competencias y sigue
            cada postulación en un solo lugar. Gratis para estudiantes y graduados.
          </p>
          <div className={styles.searchFrame}>
            <HeroSearch />
          </div>
          <div className={styles.frequent}>
            <span id="busquedas-frecuentes" className={styles.frequentLabel}>
              Búsquedas frecuentes:
            </span>
            <ul className={styles.frequentList} aria-labelledby="busquedas-frecuentes">
              {FREQUENT_SEARCHES.map((term) => (
                <li key={term}>
                  <Link to={searchUrl({ q: term })} className={styles.frequentChip}>
                    <Plus size={16} aria-hidden="true" />
                    {term}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <ul className={styles.trust}>
            {TRUST_POINTS.map((point) => (
              <li key={point}>
                <span className={styles.trustIcon} aria-hidden="true">
                  <Check size={12} strokeWidth={3} />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        {/* Escenario del diagrama: las placas inclinadas quedan detrás del vidrio y se difuminan. */}
        <div className={styles.connectionStage}>
          <HeroConnection />
        </div>
      </div>
    </section>
  )
}

function StatsBand() {
  const sourceId = useId()
  return (
    <section
      className={`container ${styles.statsBand}`}
      aria-label="La plataforma en cifras"
      aria-describedby={sourceId}
    >
      <ul className={styles.stats}>
        {STATS.map(({ value, label, icon: Icon, audience }) => (
          <li key={label} className={`${styles.stat} ${AUDIENCE_CLASS[audience]}`}>
            <span className={styles.statHead}>
              <span className={styles.statValue}>{value}</span>
              <span className={styles.statIcon} aria-hidden="true">
                <Icon size={22} />
              </span>
            </span>
            <span className={styles.statLabel}>{label}</span>
          </li>
        ))}
      </ul>
      <p id={sourceId} className={styles.statsSource}>
        {STATS_SOURCE}
      </p>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Vacantes destacadas
// ---------------------------------------------------------------------------

function JobCard({ vacante, empresa }: VacanteDestacada) {
  const empresaNombre = empresa?.razonSocial ?? 'Empresa verificada'
  return (
    <article className={styles.jobCard}>
      <div className={styles.jobHead}>
        <span className={styles.companyMark} aria-hidden="true">
          {companyMark(empresa?.nombreComercial ?? empresaNombre)}
        </span>
        <div>
          <h3 className={styles.jobTitle}>
            <Link to={PATHS.candidato.vacante(vacante.id)} className={styles.cardLink}>
              {vacante.titulo}
            </Link>
          </h3>
          <p className={styles.jobCompany}>
            {empresaNombre}
            <ShieldCheck size={14} className={styles.verified} aria-hidden="true" />
            <span className="visually-hidden">(empresa verificada)</span>
          </p>
        </div>
      </div>
      <ul className={styles.jobMeta}>
        <li>
          <MapPin size={16} aria-hidden="true" />
          {vacante.ubicacion}
        </li>
        <li>
          <Building size={16} aria-hidden="true" />
          {vacante.modalidad}
        </li>
        <li className={styles.jobMetaFull}>
          <DollarSign size={16} aria-hidden="true" />
          <span className="visually-hidden">Salario: </span>
          {salaryLabel(vacante)}
        </li>
      </ul>
      <div className={styles.jobTags}>
        <Badge tone="brand">{vacante.tipo}</Badge>
        <Badge>{vacante.area}</Badge>
      </div>
      <p className={styles.jobFooter}>
        <span className={styles.jobDate}>
          <Clock size={14} aria-hidden="true" />
          Publicada el {formatIsoDate(vacante.fechaPublicacion)}
        </span>
      </p>
    </article>
  )
}

function CardSkeletons({ count, height }: { count: number; height: number }) {
  return Array.from({ length: count }, (_, index) => (
    <li key={index}>
      <div className={styles.skeletonCard}>
        <Skeleton height={height} radius="var(--radius-md)" />
      </div>
    </li>
  ))
}

function SectionHeader({
  id,
  overline,
  title,
  text,
  action,
}: {
  id: string
  overline: string
  title: string
  text?: string
  action: ReactNode
}) {
  return (
    <div className={styles.sectionHeader}>
      <div>
        <p className={styles.sectionOverline}>{overline}</p>
        <h2 id={id} className={styles.sectionTitle}>
          {title}
        </h2>
        {text && <p className={styles.sectionText}>{text}</p>}
      </div>
      {action}
    </div>
  )
}

function EventCard({ evento }: { evento: Evento }) {
  const inicio = new Date(evento.inicio)
  const fin = new Date(evento.fin)
  const { day, month } = formatDayMonth(inicio)
  const enLinea = evento.modalidad === 'Remota'
  return (
    <article className={styles.eventCard}>
      <span className={styles.eventDate} aria-hidden="true">
        <span className={styles.eventDay}>{day}</span>
        <span className={styles.eventMonth}>{month}</span>
      </span>
      <div className={styles.eventBody}>
        <Badge tone={enLinea ? 'success' : 'info'}>{enLinea ? 'En línea' : evento.modalidad}</Badge>
        <h3 className={styles.eventTitle}>
          <Link to={PATHS.candidato.eventos} className={styles.cardLink}>
            {evento.titulo}
          </Link>
        </h3>
        <p className={styles.eventMeta}>
          <span className="visually-hidden">{formatLongDate(inicio)}, </span>
          {evento.lugar} · {formatTime(inicio)}–{formatTime(fin)}
        </p>
      </div>
    </article>
  )
}

function Highlights() {
  const { estado, datos, error, recargar } = useDatos(() => cargarDatosInicio(), [])
  const cargando = estado === 'cargando' && !datos
  const errorState =
    estado === 'error' ? (
      <ErrorState
        title="No pudimos cargar las vacantes y eventos"
        description={error ?? undefined}
        titleAs="h3"
        actions={
          <Button variant="secondary" onClick={recargar}>
            Reintentar
          </Button>
        }
      />
    ) : null

  return (
    <>
      <section
        id={SECCIONES_INICIO.oportunidades}
        className={`${styles.sectionJobs} ${styles.ancla}`}
        aria-labelledby="jobs-title"
      >
        <div className="container">
          <SectionHeader
            id="jobs-title"
            overline="Oportunidades"
            title="Vacantes destacadas de la semana"
            text="Publicadas por empresas verificadas por el Centro de Negocios."
            action={
              <ButtonLink
                to={PATHS.candidato.vacantes}
                variant="secondary"
                icon={<ArrowRight size={18} />}
              >
                Ver todas las vacantes
              </ButtonLink>
            }
          />
          {errorState ??
            (!cargando && datos?.vacantes.length === 0 ? (
              <EmptyState
                title="Aún no hay vacantes publicadas"
                description="Vuelve pronto: las empresas verificadas publican nuevas oportunidades cada semana."
                titleAs="h3"
              />
            ) : (
              <ul className={styles.cardGrid} aria-busy={cargando}>
                {cargando ? (
                  <CardSkeletons count={DESTACADAS_MAX} height={168} />
                ) : (
                  datos?.vacantes.map((item) => (
                    <li key={item.vacante.id}>
                      <JobCard {...item} />
                    </li>
                  ))
                )}
              </ul>
            ))}
        </div>
      </section>

      <div className={`container ${styles.rolesSection}`}>
        <RoleCards />
      </div>

      <section
        id={SECCIONES_INICIO.agenda}
        className={`${styles.sectionAgenda} ${styles.ancla}`}
        aria-labelledby="events-title"
      >
        <div className="container">
          <SectionHeader
            id="events-title"
            overline="Agenda"
            title="Próximas ferias y eventos"
            action={
              <ButtonLink
                to={PATHS.candidato.eventos}
                variant="tertiary"
                icon={<ArrowRight size={18} />}
              >
                Ver calendario completo
              </ButtonLink>
            }
          />
          {errorState ??
            (!cargando && datos?.eventos.length === 0 ? (
              <EmptyState
                title="No hay eventos programados"
                description="Publicaremos aquí las próximas ferias, talleres y charlas."
                titleAs="h3"
              />
            ) : (
              <ul className={styles.cardGrid} aria-busy={cargando}>
                {cargando ? (
                  <CardSkeletons count={EVENTOS_MAX} height={96} />
                ) : (
                  datos?.eventos.map((evento) => (
                    <li key={evento.id}>
                      <EventCard evento={evento} />
                    </li>
                  ))
                )}
              </ul>
            ))}
        </div>
      </section>
    </>
  )
}

// ---------------------------------------------------------------------------
// Para estudiantes / para empresas
// ---------------------------------------------------------------------------

function RoleCard({
  id,
  title,
  icon,
  audience,
  steps,
  cta,
  anclaId,
}: {
  id: string
  /** `id` del apartado, para que el menú pueda llevar directamente a esta tarjeta. */
  anclaId?: string
  title: string
  icon: ReactNode
  audience: Audience
  steps: readonly { title: string; text: string }[]
  cta: ReactNode
}) {
  return (
    <article
      id={anclaId}
      className={`${styles.roleCard} ${AUDIENCE_CLASS[audience]} ${styles.ancla}`}
      aria-labelledby={id}
    >
      <div className={styles.roleHead}>
        <span className={styles.roleIcon} aria-hidden="true">
          {icon}
        </span>
        <h2 id={id} className={styles.roleTitle}>
          {title}
        </h2>
      </div>
      <ol className={styles.roleSteps}>
        {steps.map((step, index) => (
          <li key={step.title}>
            <span className={styles.stepNumber} aria-hidden="true">
              {index + 1}
            </span>
            <span>
              <strong>{step.title}</strong>
              <span className={styles.stepText}>{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
      {cta}
    </article>
  )
}

function RoleCards() {
  return (
    <div className={styles.roles}>
      <RoleCard
        id="rol-candidatos"
        title="Para estudiantes y graduados"
        icon={<GraduationCap size={24} />}
        audience="candidate"
        steps={ROLE_STEPS.candidato}
        cta={
          <ButtonLink to={PATHS.registro} icon={<ArrowRight size={18} />}>
            Crear cuenta de candidato
          </ButtonLink>
        }
      />
      <RoleCard
        id="rol-empresas"
        anclaId={SECCIONES_INICIO.empresas}
        title="Para empresas"
        icon={<Building size={24} />}
        audience="company"
        steps={ROLE_STEPS.empresa}
        cta={
          <ButtonLink
            to={PATHS.registroEmpresa}
            variant="secondary"
            icon={<ArrowRight size={18} />}
          >
            Registrar mi empresa
          </ButtonLink>
        }
      />
    </div>
  )
}

/** A1 · Inicio público (Parte 1). Estructura y contenido según Figma «02 · Prototipo Desktop». */
export default function HomePage() {
  // El menú público lleva a los apartados de esta página («/#oportunidades»…).
  useScrollToHash()
  return (
    <>
      <Hero />
      <StatsBand />
      <Highlights />
    </>
  )
}
