import { useEffect } from 'react'
import { useLocation } from 'react-router'

/** Cuadros de animación que se espera a que aparezca el destino (≈ 1 s a 60 fps). */
const MAX_CUADROS_ESPERA = 60

/**
 * Lleva al elemento cuyo `id` coincide con el fragmento de la URL («/#oportunidades») y le
 * pasa el foco, para que el teclado y el lector de pantalla continúen desde ese apartado.
 *
 * Se vuelve a ejecutar en cada navegación (`location.key`), así funciona también al pulsar
 * dos veces el mismo enlace. Si el destino aún no está en el DOM, lo espera unos cuadros.
 */
export function useScrollToHash() {
  const { hash, key } = useLocation()

  useEffect(() => {
    const id = decodeURIComponent(hash.slice(1))
    if (!id) return

    let cuadro = 0
    let intentos = 0
    const buscar = () => {
      const destino = document.getElementById(id)
      if (destino) {
        irA(destino)
      } else if (intentos++ < MAX_CUADROS_ESPERA) {
        cuadro = requestAnimationFrame(buscar)
      }
    }
    buscar()
    return () => cancelAnimationFrame(cuadro)
    // `key` no se lee dentro: cambia en cada navegación y así el efecto se repite aunque se
    // pulse dos veces el mismo enlace (mismo `hash`).
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [hash, key])
}

function irA(destino: HTMLElement) {
  const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  destino.scrollIntoView?.({ behavior: reducirMovimiento ? 'auto' : 'smooth', block: 'start' })
  // Un apartado no es interactivo: tabindex -1 permite enfocarlo sin añadirlo al orden de Tab.
  if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1')
  destino.focus({ preventScroll: true })
}
