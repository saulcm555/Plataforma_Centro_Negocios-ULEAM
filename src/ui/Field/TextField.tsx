import { Eye, EyeOff } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '@/lib/cx'
import styles from './Field.module.css'
import { describedBy } from './fieldIds'
import { FieldShell } from './FieldShell'

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  hint?: string
  error?: string
  id?: string
  showOptional?: boolean
  /** Ícono decorativo a la izquierda (p. ej. <Search />). */
  icon?: ReactNode
  /** Para contraseñas: agrega el botón "Mostrar / Ocultar". */
  revealable?: boolean
}

export function TextField({
  label,
  hint,
  error,
  id,
  showOptional,
  icon,
  revealable = false,
  type = 'text',
  required,
  className,
  ...rest
}: TextFieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const [revealed, setRevealed] = useState(false)
  const effectiveType = revealable && revealed ? 'text' : type

  return (
    <FieldShell
      id={inputId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      showOptional={showOptional}
    >
      <div className={styles.control}>
        {icon && (
          <span className={styles.leadingIcon} aria-hidden="true">
            {icon}
          </span>
        )}
        <input
          id={inputId}
          type={effectiveType}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(inputId, hint, error)}
          className={cx(
            styles.input,
            Boolean(icon) && styles.withIcon,
            revealable && styles.withAction,
            className,
          )}
          {...rest}
        />
        {revealable && (
          <button
            type="button"
            className={styles.trailingAction}
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={revealed}
            aria-controls={inputId}
          >
            {revealed ? (
              <EyeOff size={20} aria-hidden="true" />
            ) : (
              <Eye size={20} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </FieldShell>
  )
}
