import { useEffect, useRef } from 'react'
import { useLocation, useMatches } from 'react-router'

export const APP_NAME = 'Bolsa de Empleo ULEAM'

/** id del <main> en TODOS los layouts: destino del enlace de salto y del foco al navegar. */
export const MAIN_ID = 'contenido-principal'

/** Metadatos que cada ruta declara en `handle` (ver src/app/router.tsx). */
export interface RouteHandle {
  title: string
}

function isRouteHandle(value: unknown): value is RouteHandle {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>).title === 'string'
  )
}

/** Título de la ruta más específica que declare `handle.title`. */
export function useRouteTitle(): string | undefined {
  const matches = useMatches()
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const handle = matches[index]?.handle
    if (isRouteHandle(handle)) return handle.title
  }
  return undefined
}

/**
 * Accesibilidad al navegar en una SPA:
 * - actualiza el título del documento (WCAG 2.4.2);
 * - mueve el foco al contenido principal para que el lector de pantalla anuncie la nueva página.
 */
export function useRouteAccessibility(mainId: string = MAIN_ID) {
  const title = useRouteTitle()
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)

  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])

  useEffect(() => {
    // En la primera carga no se mueve el foco; solo al navegar entre pantallas.
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    document.getElementById(mainId)?.focus({ preventScroll: true })
  }, [pathname, mainId])
}
