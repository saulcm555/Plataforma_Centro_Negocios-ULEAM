import { useId, type SelectHTMLAttributes } from 'react'
import { cx } from '@/lib/cx'
import styles from './Field.module.css'
import { describedBy } from './fieldIds'
import { FieldShell } from './FieldShell'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string
  options: readonly SelectOption[]
  /** Texto de la primera opción vacía, p. ej. "Selecciona una carrera". */
  placeholder?: string
  hint?: string
  error?: string
  id?: string
  showOptional?: boolean
}

export function Select({
  label,
  options,
  placeholder,
  hint,
  error,
  id,
  showOptional,
  required,
  className,
  ...rest
}: SelectProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  return (
    <FieldShell
      id={fieldId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      showOptional={showOptional}
    >
      <select
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error)}
        className={cx(styles.input, className)}
        {...rest}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}
