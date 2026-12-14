import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cx } from '@/lib/cx'
import { Spinner } from '../Spinner/Spinner'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger' | 'inverse'
export type ButtonSize = 'md' | 'sm'

interface ButtonStyleProps {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  /** Ícono decorativo antes del texto (se oculta a lectores de pantalla). */
  icon?: ReactNode
}

function buttonClassName({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
}: ButtonStyleProps & { className?: string | undefined }) {
  return cx(
    styles.button,
    variant !== 'primary' && styles[variant],
    size === 'sm' && styles.sm,
    fullWidth && styles.fullWidth,
    className,
  )
}

export interface ButtonProps extends ButtonStyleProps, ButtonHTMLAttributes<HTMLButtonElement> {
  /** Muestra un indicador y bloquea clics repetidos mientras se procesa la acción. */
  loading?: boolean
}

export function Button({
  variant,
  size,
  fullWidth,
  icon,
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        buttonClassName({ variant, size, fullWidth, className }),
        loading && styles.loading,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size={16} /> : icon && <span aria-hidden="true">{icon}</span>}
      {children}
    </button>
  )
}

export interface ButtonLinkProps extends ButtonStyleProps, LinkProps {}

/** Enlace con apariencia de botón: úsalo cuando la acción NAVEGA a otra pantalla. */
export function ButtonLink({
  variant,
  size,
  fullWidth,
  icon,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={buttonClassName({ variant, size, fullWidth, className })} {...rest}>
      {icon && <span aria-hidden="true">{icon}</span>}
      {children}
    </Link>
  )
}
