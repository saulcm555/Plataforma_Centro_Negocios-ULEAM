import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { RequireRole } from './RequireRole'
import { useSession } from './sessionContext'
import { SESSION_STORAGE_KEY, SessionProvider } from './SessionProvider'
import type { SessionUser } from './types'

function AdminPanel() {
  const { signOut } = useSession()
  return (
    <>
      <p>Tablero admin</p>
      <button type="button" onClick={signOut}>
        Cerrar sesión
      </button>
    </>
  )
}

function renderAt(path: string, user?: SessionUser) {
  if (user) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user))
  const router = createMemoryRouter(
    [
      { path: '/', element: <p>Inicio público</p> },
      { path: '/ingresar', element: <p>Pantalla de ingreso</p> },
      { path: '/candidato', element: <p>Inicio candidato</p> },
      {
        path: '/admin',
        element: (
          <RequireRole role="admin">
            <AdminPanel />
          </RequireRole>
        ),
      },
    ],
    { initialEntries: [path] },
  )
  render(
    <SessionProvider>
      <RouterProvider router={router} />
    </SessionProvider>,
  )
}

const candidata: SessionUser = {
  id: 'u1',
  nombre: 'Ana Ficticia',
  correo: 'ana@uleam.edu.ec',
  rol: 'candidato',
}
const admin: SessionUser = {
  id: 'u3',
  nombre: 'Admin Ficticio',
  correo: 'admin@uleam.edu.ec',
  rol: 'admin',
}

describe('RequireRole', () => {
  it('sin sesión redirige a /ingresar', () => {
    renderAt('/admin')
    expect(screen.getByText('Pantalla de ingreso')).toBeInTheDocument()
  })

  it('con otro rol redirige al inicio de su rol', () => {
    renderAt('/admin', candidata)
    expect(screen.getByText('Inicio candidato')).toBeInTheDocument()
  })

  it('con el rol correcto muestra la pantalla', () => {
    renderAt('/admin', admin)
    expect(screen.getByText('Tablero admin')).toBeInTheDocument()
  })

  it('ignora una sesión guardada con formato inválido', () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ rol: 'superusuario' }))
    renderAt('/admin')
    expect(screen.getByText('Pantalla de ingreso')).toBeInTheDocument()
  })

  it('al cerrar sesión voluntariamente envía al inicio público, no a /ingresar', async () => {
    renderAt('/admin', admin)
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(screen.getByText('Inicio público')).toBeInTheDocument()
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('después de cerrar sesión, una nueva visita sin sesión vuelve a pedir ingreso', async () => {
    const router = createMemoryRouter(
      [
        { path: '/', element: <Link to="/admin">Ir al panel</Link> },
        { path: '/ingresar', element: <p>Pantalla de ingreso</p> },
        {
          path: '/admin',
          element: (
            <RequireRole role="admin">
              <AdminPanel />
            </RequireRole>
          ),
        },
      ],
      { initialEntries: ['/admin'] },
    )
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(admin))
    render(
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    await userEvent.click(screen.getByRole('link', { name: 'Ir al panel' }))
    expect(screen.getByText('Pantalla de ingreso')).toBeInTheDocument()
  })
})
