import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './vacantesEmpresa.module.css'

export interface Miga {
  label: string
  to?: string
}

interface EncabezadoProps {
  migas: readonly Miga[]
  /** Único <h1> de la pantalla. */
  title: string
  /** Estado junto al título (p. ej. "Empresa Aprobada" o "Publicada"). */
  badge?: ReactNode
  description?: ReactNode
  actions?: ReactNode
}

/** Encabezado de B3, Mis vacantes y B4 según Figma: migas, título con estado y acciones. */
export function Encabezado({ migas, title, badge, description, actions }: EncabezadoProps) {
  return (
    <header className={styles.encabezado}>
      <div className={styles.encabezadoTexto}>
        <nav aria-label="Ruta de navegación">
          <ol className={styles.migas}>
            {migas.map((miga, index) => (
              <Fragment key={miga.label}>
                {index > 0 && (
                  <li aria-hidden="true" className={styles.separador}>
                    /
                  </li>
                )}
                <li>
                  {miga.to ? (
                    <Link to={miga.to}>{miga.label}</Link>
                  ) : (
                    <span aria-current="page">{miga.label}</span>
                  )}
                </li>
              </Fragment>
            ))}
          </ol>
        </nav>
        <div className={styles.tituloFila}>
          <h1 className={styles.titulo}>{title}</h1>
          {badge}
        </div>
        {description && <p className={styles.descripcion}>{description}</p>}
      </div>
      {actions && <div className={styles.accionesEncabezado}>{actions}</div>}
    </header>
  )
}
