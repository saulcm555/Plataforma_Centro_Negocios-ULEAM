import { cx } from '@/lib/cx'
import { initialsOf } from '@/lib/format'
import styles from './Avatar.module.css'

interface AvatarProps {
  name: string
  size?: 32 | 40 | 64
  imageUrl?: string
  /** `true` cuando el nombre ya aparece al lado (evita que se lea dos veces). */
  decorative?: boolean
}

export function Avatar({ name, size = 40, imageUrl, decorative = false }: AvatarProps) {
  return (
    <span
      className={cx(styles.avatar, styles[`s${size}`])}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
    >
      {imageUrl ? <img src={imageUrl} alt="" /> : initialsOf(name)}
    </span>
  )
}
