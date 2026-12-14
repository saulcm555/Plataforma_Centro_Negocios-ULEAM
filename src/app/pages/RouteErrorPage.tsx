import { RotateCcw } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Button, ButtonLink, ErrorState } from '@/ui'
import { PATHS } from '../paths'
import NotFoundPage from './NotFoundPage'
import styles from './pages.module.css'

/** Pantalla de error inesperado: nunca deja al usuario en una página en blanco. */
export default function RouteErrorPage() {
  const error = useRouteError()

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />
  }

  if (import.meta.env.DEV) {
    console.error(error)
  }

  return (
    <div className={styles.centered}>
      <ErrorState
        titleAs="h1"
        title="Algo salió mal"
        description="Ocurrió un error inesperado al mostrar esta pantalla. Tus datos no se perdieron. Intenta recargar; si persiste, vuelve al inicio."
        actions={
          <>
            <Button icon={<RotateCcw size={18} />} onClick={() => window.location.reload()}>
              Recargar página
            </Button>
            <ButtonLink to={PATHS.home} variant="secondary">
              Ir al inicio
            </ButtonLink>
          </>
        }
      />
    </div>
  )
}
