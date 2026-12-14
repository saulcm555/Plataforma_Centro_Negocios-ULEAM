import type { ReactNode } from 'react'
import { EmptyState } from '../States/States'
import styles from './DataTable.module.css'

export interface Column<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  align?: 'start' | 'end'
}

interface DataTableProps<T> {
  /** Título accesible de la tabla (puede ocultarse visualmente). */
  caption: string
  hideCaption?: boolean
  columns: readonly Column<T>[]
  rows: readonly T[]
  getRowKey: (row: T) => string
  /** Qué mostrar si no hay filas. */
  emptyTitle?: string
  emptyDescription?: string
}

/** Tabla de datos semántica con estado vacío incluido. En móvil se desplaza dentro de su contenedor. */
export function DataTable<T>({
  caption,
  hideCaption = false,
  columns,
  rows,
  getRowKey,
  emptyTitle = 'No hay registros',
  emptyDescription,
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />
  }
  return (
    <div className={styles.wrapper} role="region" aria-label={caption} tabIndex={0}>
      <table className={styles.table}>
        <caption className={hideCaption ? 'visually-hidden' : styles.caption}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={column.align === 'end' ? styles.end : undefined}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getRowKey(row)}>
              {columns.map((column) => (
                <td key={column.key} className={column.align === 'end' ? styles.end : undefined}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
