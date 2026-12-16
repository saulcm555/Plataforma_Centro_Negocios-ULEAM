import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './PageHeader.module.css'

export interface Breadcrumb {
  label: string
  /** Sin `to` es la página actual (último elemento). */
  to?: string
}

interface PageHeaderProps {
  /** Título principal de la pantalla: es el ÚNICO <h1> de la página. */
  title: string
  description?: ReactNode
  overline?: string
  /** Migas de pan sobre el título (Figma: «Portal empresarial / Inicio»). */
  breadcrumbs?: readonly Breadcrumb[]
  /** Estado junto al título, p. ej. `<Badge tone="success">Aprobada</Badge>`. */
  badge?: ReactNode
  actions?: ReactNode
}

export function PageHeader({
  title,
  description,
  overline,
  breadcrumbs,
  badge,
  actions,
}: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.text}>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Ruta de navegación">
            <ol className={styles.breadcrumbs}>
              {breadcrumbs.map((crumb, index) => (
                <Fragment key={`${crumb.label}-${index}`}>
                  {index > 0 && (
                    <li aria-hidden="true" className={styles.separator}>
                      /
                    </li>
                  )}
                  <li>
                    {crumb.to ? (
                      <Link to={crumb.to}>{crumb.label}</Link>
                    ) : (
                      <span aria-current="page">{crumb.label}</span>
                    )}
                  </li>
                </Fragment>
              ))}
            </ol>
          </nav>
        )}
        {overline && <p className={styles.overline}>{overline}</p>}
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{title}</h1>
          {badge}
        </div>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  )
}
