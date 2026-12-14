import { Link } from 'react-router'
import { PATHS } from '@/app/paths'
import { Logo } from '@/ui'
import styles from './PublicLayout.module.css'

const FOOTER_COLUMNS = [
  {
    heading: 'Candidatos',
    links: [
      { to: PATHS.registroCandidato, label: 'Crear cuenta' },
      { to: PATHS.candidato.vacantes, label: 'Buscar vacantes' },
      { to: PATHS.candidato.eventos, label: 'Ferias y eventos' },
    ],
  },
  {
    heading: 'Empresas',
    links: [
      { to: PATHS.registroEmpresa, label: 'Registrar mi empresa' },
      { to: PATHS.ingresar, label: 'Publicar vacantes' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { to: PATHS.terminos, label: 'Términos y condiciones' },
      { to: PATHS.privacidad, label: 'Política de privacidad (LOPDP)' },
      { to: PATHS.guiaEstados, label: 'Guía de estados de interfaz' },
    ],
  },
] as const

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.footerGrid}`}>
        <div className={styles.footerAbout}>
          <span className={styles.footerLogo}>
            <Logo variant="white" height={40} />
          </span>
          <p>
            Plataforma Integral de Empleo y Centro de Negocios: conecta a estudiantes y graduados de
            la ULEAM con empresas verificadas de Manabí y el país.
          </p>
        </div>
        {FOOTER_COLUMNS.map((column) => (
          <nav key={column.heading} aria-label={column.heading}>
            <h2 className={styles.footerHeading}>{column.heading}</h2>
            <ul className={styles.footerList}>
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className={`container ${styles.footerBottom}`}>
        <p>
          © {CURRENT_YEAR} Universidad Laica Eloy Alfaro de Manabí · Prototipo académico IS-701.
        </p>
        <p>Todos los datos mostrados son ficticios.</p>
      </div>
    </footer>
  )
}
