import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import styles from './Badge.module.css'

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'brand'

interface BadgeProps {
  tone?: BadgeTone
  /** Punto de color; el texto siempre comunica el estado (no depender solo del color). */
  withDot?: boolean
  children: ReactNode
}

export function Badge({ tone = 'neutral', withDot = true, children }: BadgeProps) {
  return (
    <span className={cx(styles.badge, tone !== 'neutral' && styles[tone])}>
      {withDot && <span className={styles.dot} aria-hidden="true" />}
      {children}
    </span>
  )
}
