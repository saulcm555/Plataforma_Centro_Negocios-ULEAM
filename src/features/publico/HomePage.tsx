import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  Clock,
  GraduationCap,
  MapPin,
  Search,
  Wallet,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { PATHS } from '@/app/paths'
import { formatMoney } from '@/lib/format'
import { Avatar, Badge, Button, ButtonLink, Select, TextField } from '@/ui'
import { FEATURED_JOBS, type FeaturedJob } from './featuredJobs'
import styles from './HomePage.module.css'

const LOCATION_OPTIONS = [
  { value: 'manta', label: 'Manta' },
  { value: 'portoviejo', label: 'Portoviejo' },
  { value: 'chone', label: 'Chone' },
  { value: 'remoto', label: 'Remoto' },
] as const

// Cifras de vitrina (ficticias) para el prototipo.
const STATS = [
  { value: '120+', label: 'vacantes y pasantías activas' },
  { value: '85', label: 'empresas verificadas' },
  { value: '48 h', label: 'para verificar una empresa' },
  { value: 'Gratis', label: 'servicios básicos para graduados' },
] as const

const STEPS = [
  {
    title: 'Crea tu cuenta',
    text: 'Regístrate como estudiante, graduado o empresa y verifica tu correo.',
  },
  {
    title: 'Completa tu perfil',
    text: 'Agrega tus competencias y certificados; genera tu hoja de vida en PDF.',
  },
  {
    title: 'Postula y da seguimiento',
    text: 'Busca vacantes de empresas verificadas y revisa el estado de cada proceso.',
  },
] as const

function HeroSearch() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const params = new URLSearchParams()
    const trimmed = query.trim()
    if (trimmed) params.set('q', trimmed)
    if (location) params.set('ubicacion', location)
    const search = params.toString()
    navigate(search ? `${PATHS.candidato.vacantes}?${search}` : PATHS.candidato.vacantes)
  }

  return (
    <form
      className={styles.search}
      role="search"
      aria-label="Buscar vacantes"
      onSubmit={handleSubmit}
    >
      <TextField
        label="¿Qué buscas?"
        placeholder="Cargo, carrera o palabra clave"
        icon={<Search size={20} />}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        maxLength={80}
        autoComplete="off"
      />
      <Select
        label="Ubicación"
        placeholder="Todas"
        options={LOCATION_OPTIONS}
        value={location}
        onChange={(event) => setLocation(event.target.value)}
      />
      <Button type="submit" className={styles.searchSubmit} icon={<Search size={18} />}>
        Buscar vacantes
      </Button>
    </form>
  )
}

function JobCard({ job }: { job: FeaturedJob }) {
  return (
    <article className={styles.jobCard}>
      <div className={styles.jobHead}>
        <Avatar name={job.empresa} decorative />
        <div>
          <h3 className={styles.jobTitle}>
            <Link to={PATHS.candidato.vacante(job.id)} className={styles.jobLink}>
              {job.titulo}
            </Link>
          </h3>
          <p className={styles.jobCompany}>{job.empresa}</p>
        </div>
      </div>
      <ul className={styles.jobMeta}>
        <li>
          <MapPin size={16} aria-hidden="true" />
          {job.ubicacion}
        </li>
        <li>
          <Building2 size={16} aria-hidden="true" />
          {job.modalidad}
        </li>
        <li>
          <Wallet size={16} aria-hidden="true" />
          {job.salarioMensual === null
            ? 'Pasantía (sin remuneración fija)'
            : `${formatMoney(job.salarioMensual)} / mes`}
        </li>
      </ul>
      <div className={styles.jobFooter}>
        <Badge tone={job.tipo === 'Pasantía' ? 'info' : 'success'}>{job.tipo}</Badge>
        <span className={styles.jobDate}>
          <Clock size={14} aria-hidden="true" />
          Hace {job.publicadaHaceDias} {job.publicadaHaceDias === 1 ? 'día' : 'días'}
        </span>
      </div>
    </article>
  )
}

/** A1 · Inicio público (Parte 1). */
export default function HomePage() {
  return (
    <>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={`container ${styles.heroInner}`}>
          <p className={styles.overline}>
            <span className={styles.limeDot} aria-hidden="true" />
            Bolsa de Empleo y Centro de Negocios ULEAM
          </p>
          <h1 id="hero-title" className={styles.heroTitle}>
            Tu talento ULEAM, conectado con las empresas de Manabí
          </h1>
          <p className={styles.heroText}>
            Encuentra empleos y pasantías de empresas verificadas, arma tu perfil por competencias y
            genera tu hoja de vida estandarizada en minutos.
          </p>
          <HeroSearch />
          <ul className={styles.stats} aria-label="La plataforma en cifras (datos de demostración)">
            {STATS.map((stat) => (
              <li key={stat.label} className={styles.stat}>
                <span className={styles.statValue}>{stat.value}</span>
                <span className={styles.statLabel}>{stat.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="roles-title">
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.sectionOverline}>Para quién es</p>
              <h2 id="roles-title" className={styles.sectionTitle}>
                Un punto de encuentro entre talento y empresas
              </h2>
            </div>
          </div>
          <div className={styles.roles}>
            <article className={styles.roleCard}>
              <span className={styles.roleIcon} aria-hidden="true">
                <GraduationCap size={28} />
              </span>
              <h3 className={styles.roleTitle}>Soy estudiante o graduado</h3>
              <ul className={styles.benefits}>
                <li>
                  <Check size={18} aria-hidden="true" />
                  Perfil por competencias y certificados verificables.
                </li>
                <li>
                  <Check size={18} aria-hidden="true" />
                  Hoja de vida estandarizada en PDF.
                </li>
                <li>
                  <Check size={18} aria-hidden="true" />
                  Servicios básicos gratuitos para graduados.
                </li>
              </ul>
              <ButtonLink
                to={PATHS.registroCandidato}
                className={styles.roleCta}
                icon={<ArrowRight size={18} />}
              >
                Crear cuenta de candidato
              </ButtonLink>
            </article>
            <article className={styles.roleCard}>
              <span className={styles.roleIcon} aria-hidden="true">
                <Briefcase size={28} />
              </span>
              <h3 className={styles.roleTitle}>Soy empresa</h3>
              <ul className={styles.benefits}>
                <li>
                  <Check size={18} aria-hidden="true" />
                  Verificación de tu empresa en máximo 48 horas laborables.
                </li>
                <li>
                  <Check size={18} aria-hidden="true" />
                  Publica vacantes y pasantías una vez aprobada.
                </li>
                <li>
                  <Check size={18} aria-hidden="true" />
                  Gestiona postulantes con un tablero de seguimiento (ATS).
                </li>
              </ul>
              <ButtonLink
                to={PATHS.registroEmpresa}
                variant="secondary"
                className={styles.roleCta}
                icon={<Building2 size={18} />}
              >
                Registrar mi empresa
              </ButtonLink>
            </article>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.sectionMuted}`} aria-labelledby="jobs-title">
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.sectionOverline}>Oportunidades</p>
              <h2 id="jobs-title" className={styles.sectionTitle}>
                Vacantes destacadas
              </h2>
              <p className={styles.sectionText}>
                Publicadas por empresas verificadas por el Centro de Negocios.
              </p>
            </div>
            <ButtonLink
              to={PATHS.candidato.vacantes}
              variant="tertiary"
              icon={<ArrowRight size={18} />}
            >
              Ver todas las vacantes
            </ButtonLink>
          </div>
          <ul className={styles.jobs}>
            {FEATURED_JOBS.map((job) => (
              <li key={job.id}>
                <JobCard job={job} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="steps-title">
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.sectionOverline}>Cómo funciona</p>
              <h2 id="steps-title" className={styles.sectionTitle}>
                Tres pasos para empezar
              </h2>
            </div>
          </div>
          <ol className={styles.steps}>
            {STEPS.map((step, index) => (
              <li key={step.title} className={styles.step}>
                <span className={styles.stepNumber} aria-hidden="true">
                  {index + 1}
                </span>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepText}>{step.text}</p>
              </li>
            ))}
          </ol>

          <div className={styles.banner}>
            <div>
              <span className={styles.bannerAccent} aria-hidden="true" />
              <h2 className={styles.bannerTitle}>Ferias de empleo y eventos</h2>
              <p className={styles.bannerText}>
                Inscríbete en ferias, charlas y talleres con empresas aliadas y agrégalos a tu
                calendario.
              </p>
            </div>
            <ButtonLink
              to={PATHS.candidato.eventos}
              variant="inverse"
              icon={<CalendarDays size={18} />}
            >
              Ver ferias y eventos
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  )
}
