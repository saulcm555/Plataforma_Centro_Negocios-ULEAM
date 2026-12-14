import { Check, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import styles from './Chip.module.css'

interface ToggleChipProps {
  children: ReactNode
  selected: boolean
  onToggle: () => void
}

/** Chip seleccionable para filtros (anuncia su estado con aria-pressed). */
export function ToggleChip({ children, selected, onToggle }: ToggleChipProps) {
  return (
    <button
      type="button"
      className={cx(styles.chip, selected && styles.selected)}
      aria-pressed={selected}
      onClick={onToggle}
    >
      {selected && <Check size={16} aria-hidden="true" />}
      {children}
    </button>
  )
}

interface TagChipProps {
  children: string
  /** Si se indica, muestra el botón para quitar (p. ej. una competencia o un filtro activo). */
  onRemove?: () => void
}

/** Etiqueta informativa, opcionalmente removible. */
export function TagChip({ children, onRemove }: TagChipProps) {
  return (
    <span className={styles.chip}>
      {children}
      {onRemove && (
        <button
          type="button"
          className={styles.remove}
          onClick={onRemove}
          aria-label={`Quitar ${children}`}
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </span>
  )
}
