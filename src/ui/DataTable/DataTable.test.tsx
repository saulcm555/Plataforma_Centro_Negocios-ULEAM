import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DataTable } from './DataTable'

interface Fila {
  id: string
  nombre: string
}

const filas: Fila[] = [
  { id: 'a', nombre: 'Primera' },
  { id: 'b', nombre: 'Segunda' },
]

function tabla(onRowClick: (fila: Fila) => void, onBoton = vi.fn<() => void>()) {
  render(
    <DataTable
      caption="Prueba"
      rows={filas}
      getRowKey={(f) => f.id}
      onRowClick={onRowClick}
      columns={[
        { key: 'nombre', header: 'Nombre', render: (f) => f.nombre },
        {
          key: 'accion',
          header: 'Acción',
          render: (f) => (
            <button type="button" onClick={onBoton}>
              Acción {f.nombre}
            </button>
          ),
        },
      ]}
    />,
  )
}

describe('DataTable · onRowClick', () => {
  it('un clic en cualquier celda elige la fila', async () => {
    const elegir = vi.fn<(fila: Fila) => void>()
    tabla(elegir)
    await userEvent.click(screen.getByText('Segunda'))
    expect(elegir).toHaveBeenCalledWith(filas[1])
  })

  it('los controles de la fila conservan su propio clic', async () => {
    const elegir = vi.fn<(fila: Fila) => void>()
    const boton = vi.fn<() => void>()
    tabla(elegir, boton)
    await userEvent.click(screen.getByRole('button', { name: 'Acción Primera' }))
    expect(boton).toHaveBeenCalledOnce()
    expect(elegir).not.toHaveBeenCalled()
  })
})
