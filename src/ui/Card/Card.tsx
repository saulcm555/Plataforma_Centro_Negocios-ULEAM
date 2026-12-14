import type { ElementType, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import styles from './Card.module.css'

interface CardProps {
  children: ReactNode
  title?: string
  subtitle?: string
  /** Acciones en la esquina superior (botón "Ver todo", menú, etc.). */
  actions?: ReactNode
  /** Nivel del título para respetar la jerarquía de la página. */
  titleAs?: 'h2' | 'h3' | 'h4'
  /** Elemento contenedor: "section" si la tarjeta es una región con título. */
  as?: ElementType
  compact?: boolean
  className?: string
}

export function Card({
  children,
  title,
  subtitle,
  actions,
  titleAs: Title = 'h2',
  as: Element = 'div',
  compact = false,
  className,
}: CardProps) {
  return (
    <Element className={cx(styles.card, compact && styles.compact, className)}>
      {(title || actions) && (
        <div className={styles.header}>
          <div>
            {title && <Title className={styles.title}>{title}</Title>}
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </Element>
  )
}
