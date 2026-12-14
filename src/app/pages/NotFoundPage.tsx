import { House } from 'lucide-react'
import { PATHS } from '../paths'
import { ButtonLink, EmptyState } from '@/ui'
import styles from './pages.module.css'

export default function NotFoundPage() {
  return (
    <div className={styles.centered}>
      <EmptyState
        titleAs="h1"
        title="No encontramos esta página"
        description="Puede que el enlace esté incompleto o que la página se haya movido. Revisa la dirección o vuelve al inicio."
        actions={
          <ButtonLink to={PATHS.home} icon={<House size={18} />}>
            Ir al inicio
          </ButtonLink>
        }
      />
    </div>
  )
}
