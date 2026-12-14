import { LoaderCircle } from 'lucide-react'
import styles from './Spinner.module.css'

interface SpinnerProps {
  size?: number
  /** Si se indica, se anuncia a lectores de pantalla; si no, es decorativo. */
  label?: string
}

export function Spinner({ size = 20, label }: SpinnerProps) {
  return (
    <LoaderCircle
      className={styles.spinner}
      size={size}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    />
  )
}
