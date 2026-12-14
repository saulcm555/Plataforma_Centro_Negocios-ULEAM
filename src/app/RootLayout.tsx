import { Outlet, useNavigation } from 'react-router'
import { useRouteAccessibility } from '@/layouts/shared/routeMeta'
import { Spinner } from '@/ui'
import styles from './RootLayout.module.css'

/**
 * Raíz de todas las rutas. Vive durante toda la sesión, así que aquí se gestiona el título del
 * documento y el foco al navegar (también entre layouts, p. ej. de /ingresar al panel), y la barra
 * de progreso mientras se descarga la siguiente pantalla.
 */
export function RootLayout() {
  const navigation = useNavigation()
  useRouteAccessibility()
  return (
    <>
      {navigation.state === 'loading' && (
        <div className={styles.progress} role="progressbar" aria-label="Cargando pantalla" />
      )}
      <Outlet />
    </>
  )
}

/** Se muestra solo en la primera carga, mientras llega el código de la pantalla inicial. */
export function InitialFallback() {
  return (
    <div className={styles.fallback}>
      <Spinner size={32} label="Cargando la plataforma" />
    </div>
  )
}
