import { Check } from 'lucide-react'
import { cx } from '@/lib/cx'
import styles from './Stepper.module.css'

interface StepperProps {
  /** Nombres de los pasos, en orden. */
  steps: readonly string[]
  /** Índice del paso actual, empezando en 0. */
  current: number
}

/** Indicador de progreso para formularios por pasos (registro de candidato, empresa, vacante). */
export function Stepper({ steps, current }: StepperProps) {
  const safeCurrent = Math.min(Math.max(current, 0), steps.length - 1)
  return (
    <nav aria-label="Progreso del formulario">
      <ol className={styles.list}>
        {steps.map((label, index) => {
          const status =
            index < safeCurrent ? 'complete' : index === safeCurrent ? 'current' : 'pending'
          const statusText =
            status === 'complete'
              ? 'completado'
              : status === 'current'
                ? 'paso actual'
                : 'pendiente'
          return (
            <li
              key={label}
              className={cx(styles.step, styles[status])}
              aria-current={status === 'current' ? 'step' : undefined}
            >
              <span className={styles.marker} aria-hidden="true">
                {status === 'complete' ? <Check size={16} /> : index + 1}
              </span>
              <span className={styles.text}>
                <span className={styles.caption}>Paso {index + 1}</span>
                <span className={styles.label}>{label}</span>
              </span>
              <span className="visually-hidden">
                Paso {index + 1} de {steps.length}: {label}, {statusText}
              </span>
            </li>
          )
        })}
      </ol>
      <p className={styles.mobileSummary} aria-hidden="true">
        Paso {safeCurrent + 1} de {steps.length}: {steps[safeCurrent]}
      </p>
    </nav>
  )
}
