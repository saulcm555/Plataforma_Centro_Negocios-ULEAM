import { LogOut } from 'lucide-react'
import { cx } from '@/lib/cx'
import { useSignOut } from './useSignOut'
import styles from './accionesSesion.module.css'

/**
 * Botón de la barra superior para cerrar sesión. Solo muestra el ícono: el nombre accesible
 * lo lleva `aria-label` y el texto emergente (`title`) lo explica a quien usa el ratón.
 */
export function SignOutButton() {
  const signOut = useSignOut()
  return (
    <button
      type="button"
      className={cx(styles.accion, styles.salir)}
      onClick={signOut}
      aria-label="Cerrar sesión"
      title="Cerrar sesión"
    >
      <LogOut size={20} aria-hidden="true" />
    </button>
  )
}
