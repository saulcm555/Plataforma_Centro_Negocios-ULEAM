import { ChevronRight, LayoutDashboard, Menu, X } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import {
  enlaceInicio,
  PUBLIC_NAVIGATION,
  SECCIONES_INICIO,
  type PublicNavItem,
  type SeccionInicio,
} from '@/app/navigation'
import { PATHS } from '@/app/paths'
import { ROLE_HOME } from '@/auth/roleHome'
import { useSession } from '@/auth/sessionContext'
import { cx } from '@/lib/cx'
import { ButtonLink, Logo } from '@/ui'
import { HelpButton } from '../shared/HelpButton'
import { SignOutButton } from '../shared/SignOutButton'
import { useApartadoVisible } from '../shared/useApartadoVisible'
import { useDisclosure } from '../shared/useDisclosure'
import { useScrolledPast } from '../shared/useScrolledPast'
import styles from './PublicLayout.module.css'

const IDS_APARTADOS = PUBLIC_NAVIGATION.map((item) => item.seccion)

function SessionActions({ stacked = false }: { stacked?: boolean }) {
  const { user } = useSession()
  if (user) {
    return (
      <ButtonLink
        to={ROLE_HOME[user.rol]}
        icon={<LayoutDashboard size={18} />}
        fullWidth={stacked}
        className={styles.panelButton}
      >
        Ir a mi panel
      </ButtonLink>
    )
  }
  return (
    <>
      <ButtonLink to={PATHS.ingresar} variant="tertiary" fullWidth={stacked}>
        Iniciar sesión
      </ButtonLink>
      <ButtonLink to={PATHS.registro} fullWidth={stacked}>
        Crear cuenta
      </ButtonLink>
    </>
  )
}

/**
 * Apartado del inicio que corresponde marcar en el menú, o `null` fuera del inicio.
 * Prioridad: el apartado que se está viendo; si aún no se sabe (o el navegador no puede
 * observarlo), el del enlace pulsado («/#oportunidades»); por defecto, «Inicio».
 */
function useApartadoActual(): SeccionInicio | null {
  const { pathname, hash } = useLocation()
  const enInicio = pathname === PATHS.home
  const visible = useApartadoVisible(IDS_APARTADOS, enInicio)
  if (!enInicio) return null
  const delEnlace = IDS_APARTADOS.find((id) => `#${id}` === hash)
  return (visible as SeccionInicio | null) ?? delEnlace ?? SECCIONES_INICIO.inicio
}

function ariaCurrent(item: PublicNavItem, actual: SeccionInicio | null) {
  if (item.seccion !== actual) return undefined
  // «Inicio» es la página; los demás son apartados dentro de ella.
  return item.seccion === SECCIONES_INICIO.inicio ? 'page' : 'location'
}

/** Navegación segmentada de escritorio: la opción actual es una píldora blanca. */
function NavSegmentada({ actual }: { actual: SeccionInicio | null }) {
  return (
    <ul className={styles.navList}>
      {PUBLIC_NAVIGATION.map((item) => {
        const Icon = item.icon
        return (
          <li key={item.seccion}>
            <Link
              to={enlaceInicio(item.seccion)}
              className={styles.navLink}
              aria-current={ariaCurrent(item, actual)}
            >
              <Icon size={16} aria-hidden="true" />
              {item.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Lista del menú móvil: ícono en baldosa, como el menú lateral del panel. */
function NavMovil({
  actual,
  onNavigate,
}: {
  actual: SeccionInicio | null
  onNavigate: () => void
}) {
  return (
    <ul className={styles.mobileList}>
      {PUBLIC_NAVIGATION.map((item) => {
        const Icon = item.icon
        return (
          <li key={item.seccion}>
            <Link
              to={enlaceInicio(item.seccion)}
              className={styles.mobileLink}
              aria-current={ariaCurrent(item, actual)}
              onClick={onNavigate}
            >
              <span className={styles.mobileIcon} aria-hidden="true">
                <Icon size={18} />
              </span>
              <span className={styles.mobileText}>{item.label}</span>
              <ChevronRight size={18} aria-hidden="true" />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** «?» siempre; cerrar sesión solo con sesión, para no tener que entrar al panel a salir. */
function AccionesCuenta() {
  const { user } = useSession()
  return (
    <div className={styles.accountActions}>
      <HelpButton />
      {user && <SignOutButton />}
    </div>
  )
}

export function Navbar() {
  const menu = useDisclosure()
  const compacto = useScrolledPast()
  const actual = useApartadoActual()

  return (
    <header className={cx(styles.header, compacto && styles.headerCompact)}>
      <div className={`container ${styles.headerInner}`}>
        <Link to={PATHS.home} className={styles.brand}>
          <Logo height={52} />
          <span className={styles.brandService}>
            <span className={styles.brandName}>Bolsa de Empleo</span>
            <span className={styles.brandUnit}>Centro de Negocios</span>
          </span>
        </Link>

        <nav className={styles.nav} aria-label="Principal">
          <NavSegmentada actual={actual} />
        </nav>

        <div className={styles.actions}>
          <SessionActions />
        </div>

        <AccionesCuenta />

        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={menu.open}
          aria-controls="menu-movil"
          aria-label={menu.open ? 'Cerrar menú' : 'Abrir menú'}
          onClick={menu.toggle}
        >
          {menu.open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>

      {menu.open && (
        <div id="menu-movil" className={styles.mobilePanel}>
          <nav className="container" aria-label="Principal (móvil)">
            <p className={styles.mobileHeading}>Ir a un apartado</p>
            <NavMovil actual={actual} onNavigate={menu.close} />
            <div className={styles.mobileActions}>
              <SessionActions stacked />
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
