import { Outlet, ScrollRestoration } from 'react-router'
import { MAIN_ID } from '../shared/routeMeta'
import { SkipLink } from '../shared/SkipLink'

/**
 * Plantilla de acceso y registro (A2–A5): pantalla completa sin barra ni pie, como en Figma.
 * Cada página dibuja su panel institucional con `AuthSplit`; desde ahí se vuelve al inicio.
 */
export function AuthLayout() {
  return (
    <>
      <SkipLink targetId={MAIN_ID} />
      <main id={MAIN_ID} tabIndex={-1}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  )
}
