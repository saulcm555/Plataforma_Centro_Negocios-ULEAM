import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { SECCIONES_INICIO } from '@/app/navigation'
import { SESSION_STORAGE_KEY, SessionProvider } from '@/auth/SessionProvider'
import { SEMILLAS } from '@/data'
import { ToastProvider } from '@/ui'
import { useScrollToHash } from '../shared/useScrollToHash'
import { Navbar } from './Navbar'

/** Inicio mínimo con los mismos apartados que la página real. */
function InicioDePrueba() {
  useScrollToHash()
  return (
    <>
      <section id={SECCIONES_INICIO.oportunidades} aria-label="Oportunidades" />
      <article id={SECCIONES_INICIO.empresas} aria-label="Para empresas" />
      <section id={SECCIONES_INICIO.agenda} aria-label="Agenda" />
    </>
  )
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <>
            <Navbar />
            <InicioDePrueba />
          </>
        ),
      },
      { path: '/candidato/vacantes', element: <Navbar /> },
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
  return within(screen.getByRole('navigation', { name: 'Principal' }))
}

describe('Menú público', () => {
  it('cada opción lleva a su apartado del inicio', () => {
    const nav = renderAt('/')
    expect(nav.getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/')
    expect(nav.getByRole('link', { name: 'Vacantes' })).toHaveAttribute('href', '/#oportunidades')
    expect(nav.getByRole('link', { name: 'Para empresas' })).toHaveAttribute(
      'href',
      '/#para-empresas',
    )
    expect(nav.getByRole('link', { name: 'Ferias y eventos' })).toHaveAttribute(
      'href',
      '/#ferias-y-eventos',
    )
  })

  it('al pulsar una opción marca el apartado y le pasa el foco', async () => {
    const nav = renderAt('/')
    expect(nav.getByRole('link', { name: 'Inicio' })).toHaveAttribute('aria-current', 'page')

    await userEvent.click(nav.getByRole('link', { name: 'Para empresas' }))

    expect(nav.getByRole('link', { name: 'Para empresas' })).toHaveAttribute(
      'aria-current',
      'location',
    )
    expect(nav.getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('article', { name: 'Para empresas' })).toHaveFocus()
  })

  it('desde otra página vuelve al inicio, al apartado elegido', async () => {
    const nav = renderAt('/candidato/vacantes')
    expect(nav.queryByRole('link', { current: 'page' })).not.toBeInTheDocument()
    await userEvent.click(nav.getByRole('link', { name: 'Vacantes' }))
    expect(await screen.findByRole('region', { name: 'Oportunidades' })).toHaveFocus()
  })
})

describe('Navbar · acciones de la cuenta', () => {
  afterEach(() => localStorage.clear())

  it('sin sesión ofrece ayuda, pero no cerrar sesión', () => {
    renderAt('/')
    expect(screen.getByRole('button', { name: 'Ayuda' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).not.toBeInTheDocument()
  })

  it('con sesión permite salir desde el header sin pasar por el panel', async () => {
    const usuario = SEMILLAS.usuarios.find((u) => u.id === 'usr-emp-01')
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(usuario))
    renderAt('/')
    expect(screen.getAllByRole('link', { name: /Ir a mi panel/ }).length).toBeGreaterThan(0)
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Iniciar sesión' }).length).toBeGreaterThan(0)
  })
})
