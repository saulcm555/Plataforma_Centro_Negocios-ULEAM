import { Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router'
import { CONTACTO_CENTRO } from '@/app/contacto'
import { PATHS } from '@/app/paths'
import { CONSENTIMIENTOS_VIGENTES } from '@/data'
import { formatIsoDate } from '@/lib/format'
import { Logo } from '@/ui'
import styles from './PublicLayout.module.css'

// Solo enlaces a pantallas que existen: el pie no debe llevar a páginas vacías.
const FOOTER_COLUMNS = [
  {
    heading: 'Plataforma',
    links: [
      { to: PATHS.candidato.vacantes, label: 'Buscar vacantes' },
      { to: PATHS.registroEmpresa, label: 'Publicar una vacante' },
      { to: PATHS.candidato.eventos, label: 'Ferias y eventos' },
    ],
  },
  {
    heading: 'Ayuda',
    links: [
      { to: PATHS.registro, label: 'Crear una cuenta' },
      { to: PATHS.ingresar, label: 'Iniciar sesión' },
      { to: PATHS.guiaEstados, label: 'Guía de estados de interfaz' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { to: PATHS.privacidad, label: 'Política de privacidad (LOPDP)' },
      { to: PATHS.terminos, label: 'Términos y condiciones' },
    ],
  },
] as const

const CURRENT_YEAR = new Date().getFullYear()
const PRIVACIDAD = CONSENTIMIENTOS_VIGENTES.privacidad

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.footerGrid}`}>
        <div className={styles.footerAbout}>
          <span className={styles.footerLogo}>
            <Logo variant="white" height={40} />
          </span>
          <p>
            Plataforma Integral de Empleo y Centro de Negocios. Conecta a estudiantes y graduados
            ULEAM con empresas verificadas de Manabí y del país.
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
        <div>
          <h2 className={styles.footerHeading}>Contacto</h2>
          {/* Datos de contacto ficticios del prototipo. */}
          <address>
            <ul className={styles.footerContact}>
              <li>
                <MapPin size={16} aria-hidden="true" />
                {CONTACTO_CENTRO.direccion}
              </li>
              <li>
                <Mail size={16} aria-hidden="true" />
                {CONTACTO_CENTRO.correo}
              </li>
              <li>
                <Phone size={16} aria-hidden="true" />
                {CONTACTO_CENTRO.telefono} · {CONTACTO_CENTRO.horario}
              </li>
            </ul>
          </address>
        </div>
      </div>
      <div className={`container ${styles.footerBottom}`}>
        <p>
          © {CURRENT_YEAR} Universidad Laica Eloy Alfaro de Manabí · Prototipo académico IS-701 ·
          Datos 100 % ficticios
        </p>
        <p>
          Política de privacidad v{PRIVACIDAD.version} · Vigente desde el{' '}
          {formatIsoDate(PRIVACIDAD.vigenteDesde)}
        </p>
      </div>
    </footer>
  )
}
