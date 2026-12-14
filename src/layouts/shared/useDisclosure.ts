import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router'

/**
 * Estado abierto/cerrado para menús móviles: se cierra al cambiar de ruta y con la tecla Esc.
 */
export function useDisclosure() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  const close = useCallback(() => setOpen(false), [])
  const toggle = useCallback(() => setOpen((value) => !value), [])

  // Cerrar al navegar: ajuste de estado durante el render (patrón recomendado por React).
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  return { open, close, toggle }
}
