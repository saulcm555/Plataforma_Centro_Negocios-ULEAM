import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PATHS } from '@/app/paths'
import { routes } from '@/app/router'
import { SESSION_STORAGE_KEY, SessionProvider } from '@/auth/SessionProvider'
import {
  candidatosRepo,
  consentimientosRepo,
  postulacionesRepo,
  SEMILLAS,
  vacantesRepo,
} from '@/data'
import { evaluarAfinidad } from '@/data/afinidad'
import { cambiarEstado, cargarPostulantes } from '@/features/vacantes-empresa/ats'
import { ToastProvider } from '@/ui'
import { enviarPostulacion, prepararHojaDeVida } from './postular'

const correo = 'estudiante@demo.ec'
const usuario = SEMILLAS.usuarios.find((item) => item.correo === correo)!
const candidato = SEMILLAS.candidatos.find((item) => item.usuarioId === usuario.id)!
const solicitud = {
  usuarioId: usuario.id,
  candidatoId: candidato.id,
  vacanteId: 'vac-001',
  aceptado: true,
  mensaje: '',
  hojaDeVida: prepararHojaDeVida(candidato, correo),
}

/**
 * Estas pruebas montan la app completa: cada pantalla se carga por partes (lazy) la primera vez
 * que se visita y, con toda la suite en paralelo, eso supera el segundo de espera por defecto.
 * Solo se usa al esperar una pantalla recién abierta, no para el resto de comprobaciones.
 */
const ESPERA_PANTALLA = { timeout: 5_000 }

function abrir(ruta: string) {
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(usuario))
  const router = createMemoryRouter(routes, { initialEntries: [ruta] })
  render(
    <SessionProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </SessionProvider>,
  )
}

beforeEach(() => {
  vi.setSystemTime(new Date('2026-12-15T12:00:00'))
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
})
afterEach(() => vi.useRealTimers())

// Recorren varias pantallas de la app: en un CI lento pueden pasar de los 5 s por defecto.
describe('F4 del candidato', { timeout: 15_000 }, () => {
  it('aplica la búsqueda de inicio, valida el rango y muestra una vacante aprobada por moderación', async () => {
    const user = userEvent.setup()
    abrir(`${PATHS.candidato.vacantes}?q=astronauta&ubicacion=portoviejo`)
    await screen.findByRole('heading', { name: 'No encontramos vacantes' }, ESPERA_PANTALLA)
    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    await screen.findByRole('link', { name: 'Desarrollador/a Frontend Junior' })
    await user.type(screen.getByRole('textbox', { name: 'Salario mín.' }), '1000')
    await user.type(screen.getByRole('textbox', { name: 'Salario máx.' }), '500{Enter}')
    expect(screen.getByText('El salario mínimo no puede ser mayor que el máximo.')).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Salario máx.' })).toHaveFocus()

    const moderada = SEMILLAS.vacantes.find((item) => item.estado === 'EnModeracion')!
    expect(screen.queryByRole('link', { name: moderada.titulo })).toBeNull()
    await act(async () => {
      await vacantesRepo.update(moderada.id, {
        estado: 'Publicada',
        fechaPublicacion: '2026-12-15',
      })
    })
    expect(await screen.findByRole('link', { name: moderada.titulo })).toBeVisible()
  })

  it('recibe las búsquedas frecuentes del inicio y la consulta de la nueva barra superior', async () => {
    const user = userEvent.setup()
    abrir(PATHS.home)
    await user.click(await screen.findByRole('link', { name: 'Pasantías' }, ESPERA_PANTALLA))
    const resultados = await screen.findByRole(
      'region',
      { name: 'Resultados de vacantes' },
      ESPERA_PANTALLA,
    )
    expect(
      await within(resultados).findByRole('link', { name: 'Pasante de Marketing Digital' }),
    ).toBeVisible()
    expect(
      within(resultados).queryByRole('link', { name: 'Desarrollador/a Frontend Junior' }),
    ).toBeNull()

    const buscador = screen.getByRole('searchbox', { name: 'Buscar vacantes' })
    await user.type(buscador, 'Ing. de Software{Enter}')
    expect(
      await within(resultados).findByRole('link', { name: 'Pasante de Pruebas de Software (QA)' }),
    ).toBeVisible()
    await user.clear(buscador)
    await user.type(buscador, 'Remoto{Enter}')
    expect(
      await within(resultados).findByRole('link', { name: 'Pasante de Marketing Digital' }),
    ).toBeVisible()
    expect(
      within(resultados).queryByRole('link', { name: 'Pasante de Pruebas de Software (QA)' }),
    ).toBeNull()
  })

  it('envía el CV revisado, sigue los cambios del ATS y retira desde su historial', async () => {
    const user = userEvent.setup()
    abrir(PATHS.candidato.vacantes)
    await user.click(
      await screen.findByRole('link', { name: 'Desarrollador/a Frontend Junior' }, ESPERA_PANTALLA),
    )
    expect(
      await screen.findByRole('heading', { name: 'Afinidad con tu perfil' }, ESPERA_PANTALLA),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Postularme' }))
    const modal = screen.getByRole('dialog', { name: 'Confirmar postulación' })
    await user.click(within(modal).getByRole('button', { name: 'Ver CV' }))
    expect(within(modal).getByRole('article', { name: /Hoja de vida estandarizada/ })).toBeVisible()
    const enviar = within(modal).getByRole('button', { name: 'Enviar postulación' })
    await user.click(enviar)
    expect(within(modal).getByText(/marca la casilla/i)).toBeVisible()
    await user.click(within(modal).getByRole('checkbox', { name: /Autorizo compartir/ }))
    await user.type(
      within(modal).getByRole('textbox', { name: /Mensaje para la empresa/ }),
      'Disponibilidad inmediata.',
    )
    await user.click(enviar)
    expect(await screen.findByText('Postulación enviada correctamente')).toBeVisible()
    const enviada = await postulacionesRepo.find((item) => item.candidatoId === candidato.id)
    expect(enviada).toMatchObject({ estado: 'Recibida', mensaje: 'Disponibilidad inmediata.' })
    expect(enviada?.hojaDeVida?.perfil).not.toHaveProperty('cedula')
    expect(enviada?.hojaDeVida?.perfil).not.toHaveProperty('fechaNacimiento')

    await act(async () => {
      await candidatosRepo.update(candidato.id, { nombres: 'Cambio posterior' })
      await cambiarEstado(enviada!.id, 'EnRevision', 'Revisión del CV')
    })
    expect(await screen.findByText('Revisión del CV')).toBeVisible()
    const empresa = await cargarPostulantes('usr-emp-01')
    expect(
      empresa.postulantes.find((item) => item.postulacion.id === enviada!.id)?.postulacion
        .hojaDeVida?.perfil.nombres,
    ).toBe(candidato.nombres)

    await user.click(screen.getByRole('button', { name: 'Retirar postulación' }))
    await user.click(
      within(screen.getByRole('dialog', { name: 'Retirar postulación' })).getByRole('button', {
        name: 'Confirmar retiro',
      }),
    )
    await user.click(screen.getByRole('tab', { name: /Finalizadas/ }))
    expect(await screen.findByText('Retirada', { selector: 'strong' })).toBeVisible()
    await expect(cambiarEstado(enviada!.id, 'Entrevista', '')).rejects.toThrow('Retirada')
    await expect(enviarPostulacion(solicitud)).rejects.toThrow('Ya existe una postulación')
  })

  it('guarda una sola postulación y un solo consentimiento cuando coinciden dos envíos', async () => {
    const resultados = await Promise.allSettled([
      enviarPostulacion(solicitud),
      enviarPostulacion(solicitud),
    ])
    expect(resultados.filter((resultado) => resultado.status === 'fulfilled')).toHaveLength(1)
    expect(await postulacionesRepo.list((item) => item.candidatoId === candidato.id)).toHaveLength(
      1,
    )
    expect(
      await consentimientosRepo.list(
        (item) => item.usuarioId === usuario.id && item.tipo === 'compartirDatos',
      ),
    ).toHaveLength(1)
  })

  it('muestra en C7 las vacantes guardadas en el perfil de C1 y permite quitarlas', async () => {
    await candidatosRepo.update(candidato.id, { vacantesGuardadas: ['vac-001'] })
    const user = userEvent.setup()
    abrir(PATHS.candidato.postulaciones)
    await user.click(await screen.findByRole('tab', { name: /Guardadas/ }))
    await user.click(
      screen.getByRole('button', { name: 'Quitar de guardadas Desarrollador/a Frontend Junior' }),
    )
    expect(
      await screen.findByRole('heading', { name: 'Aún no tienes vacantes guardadas' }),
    ).toBeVisible()
    expect((await candidatosRepo.get(candidato.id))?.vacantesGuardadas).toEqual([])
  })

  it('explica coincidencias completas y parciales usando solo competencias', () => {
    const afinidad = evaluarAfinidad(
      [
        { nombre: ' Gestión ', nivel: 'avanzado' },
        { nombre: 'React', nivel: 'basico' },
      ],
      [
        { nombre: 'gestion', nivel: 'intermedio' },
        { nombre: 'React', nivel: 'intermedio' },
        { nombre: 'SQL', nivel: 'basico' },
      ],
    )
    expect(afinidad.porcentaje).toBe(50)
    expect(afinidad.cumple.map((competencia) => competencia.nombre)).toEqual(['gestion'])
    expect(afinidad.pendiente.map((competencia) => competencia.puntos)).toEqual([0.5, 0])
    expect(evaluarAfinidad([], []).porcentaje).toBeNull()
  })
})
