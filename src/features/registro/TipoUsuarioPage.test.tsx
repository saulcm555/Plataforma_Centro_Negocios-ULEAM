import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { expect, it } from 'vitest'
import { PATHS } from '@/app/paths'
import TipoUsuarioPage from './TipoUsuarioPage'

function Destino() {
  const { pathname, search } = useLocation()
  return (
    <output>
      {pathname}
      {search}
    </output>
  )
}

it.each([
  ['Estudiante', PATHS.registroCandidato + '?tipo=estudiante'],
  ['Graduado', PATHS.registroCandidato + '?tipo=graduado'],
  ['Empresa', PATHS.registroEmpresa],
])('A2 dirige la opción %s al registro correspondiente', async (nombre, destino) => {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <TipoUsuarioPage />
      <Destino />
    </MemoryRouter>,
  )
  expect(screen.getByText(/Servicios básicos gratuitos para graduados/)).toBeVisible()
  const radio = screen.getByRole('radio', { name: new RegExp('^' + nombre) })
  await user.click(radio)
  expect(radio).toBeChecked()
  await user.keyboard('{Enter}')
  expect(screen.getByRole('status')).toHaveTextContent(destino)
})
