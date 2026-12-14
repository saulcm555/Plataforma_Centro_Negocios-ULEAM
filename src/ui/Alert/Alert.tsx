import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import styles from './Alert.module.css'

export type AlertTone = 'info' | 'success' | 'warning' | 'danger'

const ICONS: Record<AlertTone, LucideIcon> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
}

interface AlertProps {
  tone?: AlertTone
  title?: string
  children?: ReactNode
  /** Botones o enlaces de acción (p. ej. "Reintentar"). */
  actions?: ReactNode
  /**
   * `true` si el mensaje aparece como respuesta a una acción y debe anunciarse
   * (danger → role="alert"; demás → role="status"). Déjalo en `false` para avisos estáticos.
   */
  live?: boolean
}

export function Alert({ tone = 'info', title, children, actions, live = false }: AlertProps) {
  const Icon = ICONS[tone]
  const role = live ? (tone === 'danger' ? 'alert' : 'status') : undefined
  return (
    <div className={cx(styles.alert, styles[tone])} role={role}>
      <Icon className={styles.icon} size={20} aria-hidden="true" />
      <div className={styles.body}>
        {title && <p className={styles.title}>{title}</p>}
        {children && <div>{children}</div>}
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </div>
  )
}
