import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from './Modal'

describe('Modal', () => {
  it('no muestra contenido cuando está cerrado', () => {
    render(
      <Modal open={false} onClose={() => undefined} title="Confirmar postulación">
        Contenido
      </Modal>,
    )
    expect(screen.queryByText('Contenido')).not.toBeInTheDocument()
  })

  it('se nombra con su título y cierra con el botón', async () => {
    const onClose = vi.fn<() => void>()
    render(
      <Modal open onClose={onClose} title="Confirmar postulación">
        Contenido
      </Modal>,
    )
    expect(screen.getByRole('dialog', { name: 'Confirmar postulación' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})
