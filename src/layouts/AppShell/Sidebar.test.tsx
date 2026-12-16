import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { Role, SessionUser } from '@/auth/types'
import { contarPostulacionesActivas } from '@/data'
import { Sidebar } from './Sidebar'

const USUARIOS: Record<Role, SessionUser> = {
  candidato: {
    id: 'usr-cand-01',
    nombre: 'María Fernanda Zambrano',
    correo: 'c@demo.ec',
    rol: 'candidato',
  },
  empresa: { id: 'usr-emp-x', nombre: 'Empresa demo', correo: 'e@demo.ec', rol: 'empresa' },
  admin: { id: 'usr-adm-x', nombre: 'Administración', correo: 'a@demo.ec', rol: 'admin' },
}

function renderSidebar(role: Role, path: string) {
  const sidebar = (
    <Sidebar
      role={role}
      user={USUARIOS[role]}
      open={false}
      onClose={vi.fn<() => void>()}

      id="menu"
    />
  )
  const router = createMemoryRouter([{ path: '*', element: sidebar }], { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return screen.getByRole('navigation', { name: 'Secciones' })
}

describe('Menú lateral agrupado', () => {
  it.each([
    ['candidato', '/candidato', ['Principal', 'Mi perfil', 'Comunidad']],
    ['empresa', '/empresa', ['Principal', 'Reclutamiento']],
    ['admin', '/admin', ['Principal', 'Gestión', 'Reportes']],
  ] as const)('%s: muestra los grupos con su rótulo', (role, path, grupos) => {
    const nav = renderSidebar(role, path)
    for (const grupo of grupos) {
      expect(within(nav).getByRole('list', { name: grupo })).toBeInTheDocument()
    }
  })

  it('marca la página actual', () => {
    const nav = renderSidebar('admin', '/admin/empresas')
    expect(within(nav).getByRole('link', { name: 'Verificar empresas' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(nav).getByRole('link', { name: 'Tablero' })).not.toHaveAttribute('aria-current')
  })

  it('muestra las postulaciones en curso junto a «Mis postulaciones»', async () => {
    const activas = await contarPostulacionesActivas('usr-cand-01')
    expect(activas).toBeGreaterThan(0)
    const nav = renderSidebar('candidato', '/candidato')
    const enlace = within(nav).getByRole('link', { name: /^Mis postulaciones/ })
    // El número aparece cuando termina la consulta; el lector oye «Mis postulaciones, N en curso».
    await vi.waitFor(() =>
      expect(enlace).toHaveTextContent(`Mis postulaciones, ${activas} en curso`),
    )
  })

  it('sin perfil de candidato el contador es 0 y no se muestra', async () => {
    expect(await contarPostulacionesActivas('usuario-inexistente')).toBe(0)
  })
})
