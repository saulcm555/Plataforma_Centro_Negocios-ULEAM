import { CircleHelp, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, NavLink } from 'react-router'
import { AREA_LABELS, NAVIGATION, type NavItem } from '@/app/navigation'
import { PATHS } from '@/app/paths'
import { ROLE_LABELS, type Role, type SessionUser } from '@/auth/types'
import { useDatos } from '@/data'
import { cx } from '@/lib/cx'
import { Avatar, Logo } from '@/ui'
import styles from './AppShell.module.css'

interface SidebarProps {
  role: Role
  user: SessionUser
  /** Solo aplica en móvil/tablet: en escritorio el menú siempre está visible. */
  open: boolean
  onClose: () => void
  id: string
}

export function Sidebar({ role, user, open, onClose, id }: SidebarProps) {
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
        {/* El logo institucional lleva al inicio general (público), no al inicio del panel. */}
        <Link to={PATHS.home} className={styles.sidebarBrand} aria-label="Ir al inicio de la ULEAM">
          <Logo height={52} />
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

      <nav aria-label="Secciones" className={styles.nav}>
        {NAVIGATION[role].map((grupo) => {
          const rotuloId = `${id}-grupo-${grupo.label.toLowerCase().replaceAll(' ', '-')}`
          return (
            <div key={grupo.label} className={styles.navGroup}>
              <p id={rotuloId} className={styles.navGroupLabel}>
                {grupo.label}
              </p>
              <ul className={styles.navList} aria-labelledby={rotuloId}>
                {grupo.items.map((item) => (
                  <li key={item.to}>
                    <NavLink to={item.to} end={item.end} className={styles.navLink}>
                      <NavItemContent item={item} usuarioId={user.id} />
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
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
            <span className={styles.userMeta}>{ROLE_LABELS[role]}</span>
          </div>
        </div>
      </div>
    </aside>
  )
}

/** Ícono en baldosa, texto y, si la opción lo define, su contador. */
function NavItemContent({ item, usuarioId }: { item: NavItem; usuarioId: string }) {
  const Icon = item.icon
  return (
    <>
      <span className={styles.navIcon} aria-hidden="true">
        <Icon size={18} />
      </span>
      <span className={styles.navText}>{item.label}</span>
      {item.contador && <NavContador contador={item.contador} usuarioId={usuarioId} />}
    </>
  )
}

function NavContador({
  contador,
  usuarioId,
}: {
  contador: NonNullable<NavItem['contador']>
  usuarioId: string
}) {
  const { datos } = useDatos(() => contador.obtener(usuarioId), [contador, usuarioId], {
    escuchar: contador.escuchar,
  })
  // Sin datos todavía, con error o en cero no se muestra nada: el menú no depende del número.
  if (!datos) return null
  return (
    <span className={styles.navBadge}>
      <span className="visually-hidden">, </span>
      {datos}
      <span className="visually-hidden"> {contador.descripcion}</span>
    </span>
  )
}
