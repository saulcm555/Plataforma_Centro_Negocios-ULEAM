import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ToastProvider } from './ToastProvider'
import { useToast } from './toastContext'

function Trigger() {
  const { showToast } = useToast()
  return (
    <button type="button" onClick={() => showToast({ title: 'Perfil guardado', duration: 1000 })}>
      Guardar
    </button>
  )
}

describe('Toast', () => {
  it('anuncia el mensaje y lo oculta tras la duración', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(screen.getByRole('status')).toHaveTextContent('Perfil guardado')
    act(() => {
      vi.advanceTimersByTime(1100)
    })
    expect(screen.getByRole('status')).not.toHaveTextContent('Perfil guardado')
    vi.useRealTimers()
  })

  it('falla con un mensaje claro si falta el provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/)
  })
})
