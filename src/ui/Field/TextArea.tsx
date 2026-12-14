import { useId, type TextareaHTMLAttributes } from 'react'
import { cx } from '@/lib/cx'
import styles from './Field.module.css'
import { describedBy } from './fieldIds'
import { FieldShell } from './FieldShell'

export interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string
  hint?: string
  error?: string
  id?: string
  showOptional?: boolean
}

export function TextArea({
  label,
  hint,
  error,
  id,
  showOptional,
  required,
  className,
  ...rest
}: TextAreaProps) {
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
      <textarea
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error)}
        className={cx(styles.input, className)}
        {...rest}
      />
    </FieldShell>
  )
}
