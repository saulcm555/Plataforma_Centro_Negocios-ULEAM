import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, beforeEach, vi } from 'vitest'
import { PATHS } from '@/app/paths'
import { empresasRepo, vacantesRepo, SEMILLAS, type Vacante } from '@/data'
import { ToastProvider } from '@/ui'
import { SESSION_STORAGE_KEY, SessionProvider } from '@/auth/SessionProvider'
import EstadoVerificacionPage from '../empresa-registro/EstadoVerificacionPage'
import { calcularFechaLimite, horasHabiles } from '../empresa-registro/plazo'
import { puedePublicar } from '../empresa-registro/puedePublicar'
import { cargarCatalogo, hoyLocal } from '../vacantes-candidato/catalogo'
import { cargarTablero, indicadores } from './indicadores'
import { decidirEmpresa } from './verificacion'
import { moderar, requiereRevision } from './moderacion'
import { crearCsv } from './exportar'
import TableroPage from './TableroPage'
import VerificarEmpresasPage from './VerificarEmpresasPage'
import ModeracionPage from './ModeracionPage'

const pendiente = SEMILLAS.empresas.find((e) => e.id === 'emp-04')!
async function vacantePrueba(): Promise<Vacante> {
  return vacantesRepo.update('vac-007', { fechaPublicacion: hoyLocal(), fechaCierre: hoyLocal() })
}
function abrir(pagina: React.ReactNode, ruta = '/admin') {
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <ToastProvider>{pagina}</ToastProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}
beforeEach(() => localStorage.clear())

describe('D1 · tablero', () => {
  it('abre los reportes de D1 y distingue postulaciones de personas por carrera', async () => {
    vi.setSystemTime(new Date(2026, 11, 15, 18))
    try {
      const user = abrir(<TableroPage />, PATHS.admin.reportes)
      expect(await screen.findByRole('heading', { name: 'Reportes por carrera' })).toBeVisible()
      await user.selectOptions(screen.getByLabelText('Carrera'), 'Comercio Exterior')
      expect(screen.getByText('Postulaciones: 3 · Postulantes: 1 · Seleccionados: 1')).toBeVisible()
    } finally {
      vi.useRealTimers()
    }
  })
  it('conserva las cifras generales al filtrar las postulaciones por carrera', async () => {
    const datos = await cargarTablero()
    const hoy = new Date(2026, 11, 15, 18)
    const todo = indicadores(datos, hoy, 6, '')
    expect(todo).toMatchObject({ total: 6, activas: 7, cumplimiento: 100, aprobadas: 3 })
    expect(todo.serie.map((m) => m.total)).toEqual([0, 0, 0, 1, 0, 5])
    expect(todo.pendientes).toHaveLength(2)
    expect(indicadores(datos, hoy, 1, 'Ingeniería en Software')).toMatchObject({
      total: 2,
      activas: 7,
      cumplimiento: null,
    })
    expect(indicadores(datos, hoy, 6, 'Sin datos').insercion).toHaveLength(0)
  })
  it('incluye el límite exacto y distingue las aprobaciones tardías', async () => {
    const datos = await cargarTablero()
    const envio = new Date(2026, 11, 11, 10)
    datos.empresas = [0, 1].map((ms) => ({
      ...pendiente,
      estado: 'Aprobada',
      fechaEnvio: envio.toISOString(),
      fechaRevision: new Date(2026, 11, 15, 10, 0, 0, ms).toISOString(),
    }))
    expect(indicadores(datos, new Date(2026, 11, 16), 1, '').cumplimiento).toBe(50)
  })
  it('muestra la tabla alternativa y modifica el período', async () => {
    const user = abrir(<TableroPage />)
    await user.click(await screen.findByText('Ver tabla de datos'))
    expect(screen.getAllByRole('row')).toHaveLength(7)
    await user.selectOptions(screen.getByLabelText('Período'), '3')
    expect(screen.getAllByRole('row')).toHaveLength(4)
  })
  it('escapa comillas y neutraliza fórmulas en los archivos CSV', () => {
    expect(crearCsv([['"A";B', '=1+1']])).toBe('"""A"";B";"\'=1+1"')
  })
})

describe('D2 · verificación', () => {
  it('al elegir otra empresa lleva su ficha a la vista y le pasa el foco', async () => {
    const user = abrir(<VerificarEmpresasPage />, '/admin/empresas')
    const otra = await screen.findByRole('button', { name: /AgroExport/ })
    // Clic en otra celda de la fila (el RUC), no en el nombre.
    await user.click(screen.getByText(SEMILLAS.empresas.find((e) => e.id === 'emp-05')!.ruc))
    expect(otra).toHaveAttribute('aria-pressed', 'true')
    const ficha = screen.getByText('Revisión de empresa').closest('[tabindex="-1"]')
    await waitFor(() => expect(ficha).toHaveFocus())
    expect(ficha).toHaveTextContent(/AgroExport/)
  })

  it('guía el foco hasta la primera comprobación pendiente y aprueba al completarlas', async () => {
    const user = abrir(<VerificarEmpresasPage />, '/admin/empresas?id=emp-04')
    await user.click(await screen.findByText('Confirmar decisión'))
    const aprobar = screen.getByLabelText('Aprobar')
    expect(aprobar).toHaveFocus()
    await user.click(aprobar)
    await user.click(screen.getByText('Aprobar empresa'))
    const ruc = screen.getByLabelText('RUC vigente y legible')
    expect(ruc).toHaveFocus()
    await user.click(ruc)
    await user.click(screen.getByLabelText(/Razón social coincidente/))
    await user.click(screen.getByLabelText(/Nombramiento del representante válido/))
    await user.click(screen.getByText('Aprobar empresa'))
    expect(await screen.findByText('Empresa aprobada')).toBeVisible()
    expect(puedePublicar(await empresasRepo.get(pendiente.id))).toBe(true)
  })
  it('muestra la devolución en B2 y abre un nuevo plazo al reenviar', async () => {
    await decidirEmpresa(pendiente, 'Devolver para cambios', [], 'Corrige el contacto')
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(SEMILLAS.usuarios.find((u) => u.id === pendiente.usuarioId)),
    )
    const user = abrir(
      <SessionProvider>
        <EstadoVerificacionPage />
      </SessionProvider>,
      '/empresa',
    )
    expect(await screen.findByText('Tu solicitud fue devuelta para cambios')).toBeVisible()
    expect(screen.getByText(/Corrige el contacto/)).toBeVisible()
    await user.click(screen.getByText('Corregir y reenviar'))
    await user.click(screen.getByText('Reenviar solicitud'))
    expect(await screen.findByText('Tu empresa está en verificación')).toBeVisible()
    const reenviada = await empresasRepo.get(pendiente.id)
    expect(reenviada?.estado).toBe('Pendiente')
    expect(reenviada?.fechaEnvio).not.toBe(pendiente.fechaEnvio)
    expect(reenviada?.fechaRevision).toBeUndefined()
    expect(reenviada?.motivoRechazo).toBeUndefined()
    expect(reenviada?.devueltaParaCambios).toBeUndefined()
  })
  it('excluye el fin de semana y conserva la hora de B2', () => {
    const viernes = new Date(2026, 11, 11, 16)
    const martes = new Date(2026, 11, 15, 16)
    expect(calcularFechaLimite(viernes.toISOString())).toEqual(martes)
    expect(horasHabiles(viernes, martes)).toBe(48)
    expect(calcularFechaLimite('sin fecha')).toBeNull()
  })
  it('exige la lista de chequeo y permite publicar al aprobar', async () => {
    await expect(decidirEmpresa(pendiente, 'Aprobar', [], '')).rejects.toThrow(/Comprueba/)
    await decidirEmpresa(pendiente, 'Aprobar', [true, true, true], '')
    expect(puedePublicar(await empresasRepo.get(pendiente.id))).toBe(true)
    await expect(decidirEmpresa(pendiente, 'Rechazar', [], 'Otro')).rejects.toThrow(/cambió/)
  })
  it.each(['Rechazar', 'Devolver para cambios'] as const)(
    'valida y guarda el motivo al %s',
    async (accion) => {
      await expect(decidirEmpresa(pendiente, accion, [], '   ')).rejects.toThrow(/motivo/)
      const resultado = await decidirEmpresa(pendiente, accion, [], ' Corrige el RUC ')
      expect(resultado).toMatchObject({
        estado: 'Rechazada',
        motivoRechazo: 'Corrige el RUC',
        devueltaParaCambios: accion !== 'Rechazar',
      })
      expect(puedePublicar(resultado)).toBe(false)
    },
  )
  it('rechaza con motivo desde el panel y retira la fila de pendientes', async () => {
    const user = abrir(<VerificarEmpresasPage />, '/admin/empresas?id=emp-04')
    await user.click(await screen.findByLabelText('Rechazar'))
    await user.click(screen.getByText('Rechazar empresa'))
    expect(screen.getByText(/Selecciona el motivo que verá/)).toBeVisible()
    expect(screen.getByRole('combobox')).toHaveFocus()
    await user.selectOptions(screen.getByRole('combobox'), 'Otro')
    await user.click(screen.getByText('Rechazar empresa'))
    expect(screen.getByRole('textbox')).toHaveFocus()
    await user.selectOptions(screen.getByRole('combobox'), 'Documento ilegible o incompleto')
    await user.click(screen.getByText('Rechazar empresa'))
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: /Pendientes/ })).toHaveTextContent(/Pendientes\s*1$/),
    )
    expect(screen.queryByRole('button', { name: pendiente.razonSocial })).not.toBeInTheDocument()
    expect((await empresasRepo.get('emp-04'))?.estado).toBe('Rechazada')
  })
})

describe('D3 · moderación', () => {
  it('permite resolver dos vacantes seguidas sin superponer avisos a los botones', async () => {
    await vacantePrueba()
    await vacantesRepo.update('vac-009', { fechaPublicacion: hoyLocal(), fechaCierre: hoyLocal() })
    const user = abrir(<ModeracionPage />)
    await user.type(await screen.findByRole('textbox'), 'Revisa el perfil.')
    await user.click(screen.getByText('Rechazar'))
    await screen.findByText('Vacante rechazada')
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Aprobar' })).toHaveLength(1))
    await user.click(screen.getByRole('button', { name: 'Aprobar' }))
    expect(await screen.findByText('No hay vacantes en esta sección')).toBeVisible()
    expect(screen.getByText('Vacante aprobada')).toBeVisible()
    expect(screen.queryByText('Vacante rechazada')).not.toBeInTheDocument()
    await user.click(screen.getByText('Cerrar aviso'))
    expect(screen.queryByText('Vacante aprobada')).not.toBeInTheDocument()
  })
  it('publica en C4 y protege contra una decisión duplicada', async () => {
    const v = await vacantePrueba()
    await moderar(v, 'Aprobar')
    const catalogo = await cargarCatalogo('usr-cand-01')
    expect(catalogo.resultados.some((r) => r.vacante.id === v.id)).toBe(true)
    await expect(moderar(v, 'Rechazar', 'Corrección')).rejects.toThrow(/cambió/)
  })
  it('impide aprobar si la empresa está pendiente o la vacante está marcada', async () => {
    const v = await vacantePrueba()
    const marcada = await moderar(v, 'Marcar')
    await expect(moderar(marcada, 'Aprobar')).rejects.toThrow(/marca/)
    const limpia = await moderar(marcada, 'Desmarcar')
    await empresasRepo.update(v.empresaId, { estado: 'Pendiente' })
    await expect(moderar(limpia, 'Aprobar')).rejects.toThrow(/empresa aprobada/)
  })
  it.each(['Rechazar', 'Devolver para cambios'] as const)(
    'no permite %s sin motivo',
    async (accion) => {
      const v = await vacantePrueba()
      await expect(moderar(v, accion, '  ')).rejects.toThrow(/mensaje/)
      expect(await moderar(v, accion, 'Revisa los requisitos')).toMatchObject({
        estado: 'Rechazada',
        motivoRechazo: 'Revisa los requisitos',
        devueltaParaCambios: accion !== 'Rechazar',
      })
    },
  )
  it('distingue alertas orientativas de una marca manual', () => {
    expect(requiereRevision('Edad entre 20 y 35 años')).toBe(true)
    expect(requiereRevision('Experiencia mínima de 2 años')).toBe(false)
  })
  it('muestra el error junto al mensaje y mantiene la marca al devolver', async () => {
    await vacantePrueba()
    const user = abrir(<ModeracionPage />)
    await user.click(await screen.findByText('Rechazar'))
    expect(screen.getByText(/Escribe el motivo/)).toBeVisible()
    expect(screen.getByRole('textbox')).toHaveFocus()
    await user.click(screen.getByLabelText('Marcar contenido inapropiado'))
    await screen.findByText(/Retira la marca/)
    await user.type(screen.getByRole('textbox'), 'Corrige los requisitos')
    await user.click(screen.getByText('Devolver para cambios'))
    await screen.findByText('Vacante devuelta para cambios')
    expect(await vacantesRepo.get('vac-007')).toMatchObject({
      estado: 'Rechazada',
      marcadaInapropiada: true,
    })
  })
})
