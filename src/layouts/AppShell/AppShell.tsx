import { Menu } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { useSession } from '@/auth/sessionContext'
import type { Role } from '@/auth/types'
import { cx } from '@/lib/cx'
import { MAIN_ID, useRouteTitle } from '../shared/routeMeta'
import { SkipLink } from '../shared/SkipLink'
import { useDisclosure } from '../shared/useDisclosure'
import { Sidebar } from './Sidebar'
import { TopbarSearch } from './TopbarSearch'
import { HelpButton } from '../shared/HelpButton'
import { SignOutButton } from '../shared/SignOutButton'
import styles from './AppShell.module.css'

const SIDEBAR_ID = 'menu-lateral'

/**
 * Plantilla de las pantallas con sesión iniciada (candidato, empresa, administrador).
 * Debe usarse dentro de <RequireRole>, que garantiza que hay usuario.
 */
export function AppShell({ role }: { role: Role }) {
  const { user } = useSession()
  const menu = useDisclosure()
  const title = useRouteTitle()
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)

  // Al cerrar el menú móvil con Esc o con el botón, el foco vuelve al botón que lo abrió.
  useEffect(() => {
    if (wasOpen.current && !menu.open && document.activeElement?.closest(`#${SIDEBAR_ID}`)) {
      menuButtonRef.current?.focus()
    }
    wasOpen.current = menu.open
  }, [menu.open])

  if (!user) return null // RequireRole ya redirige; esto solo satisface el tipado.

  return (
    <div className={styles.shell}>
      <SkipLink targetId={MAIN_ID} />
      <Sidebar id={SIDEBAR_ID} role={role} user={user} open={menu.open} onClose={menu.close} />
      {menu.open && (
        <button
          type="button"
          className={styles.backdrop}
          onClick={menu.close}
          aria-label="Cerrar menú"
          tabIndex={-1}
        />
      )}

      {/* Con el menú móvil abierto, el resto de la página queda inerte (no recibe foco ni clics). */}
      <div className={styles.content} inert={menu.open}>
        <header className={styles.topbar}>
          <button
            ref={menuButtonRef}
            type="button"
            className={cx(styles.iconButton, styles.menuButton)}
            onClick={menu.toggle}
            aria-expanded={menu.open}
            aria-controls={SIDEBAR_ID}
            aria-label="Abrir menú"
          >
            <Menu size={22} aria-hidden="true" />
          </button>
          {/* El título solo se ve en móvil; en escritorio cada página muestra su <h1>. */}
          <p className={styles.topbarTitle} aria-hidden="true">
            {title}
          </p>
          {role === 'candidato' && <TopbarSearch />}
          <div className={styles.topbarActions}>
            {/* El nombre y el rol se muestran una sola vez, al pie del menú lateral. */}
            <HelpButton />
            <SignOutButton />
          </div>
        </header>

        <main id={MAIN_ID} tabIndex={-1} className={styles.main}>
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
