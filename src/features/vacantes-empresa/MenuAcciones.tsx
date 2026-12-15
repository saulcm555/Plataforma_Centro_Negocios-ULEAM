import { MoreHorizontal } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import styles from './vacantesEmpresa.module.css'

export interface OpcionMenu {
  label: string
  onSelect: () => void
  /** Encabezado del grupo (p. ej. "Mover a…") que se muestra antes de esta opción. */
  grupo?: string
}

interface MenuAccionesProps {
  /** Nombre accesible del botón, p. ej. "Acciones de María Fernanda". */
  label: string
  opciones: readonly OpcionMenu[]
}

/**
 * Menú "⋯" de las tarjetas del ATS (patrón WAI-ARIA menu button): flechas para moverse,
 * Esc para cerrar y devolver el foco al botón, y se cierra al hacer clic fuera.
 */
export function MenuAcciones({ label, opciones }: MenuAccionesProps) {
  const [abierto, setAbierto] = useState(false)
  const menuId = useId()
  const raiz = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const items = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    if (!abierto) return
    items.current[0]?.focus()
    function fuera(event: PointerEvent) {
      if (!raiz.current?.contains(event.target as Node)) setAbierto(false)
    }
    document.addEventListener('pointerdown', fuera)
    return () => document.removeEventListener('pointerdown', fuera)
  }, [abierto])

  function cerrar(devolverFoco: boolean) {
    setAbierto(false)
    if (devolverFoco) boton.current?.focus()
  }

  function teclas(event: KeyboardEvent<HTMLUListElement>) {
    const lista = items.current.filter((item): item is HTMLButtonElement => item !== null)
    const actual = lista.indexOf(document.activeElement as HTMLButtonElement)
    const mover: Record<string, number> = {
      ArrowDown: actual + 1,
      ArrowUp: actual - 1,
      Home: 0,
      End: lista.length - 1,
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      cerrar(true)
    } else if (event.key === 'Tab') {
      cerrar(false)
    } else if (event.key in mover) {
      event.preventDefault()
      const destino = ((mover[event.key] ?? 0) + lista.length) % lista.length
      lista[destino]?.focus()
    }
  }

  return (
    <div ref={raiz} className={styles.menu}>
      <button
        ref={boton}
        type="button"
        className={styles.botonMenu}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={abierto ? menuId : undefined}
        onClick={() => setAbierto(!abierto)}
      >
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      {abierto && (
        <ul
          id={menuId}
          role="menu"
          aria-label={label}
          className={styles.menuLista}
          onKeyDown={teclas}
        >
          {opciones.map((opcion, index) => (
            <li key={opcion.label} role="none">
              {opcion.grupo && (
                <span className={styles.menuGrupo} aria-hidden="true">
                  {opcion.grupo}
                </span>
              )}
              <button
                ref={(nodo) => {
                  items.current[index] = nodo
                }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                className={styles.menuItem}
                aria-label={opcion.grupo ? `${opcion.grupo} ${opcion.label}` : undefined}
                onClick={() => {
                  cerrar(true)
                  opcion.onSelect()
                }}
              >
                {opcion.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
