import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router'
import { afterEach, expect, it } from 'vitest'
import { PATHS } from '@/app/paths'
import { CODIGO_DEMO, SessionProvider } from '@/auth'
import { candidatosRepo, usuariosRepo } from '@/data'
import VerificarCorreoPage from '@/features/auth/VerificarCorreoPage'
import { ToastProvider } from '@/ui'
import { digitoVerificadorCedula } from '@/validation'
import RegistroCandidatoPage from './RegistroCandidatoPage'
import TipoUsuarioPage from './TipoUsuarioPage'

afterEach(() => sessionStorage.clear())

async function iniciar() {
  const user = userEvent.setup()
  render(
    <SessionProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={[PATHS.registro]}>
          <Routes>
            <Route path={PATHS.registro} element={<TipoUsuarioPage />} />
            <Route path={PATHS.registroCandidato} element={<RegistroCandidatoPage />} />
            <Route path={PATHS.verificarCorreo} element={<VerificarCorreoPage />} />
            <Route path={PATHS.candidato.inicio} element={<p>Panel del candidato</p>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </SessionProvider>,
  )
  await user.click(screen.getByRole('radio', { name: /^Graduado/ }))
  const continuar = () => user.click(screen.getByRole('button', { name: 'Continuar' }))
  await continuar()
  return { user, continuar }
}

it('valida al salir del campo y enfoca el primer dato inválido', async () => {
  const { user, continuar } = await iniciar()
  const fecha = screen.getByLabelText(/Fecha de nacimiento/)
  await user.type(fecha, '31/02/2001')
  await user.tab()
  expect(fecha).toHaveAccessibleDescription(/no existe/)
  await continuar()
  expect(screen.getByLabelText(/Nombres/)).toHaveFocus()
  expect(screen.getByLabelText(/Celular/)).toHaveAttribute('aria-invalid', 'true')
})

it('A2 → A3 → A4 conserva datos, pide aceptaciones activas y verifica la cuenta', async () => {
  const { user, continuar } = await iniciar()
  expect(screen.getByLabelText(/Condición/)).toHaveValue('graduado')
  await user.type(screen.getByLabelText(/Nombres/), 'Ana')
  await user.type(screen.getByLabelText(/Apellidos/), 'Ejemplo')
  const cedula = screen.getByLabelText(/Cédula/)
  await user.type(cedula, '1305123455')
  await user.type(screen.getByLabelText(/Fecha de nacimiento/), '13/10/2000')
  await user.type(screen.getByLabelText(/Celular/), '0990000000')
  await user.selectOptions(screen.getByLabelText(/Carrera/), 'Otra carrera')
  await user.type(screen.getByLabelText(/Nombre de tu carrera/), 'Turismo')
  await continuar()
  expect(await screen.findByText(/Ya existe un perfil/)).toBeVisible()
  await waitFor(() => expect(cedula).toHaveFocus())
  await user.clear(cedula)
  await user.type(cedula, '130000012' + digitoVerificadorCedula('130000012'))
  await continuar()
  const correo = await screen.findByLabelText(/Correo electrónico/)
  await user.type(correo, 'admin@demo.ec')
  await user.type(screen.getByLabelText(/^Contraseña/), 'Prueba#2026')
  expect(screen.getByText(/Seguridad de la contraseña · fuerte/)).toBeVisible()
  const confirmar = screen.getByLabelText(/Confirmar contraseña/)
  await user.type(confirmar, 'Prueba#')
  await continuar()
  expect(confirmar).toHaveAccessibleDescription(/no coinciden/)
  await user.type(confirmar, '2026')
  await continuar()
  expect(await screen.findByText(/Ya existe una cuenta/)).toBeVisible()
  await user.clear(correo)
  await user.type(correo, 'ana@demo.ec')
  await continuar()
  await user.click(await screen.findByRole('button', { name: 'Atrás' }))
  expect(screen.getByLabelText(/Correo electrónico/)).toHaveValue('ana@demo.ec')
  await continuar()
  const casillas = await screen.findAllByRole('checkbox')
  expect(casillas).toHaveLength(3)
  for (const casilla of casillas) expect(casilla).not.toBeChecked()
  await user.click(screen.getByRole('link', { name: /Leer Política/ }))
  expect(screen.getByRole('dialog')).toHaveTextContent('Tus derechos')
  await user.click(screen.getByRole('button', { name: 'Volver al registro' }))
  const crear = screen.getByRole('button', { name: /Crear cuenta y verificar/ })
  await user.click(crear)
  expect(casillas[0]).toHaveFocus()
  await user.click(screen.getByLabelText(/Acepto los Términos/))
  await user.click(screen.getByLabelText(/Autorizo el tratamiento/))
  await user.click(crear)
  const digito = await screen.findByLabelText('Dígito 1 de 6')
  const cuenta = await usuariosRepo.find((u) => u.correo === 'ana@demo.ec')
  expect(cuenta?.correoVerificado).toBe(false)
  expect(await candidatosRepo.find((c) => c.usuarioId === cuenta?.id)).toMatchObject({
    tipo: 'graduado',
    carrera: 'Turismo',
  })
  await user.click(digito)
  await user.keyboard(CODIGO_DEMO)
  await user.click(screen.getByRole('button', { name: 'Verificar correo' }))
  expect(await screen.findByText('Panel del candidato')).toBeVisible()
  expect(await usuariosRepo.find((u) => u.id === cuenta?.id)).toMatchObject({
    correoVerificado: true,
  })
}, 15000)
