import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { PATHS } from '@/app/paths'
import { routes } from '@/app/router'
import { SESSION_STORAGE_KEY, SessionProvider } from '@/auth/SessionProvider'
import { empresasRepo, SEMILLAS } from '@/data'
import { ToastProvider } from '@/ui'

// Recorren la app completa (pantalla cargada por partes): en un CI lento pasan de 5 s.
const ESPERA_PANTALLA = { timeout: 5_000 }
const usuario = SEMILLAS.usuarios.find((item) => item.id === 'usr-emp-01')!
const empresa = SEMILLAS.empresas.find((item) => item.usuarioId === usuario.id)!

function abrir() {
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(usuario))
  const router = createMemoryRouter(routes, { initialEntries: [PATHS.empresa.perfil] })
  render(
    <SessionProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </SessionProvider>,
  )
}

async function esperarFormulario() {
  return screen.findByRole('textbox', { name: /Nombre comercial/ }, ESPERA_PANTALLA)
}

describe('B6 · Perfil de empresa', { timeout: 15_000 }, () => {
  it('muestra los datos legales en solo lectura y guarda los datos editables', async () => {
    const user = userEvent.setup()
    abrir()
    await esperarFormulario()
    expect(screen.getByRole('link', { name: 'Perfil de empresa' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('textbox', { name: 'RUC' })).toHaveAttribute('readonly')
    expect(screen.getByRole('textbox', { name: 'RUC' })).toHaveValue(empresa.ruc)

    const ciudad = screen.getByRole('textbox', { name: /Ciudad/ })
    await user.clear(ciudad)
    await user.type(ciudad, 'Portoviejo')
    const correo = screen.getByRole('textbox', { name: /Correo/ })
    await user.clear(correo)
    await user.type(correo, 'Talento@TecnoPacifico.ec')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Perfil actualizado')).toBeVisible()
    expect(await empresasRepo.get(empresa.id)).toMatchObject({
      ciudad: 'Portoviejo',
      contactoCorreo: 'talento@tecnopacifico.ec',
      estado: 'Aprobada',
    })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Descartar cambios' })).toBeDisabled(),
    )
  })

  it('no guarda datos inválidos y lleva el foco al primer error', async () => {
    const user = userEvent.setup()
    abrir()
    const nombre = await esperarFormulario()
    await user.clear(nombre)
    const celular = screen.getByRole('textbox', { name: /Celular/ })
    await user.clear(celular)
    await user.type(celular, '123')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(nombre).toHaveFocus()
    expect(nombre).toHaveAttribute('aria-invalid', 'true')
    expect(celular).toHaveAttribute('aria-invalid', 'true')
    expect((await empresasRepo.get(empresa.id))?.nombreComercial).toBe(empresa.nombreComercial)
  })

  it('envía el cambio de RUC a verificación y bloquea otro cambio mientras tanto', async () => {
    const user = userEvent.setup()
    abrir()
    await esperarFormulario()
    await user.click(screen.getByRole('button', { name: 'Solicitar cambio de datos legales' }))
    const dialogo = screen.getByRole('dialog', { name: 'Solicitar cambio de datos legales' })
    const ruc = within(dialogo).getByRole('textbox', { name: /RUC/ })
    await user.clear(ruc)
    await user.type(ruc, '1391799999001')
    await user.click(within(dialogo).getByRole('button', { name: 'Enviar a verificación' }))
    expect(within(dialogo).getByText(/Adjunta un archivo PDF/)).toBeVisible()

    const archivo = new File(['%PDF'], 'ruc-2027.pdf', { type: 'application/pdf' })
    await user.upload(dialogo.querySelector<HTMLInputElement>('input[type="file"]')!, archivo)
    await user.click(within(dialogo).getByRole('button', { name: 'Enviar a verificación' }))

    expect(await screen.findByText('Cambio enviado a verificación')).toBeVisible()
    expect(await empresasRepo.get(empresa.id)).toMatchObject({
      ruc: '1391799999001',
      estado: 'Pendiente',
    })
    // La insignia aparece junto al título y en «Estado de verificación».
    expect(await screen.findAllByText('En verificación')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Solicitar cambio de datos legales' })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Reemplazar nombramiento/ })).toBeDisabled()
  })

  it('avisa antes de salir con cambios sin guardar', async () => {
    const user = userEvent.setup()
    abrir()
    const nombre = await esperarFormulario()
    await user.type(nombre, ' Labs')
    await user.click(screen.getByRole('link', { name: 'Mis vacantes' }))

    const aviso = await screen.findByRole('dialog', { name: '¿Salir sin guardar?' })
    await user.click(within(aviso).getByRole('button', { name: 'Seguir editando' }))
    expect(nombre).toHaveValue(`${empresa.nombreComercial} Labs`)
  })
})
