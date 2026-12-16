import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { SESSION_STORAGE_KEY, SessionProvider } from '@/auth/SessionProvider'
import { iniciarVerificacion } from '@/auth/authService'
import { ToastProvider } from '@/ui'
import LoginEmpresaPage from './LoginEmpresaPage'
import LoginPage, { DEMO_PASSWORD } from './LoginPage'
import VerificarCorreoPage from './VerificarCorreoPage'

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <p>Inicio público</p> },
      { path: '/ingresar', element: <LoginPage /> },
      { path: '/empresas', element: <LoginEmpresaPage /> },
      { path: '/registro/empresa', element: <p>Registro de empresa</p> },
      { path: '/verificar-correo', element: <VerificarCorreoPage /> },
      { path: '/registro', element: <p>Crear cuenta</p> },
      { path: '/candidato', element: <p>Inicio candidato</p> },
      { path: '/empresa', element: <p>Inicio empresa</p> },
      { path: '/admin', element: <p>Tablero admin</p> },
    ],
    { initialEntries: [path] },
  )
  render(
    <SessionProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </SessionProvider>,
  )
}

beforeEach(() => sessionStorage.clear())

describe('A5 · Iniciar sesión', () => {
  it('muestra errores junto al campo y enfoca el primero', async () => {
    renderAt('/ingresar')
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    const correo = screen.getByLabelText(/Correo electrónico/)
    expect(correo).toHaveAccessibleDescription(/Escribe tu correo electrónico/)
    expect(correo).toHaveFocus()
    expect(screen.getByLabelText(/^Contraseña/)).toHaveAccessibleDescription(
      'Escribe tu contraseña.',
    )
  })

  it('con credenciales incorrectas avisa los intentos que quedan', async () => {
    renderAt('/ingresar')
    await userEvent.type(screen.getByLabelText(/Correo electrónico/), 'candidato@demo.ec')
    await userEvent.type(screen.getByLabelText(/^Contraseña/), 'Incorrecta#2026')
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(await screen.findByText('Correo o contraseña incorrectos')).toBeInTheDocument()
    expect(screen.getByText(/Te quedan 4 intentos/)).toBeInTheDocument()
    expect(screen.getByLabelText(/^Contraseña/)).toHaveAccessibleDescription(
      'Revisa mayúsculas y minúsculas.',
    )
  })

  it('con una cuenta de prueba entra al inicio de su rol', async () => {
    renderAt('/ingresar')
    await userEvent.click(
      screen.getByRole('button', { name: 'Completar con la cuenta de administrador' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(await screen.findByText('Tablero admin')).toBeInTheDocument()
    // Sin "Recordar este dispositivo" la sesión dura solo en esta pestaña.
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toContain('admin@demo.ec')
  })

  it('"Recordar este dispositivo" guarda la sesión en localStorage', async () => {
    renderAt('/ingresar')
    await userEvent.type(screen.getByLabelText(/Correo electrónico/), 'empresa@demo.ec')
    await userEvent.type(screen.getByLabelText(/^Contraseña/), DEMO_PASSWORD)
    await userEvent.click(screen.getByLabelText('Recordar este dispositivo'))
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(await screen.findByText('Inicio empresa')).toBeInTheDocument()
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toContain('empresa@demo.ec')
  })

  it('una cuenta sin verificar va a A4', async () => {
    renderAt('/ingresar')
    await userEvent.type(screen.getByLabelText(/Correo electrónico/), 'nuevo@demo.ec')
    await userEvent.type(screen.getByLabelText(/^Contraseña/), DEMO_PASSWORD)
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(await screen.findByRole('heading', { name: 'Revisa tu correo' })).toBeInTheDocument()
  })
})

describe('A6 · Acceso para empresas', () => {
  it('ofrece el registro de empresa y solo las cuentas de prueba de empresa', async () => {
    renderAt('/empresas')
    expect(screen.getByRole('heading', { level: 1, name: 'Ingresa como empresa' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Registrar mi empresa' })).toHaveAttribute(
      'href',
      '/registro/empresa',
    )
    expect(screen.getByRole('link', { name: /Acceso para candidatos/ })).toHaveAttribute(
      'href',
      '/ingresar',
    )
    expect(
      screen.queryByRole('button', { name: 'Completar con la cuenta de candidato' }),
    ).toBeNull()
    await userEvent.click(
      screen.getByRole('button', { name: 'Completar con la cuenta de empresa aprobada' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(await screen.findByText('Inicio empresa')).toBeInTheDocument()
  })
})

describe('A4 · Verificación de correo', () => {
  it('sin verificación pendiente ofrece ingresar o crear cuenta', () => {
    renderAt('/verificar-correo')
    expect(
      screen.getByRole('heading', { name: 'No hay una verificación pendiente' }),
    ).toBeInTheDocument()
  })

  it('valida el código, permite pegarlo y redirige según el rol', async () => {
    iniciarVerificacion('nuevo@demo.ec')
    renderAt('/verificar-correo')
    expect(screen.getByText('n••••@demo.ec')).toBeInTheDocument()
    expect(screen.getByText(/Podrás reenviar el código en 01:00|00:59/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Verificar correo' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Escribe el código de 6 dígitos')

    await userEvent.click(screen.getByLabelText('Dígito 1 de 6'))
    await userEvent.paste('000000')
    await userEvent.click(screen.getByRole('button', { name: 'Verificar correo' }))
    expect(await screen.findByText(/El código no es correcto/)).toBeInTheDocument()

    await userEvent.click(screen.getByLabelText('Dígito 1 de 6'))
    await userEvent.paste('123456')
    expect(screen.getByLabelText('Dígito 6 de 6')).toHaveValue('6')
    await userEvent.click(screen.getByRole('button', { name: 'Verificar correo' }))
    expect(await screen.findByText('Inicio candidato')).toBeInTheDocument()
  })
})
