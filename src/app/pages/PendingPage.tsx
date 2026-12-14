import type { ReactNode } from 'react'
import { Alert, Badge, Card, PageHeader } from '@/ui'
import type { ScreenInfo } from '../screens'
import styles from './pages.module.css'

interface PendingPageProps {
  screen: ScreenInfo
  /** `public` agrega márgenes de página porque el layout público no los tiene. */
  layout?: 'public' | 'app'
  /** Contenido extra (p. ej. el acceso de demostración en /ingresar). */
  children?: ReactNode
}

/**
 * Marcador temporal de una pantalla que todavía no se implementa.
 * Cada integrante reemplaza el componente de SU página por la implementación real.
 */
export function PendingPage({ screen, layout = 'app', children }: PendingPageProps) {
  const content = (
    <div className={styles.pending}>
      <PageHeader
        overline={`Pantalla ${screen.code} · ${screen.flow}`}
        title={screen.title}
        description="Esta pantalla está en construcción. La navegación, el diseño base y los permisos por rol ya funcionan."
      />
      <div className={styles.meta}>
        <Badge tone="info">Parte {screen.part}</Badge>
        <Badge tone="brand">Responsable: {screen.owner}</Badge>
      </div>
      <Alert tone="warning" title="Pendiente de implementar">
        Diseño de referencia: Figma, página «02 · Prototipo Desktop», pantalla {screen.code}.
      </Alert>
      {children}
      <Card title="Antes de dar por terminada esta pantalla" titleAs="h2" as="section" compact>
        <ul className={styles.checklist}>
          <li>
            Usa componentes de <code>@/ui</code> y tokens; nada de colores sueltos.
          </li>
          <li>Resuelve los estados de carga, vacío, error y éxito.</li>
          <li>Errores en español junto al campo, explicando cómo corregir.</li>
          <li>Funciona con teclado y sin desplazamiento horizontal a 360 px.</li>
          <li>Solo datos ficticios; agrega tu fila a la tabla de trazabilidad del README.</li>
        </ul>
      </Card>
    </div>
  )

  return layout === 'public' ? (
    <div className={`container ${styles.publicSection}`}>{content}</div>
  ) : (
    content
  )
}
