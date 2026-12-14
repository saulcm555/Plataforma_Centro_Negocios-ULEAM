import { CircleAlert, CircleCheck, Inbox, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { Skeleton } from '../Skeleton/Skeleton'
import styles from './States.module.css'

interface StateProps {
  title: string
  description?: string | undefined
  /** Acciones para salir del estado: "Limpiar filtros", "Reintentar", "Ir al inicio"… */
  actions?: ReactNode
  icon?: LucideIcon
  /** Nivel del título según la jerarquía de la página. */
  titleAs?: 'h1' | 'h2' | 'h3'
}

function StateBase({
  title,
  description,
  actions,
  icon: Icon,
  titleAs: Title = 'h2',
  variant,
  role,
}: StateProps & { icon: LucideIcon; variant?: 'error' | 'success'; role?: 'alert' | 'status' }) {
  return (
    <div className={cx(styles.state, variant && styles[variant])} role={role}>
      <span className={styles.iconWrap} aria-hidden="true">
        <Icon size={28} />
      </span>
      <Title className={styles.title}>{title}</Title>
      {description && <p className={styles.description}>{description}</p>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  )
}

/** Estado vacío: explica por qué no hay datos y qué hacer a continuación. */
export function EmptyState({ icon = Inbox, ...props }: StateProps) {
  return <StateBase icon={icon} {...props} />
}

/** Estado de error recuperable: siempre ofrece una acción (p. ej. "Reintentar"). */
export function ErrorState({ icon = CircleAlert, ...props }: StateProps) {
  return <StateBase icon={icon} variant="error" role="alert" {...props} />
}

/** Confirmación de una acción completada (postulación enviada, empresa registrada…). */
export function SuccessState({ icon = CircleCheck, ...props }: StateProps) {
  return <StateBase icon={icon} variant="success" role="status" {...props} />
}

interface LoadingStateProps {
  /** Texto que se anuncia a lectores de pantalla. */
  label?: string
  /** Cantidad de filas esqueleto. */
  rows?: number
}

/** Estado de carga con esqueletos; anuncia "Cargando…" de forma accesible. */
export function LoadingState({ label = 'Cargando información…', rows = 3 }: LoadingStateProps) {
  return (
    <div className={styles.loading} role="status" aria-live="polite">
      <span className="visually-hidden">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={styles.loadingRow}>
          <Skeleton width="45%" height={18} />
          <Skeleton width="80%" />
          <Skeleton width="30%" height={14} />
        </div>
      ))}
    </div>
  )
}
