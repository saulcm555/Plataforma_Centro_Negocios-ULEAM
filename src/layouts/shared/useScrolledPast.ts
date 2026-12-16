import { useEffect, useState } from 'react'

/**
 * `true` cuando la página se ha desplazado más de `entrar` px; vuelve a `false` por debajo de
 * `salir` px. Los dos umbrales (histéresis) evitan que un header que cambia de alto parpadee
 * justo en el límite.
 */
export function useScrolledPast(entrar = 80, salir = 16): boolean {
  const [pasado, setPasado] = useState(false)

  useEffect(() => {
    const revisar = () => {
      const y = window.scrollY
      setPasado((actual) => (actual ? y > salir : y > entrar))
    }
    revisar()
    window.addEventListener('scroll', revisar, { passive: true })
    return () => window.removeEventListener('scroll', revisar)
  }, [entrar, salir])

  return pasado
}
