import type { ElementType, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cx } from '@/lib/cx'
import { Card } from '../Card/Card'
import styles from './LinkCard.module.css'

interface LinkCardProps {
  children: ReactNode
  /** Elemento contenedor: «article» para una tarjeta suelta, «li» dentro de una lista. */
  as?: ElementType
  compact?: boolean
  className?: string
}

/**
 * Tarjeta que se abre con un clic en cualquier punto y se realza al pasar el cursor o al
 * llegar con el teclado. Debe contener exactamente un <LinkCardLink> (su destino principal).
 *
 * Por accesibilidad no se envuelve la tarjeta en un <a>: el enlace real es el título y se
 * «estira» sobre la tarjeta. Así hay un solo punto de tabulación, el lector anuncia un nombre
 * corto y los botones internos (p. ej. «Guardar») siguen siendo controles independientes.
 */
export function LinkCard({ children, as = 'article', compact = true, className }: LinkCardProps) {
  return (
    <Card as={as} compact={compact} className={cx(styles.card, className)}>
      {children}
    </Card>
  )
}

/** Enlace principal de un <LinkCard>: va en su título y cubre toda la tarjeta. */
export function LinkCardLink({ className, ...props }: LinkProps) {
  return <Link {...props} className={cx(styles.link, className)} />
}
