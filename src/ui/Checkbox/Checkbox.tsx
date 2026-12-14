import { CircleAlert } from 'lucide-react'
import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '@/lib/cx'
import styles from './Checkbox.module.css'

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> {
  /** Texto de la casilla. Puede incluir enlaces (p. ej. a la política de privacidad). */
  label: ReactNode
  hint?: string
  error?: string
  id?: string
}

/**
 * Casilla de verificación. Para consentimientos (Anexo A.1) NUNCA pases `defaultChecked`:
 * la persona debe marcarla de forma activa.
 */
export function Checkbox({ label, hint, error, id, disabled, ...rest }: CheckboxProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const describedBy = [error && `${inputId}-error`, hint && `${inputId}-hint`]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={styles.wrapper}>
      <label htmlFor={inputId} className={cx(styles.row, disabled && styles.disabled)}>
        <input
          id={inputId}
          type="checkbox"
          className={styles.input}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          {...rest}
        />
        <span className={styles.text}>{label}</span>
      </label>
      {hint && (
        <p id={`${inputId}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} className={styles.error}>
          <CircleAlert size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}
