import { CircleHelp, LogOut, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, NavLink } from 'react-router'
import { AREA_LABELS, NAVIGATION } from '@/app/navigation'
import { ROLE_HOME } from '@/auth/roleHome'
import { ROLE_LABELS, type Role, type SessionUser } from '@/auth/types'
import { cx } from '@/lib/cx'
import { Avatar, Logo } from '@/ui'
import styles from './AppShell.module.css'

interface SidebarProps {
  role: Role
  user: SessionUser
  /** Solo aplica en móvil/tablet: en escritorio el menú siempre está visible. */
  open: boolean
  onClose: () => void
  onSignOut: () => void
  id: string
}

export function Sidebar({ role, user, open, onClose, onSignOut, id }: SidebarProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  // Al abrir el menú en móvil, el foco entra al panel.
  useEffect(() => {
    if (open) closeRef.current?.focus()
  }, [open])

  return (
    <aside
      id={id}
      className={cx(styles.sidebar, open && styles.sidebarOpen)}
      aria-label={`Menú de ${ROLE_LABELS[role].toLowerCase()}`}
    >
      <div className={styles.sidebarHeader}>
        <Link to={ROLE_HOME[role]}>
          <Logo height={38} />
        </Link>
        <button
          ref={closeRef}
          type="button"
          className={cx(styles.iconButton, styles.closeButton)}
          onClick={onClose}
          aria-label="Cerrar menú"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <p className={styles.roleTag}>{AREA_LABELS[role]}</p>

      <nav aria-label="Secciones">
        <ul className={styles.navList}>
          {NAVIGATION[role].map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink to={to} end={end} className={cx(styles.navLink)}>
                <Icon size={20} aria-hidden="true" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.sidebarFooter}>
        <div className={styles.helpCard}>
          <p className={styles.helpTitle}>
            <CircleHelp size={16} aria-hidden="true" />
            ¿Necesitas ayuda?
          </p>
          <p>Mesa de ayuda del Centro de Negocios, lunes a viernes.</p>
        </div>
        <div className={styles.userRow}>
          <Avatar name={user.nombre} decorative />
          <div className={styles.userText}>
            <span className={styles.userName}>{user.nombre}</span>
            <span className={styles.userMeta}>{user.correo}</span>
          </div>
        </div>
        <button type="button" className={cx(styles.navLink, styles.signOut)} onClick={onSignOut}>
          <LogOut size={20} aria-hidden="true" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
