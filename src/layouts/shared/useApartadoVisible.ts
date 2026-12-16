import { useEffect, useState } from 'react'

/** Franja de la pantalla que decide el apartado «actual»: justo debajo del header fijo. */
const FRANJA = '-15% 0px -70% 0px'
/** Cuadros que se espera a que la página pinte los apartados (≈ 2 s a 60 fps). */
const MAX_CUADROS_ESPERA = 120

/**
 * Devuelve el `id` del apartado que se está viendo (el último de `ids` que entró en la franja
 * superior de la pantalla), para resaltar su opción en el menú mientras se recorre la página.
 *
 * Devuelve `null` si está desactivado, si el navegador no tiene IntersectionObserver o mientras
 * ningún apartado ha entrado en la franja: quien lo usa decide qué marcar en ese caso.
 */
export function useApartadoVisible(ids: readonly string[], activo: boolean): string | null {
  const [visible, setVisible] = useState<string | null>(null)
  const clave = ids.join('|')

  // Al desactivarse (p. ej. al salir del inicio) se olvida el apartado visto.
  const [ultimoActivo, setUltimoActivo] = useState(activo)
  if (ultimoActivo !== activo) {
    setUltimoActivo(activo)
    if (!activo) setVisible(null)
  }

  useEffect(() => {
    if (!activo || typeof IntersectionObserver === 'undefined') return

    const lista = clave.split('|')
    const dentro = new Set<string>()
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) dentro.add(entrada.target.id)
          else dentro.delete(entrada.target.id)
        }
        // Si hay varios, gana el que va más abajo en la página; si ninguno, se conserva el último.
        const actual = lista.findLast((id) => dentro.has(id))
        if (actual) setVisible(actual)
      },
      { rootMargin: FRANJA },
    )

    // La página puede pintar los apartados un poco después que el menú: se esperan unos cuadros.
    let cuadro = 0
    let intentos = 0
    const pendientes = new Set(lista)
    const buscar = () => {
      for (const id of pendientes) {
        const elemento = document.getElementById(id)
        if (elemento) {
          observador.observe(elemento)
          pendientes.delete(id)
        }
      }
      if (pendientes.size > 0 && intentos++ < MAX_CUADROS_ESPERA) {
        cuadro = requestAnimationFrame(buscar)
      }
    }
    buscar()

    return () => {
      cancelAnimationFrame(cuadro)
      observador.disconnect()
    }
  }, [activo, clave])

  return visible
}
