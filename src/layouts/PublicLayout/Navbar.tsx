import { LayoutDashboard, Menu, X } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { PUBLIC_NAVIGATION } from '@/app/navigation'
import { PATHS } from '@/app/paths'
import { ROLE_HOME } from '@/auth/roleHome'
import { useSession } from '@/auth/sessionContext'
import { cx } from '@/lib/cx'
import { ButtonLink, Logo } from '@/ui'
import { useDisclosure } from '../shared/useDisclosure'
import styles from './PublicLayout.module.css'

function SessionActions({ stacked = false }: { stacked?: boolean }) {
  const { user } = useSession()
  if (user) {
    return (
      <ButtonLink to={ROLE_HOME[user.rol]} icon={<LayoutDashboard size={18} />} fullWidth={stacked}>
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

function NavLinks({ listClassName }: { listClassName: string | undefined }) {
  return (
    <ul className={listClassName}>
      {PUBLIC_NAVIGATION.map((item) => (
        <li key={item.to}>
          <NavLink to={item.to} end={item.end} className={cx(styles.navLink)}>
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

export function Navbar() {
  const menu = useDisclosure()

  return (
    <header className={styles.header}>
      <div className={`container ${styles.headerInner}`}>
        <Link to={PATHS.home} className={styles.brand}>
          <Logo height={40} />
        </Link>

        <nav className={styles.nav} aria-label="Principal">
          <NavLinks listClassName={styles.navList} />
        </nav>

        <div className={styles.actions}>
          <SessionActions />
        </div>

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
            <NavLinks listClassName={styles.mobileList} />
            <div className={styles.mobileActions}>
              <SessionActions stacked />
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
