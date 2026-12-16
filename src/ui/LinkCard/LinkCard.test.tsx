import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { LinkCard, LinkCardLink } from './LinkCard'

function renderCard(onGuardar = vi.fn<() => void>()) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <ul>
            <LinkCard as="li">
              <h3>
                <LinkCardLink to="/vacante/1">Analista de datos</LinkCardLink>
              </h3>
              <p>Manta · Presencial</p>
              <button type="button" onClick={onGuardar}>
                Guardar
              </button>
            </LinkCard>
          </ul>
        ),
      },
      { path: '/vacante/1', element: <p>Detalle de la vacante</p> },
    ],
    { initialEntries: ['/'] },
  )
  render(<RouterProvider router={router} />)
  return onGuardar
}

describe('LinkCard', () => {
  it('tiene un solo enlace, con el título como nombre accesible', () => {
    renderCard()
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Analista de datos' })).toHaveAttribute(
      'href',
      '/vacante/1',
    )
    expect(screen.getByRole('listitem')).toContainElement(screen.getByRole('link'))
  })

  it('los botones internos funcionan por separado y no navegan', async () => {
    const onGuardar = renderCard()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(onGuardar).toHaveBeenCalledOnce()
    expect(screen.queryByText('Detalle de la vacante')).not.toBeInTheDocument()
  })

  it('el enlace lleva al destino', async () => {
    renderCard()
    await userEvent.click(screen.getByRole('link', { name: 'Analista de datos' }))
    expect(screen.getByText('Detalle de la vacante')).toBeInTheDocument()
  })
})
