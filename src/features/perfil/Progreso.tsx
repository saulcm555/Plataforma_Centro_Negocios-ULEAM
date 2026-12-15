import styles from './perfil.module.css'

/** Barra de progreso del perfil (C1 y C2). El porcentaje también aparece como texto al lado. */
export function Progreso({ porcentaje }: { porcentaje: number }) {
  return (
    <progress
      className={styles.progreso}
      max={100}
      value={porcentaje}
      aria-label="Perfil completo"
    />
  )
}
