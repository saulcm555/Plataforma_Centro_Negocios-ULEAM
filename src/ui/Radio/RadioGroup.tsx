import { CircleAlert } from 'lucide-react'
import { useId } from 'react'
import { cx } from '@/lib/cx'
import styles from '../Checkbox/Checkbox.module.css'

export interface RadioOption<T extends string> {
  value: T
  label: string
  disabled?: boolean
}

export interface RadioGroupProps<T extends string> {
  legend: string
  name: string
  options: readonly RadioOption<T>[]
  value: T | null
  onChange: (value: T) => void
  hint?: string
  error?: string
  required?: boolean
  orientation?: 'vertical' | 'horizontal'
}

/** Grupo de opciones excluyentes con <fieldset>/<legend> (navegable con flechas de forma nativa). */
export function RadioGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  hint,
  error,
  required,
  orientation = 'vertical',
}: RadioGroupProps<T>) {
  const groupId = useId()
  const describedBy = [error && `${groupId}-error`, hint && `${groupId}-hint`]
    .filter(Boolean)
    .join(' ')

  return (
    <fieldset
      className={styles.fieldset}
      aria-describedby={describedBy || undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className={styles.legend}>
        {legend}
        {required && <span aria-hidden="true"> *</span>}
      </legend>
      {hint && (
        <p id={`${groupId}-hint`} className={styles.hint} style={{ paddingInlineStart: 0 }}>
          {hint}
        </p>
      )}
      <div className={cx(styles.options, orientation === 'horizontal' && styles.horizontal)}>
        {options.map((option) => {
          const optionId = `${groupId}-${option.value}`
          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className={cx(styles.row, option.disabled && styles.disabled)}
            >
              <input
                id={optionId}
                type="radio"
                name={name}
                value={option.value}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
                disabled={option.disabled}
                required={required}
                className={styles.input}
              />
              <span className={styles.text}>{option.label}</span>
            </label>
          )
        })}
      </div>
      {error && (
        <p id={`${groupId}-error`} className={styles.error} style={{ paddingInlineStart: 0 }}>
          <CircleAlert size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </fieldset>
  )
}
