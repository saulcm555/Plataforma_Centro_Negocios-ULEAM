import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import styles from './Field.module.css'
import { errorId, hintId } from './fieldIds'

export interface FieldShellProps {
  id: string
  label: string
  hint?: string | undefined
  /** Mensaje en español que explica cómo corregir (Anexo A.1). Si existe, el campo se marca inválido. */
  error?: string | undefined
  required?: boolean | undefined
  /** Muestra "(opcional)" en vez del asterisco cuando el formulario es mayormente obligatorio. */
  showOptional?: boolean | undefined
  children: ReactNode
}

/** Estructura común: etiqueta visible + control + ayuda + error junto al campo. */
export function FieldShell({
  id,
  label,
  hint,
  error,
  required,
  showOptional,
  children,
}: FieldShellProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            *
          </span>
        )}
        {!required && showOptional && <span className={styles.optional}>(opcional)</span>}
      </label>
      {children}
      {hint && (
        <p id={hintId(id)} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId(id)} className={styles.error}>
          <CircleAlert size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}
