import type { MouseEvent, ReactNode } from 'react'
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
  /**
   * Hace clicable toda la fila con el ratón. Es solo un atajo: la fila debe tener además un
   * botón o enlace que haga lo mismo, para teclado y lectores de pantalla.
   */
  onRowClick?: (row: T) => void
}

/** Controles propios de la fila: sus clics no se interpretan como clic en la fila. */
const INTERACTIVOS = 'a, button, input, select, textarea, label, summary, [role="button"]'

function esClicDeFila(event: MouseEvent<HTMLTableRowElement>): boolean {
  if ((event.target as Element).closest(INTERACTIVOS)) return false
  // Quien arrastra para seleccionar texto (p. ej. copiar un RUC) no quiere cambiar de fila.
  return !window.getSelection()?.toString()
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
  onRowClick,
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
            // El teclado usa el control de la fila (ver `onRowClick`); el clic es solo para ratón.
            // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
            <tr
              key={getRowKey(row)}
              className={onRowClick ? styles.clicable : undefined}
              onClick={
                onRowClick &&
                ((event) => {
                  if (esClicDeFila(event)) onRowClick(row)
                })
              }
            >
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
