import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { SESSION_STORAGE_KEY, SessionProvider } from '@/auth/SessionProvider'
import { postulacionesRepo, SEMILLAS, vacantesRepo, type Postulacion, type Vacante } from '@/data'
import { formatDate } from '@/lib/format'
import { ToastProvider } from '@/ui'
import {
  aCsv,
  calcularAfinidad,
  cambiarEstado,
  cargarPostulantes,
  prepararCambio,
  TRANSICIONES,
} from './ats'
import MisVacantesPage from './MisVacantesPage'
import PostulantesPage from './PostulantesPage'
import PublicarVacantePage from './PublicarVacantePage'
import {
  agregarCompetencia,
  eliminarVacante,
  aFormulario,
  aVacante,
  mostrarFecha,
  reglasVacante,
} from './vacantesEmpresa'

function abrir(ruta: string, usuarioId = 'usr-emp-01') {
  const usuario = SEMILLAS.usuarios.find((u) => u.id === usuarioId)
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(usuario))
  const router = createMemoryRouter(
    [
      { path: '/empresa/vacantes', element: <MisVacantesPage /> },
      { path: '/empresa/vacantes/nueva', element: <PublicarVacantePage /> },
      { path: '/empresa/postulantes', element: <PostulantesPage /> },
    ],
    { initialEntries: [ruta] },
  )
  render(
    <SessionProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </SessionProvider>,
  )
}

function enDias(dias: number): string {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() + dias)
  return formatDate(fecha)
}

const pulsar = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))

beforeEach(() => sessionStorage.clear())

describe('reglas de la vacante', () => {
  const base = aFormulario(null)
  const reglas = reglasVacante(null)

  it('solo una pasantía puede quedar sin salario', () => {
    expect(reglas.salario?.('', base)).not.toBeNull()
    expect(reglas.salario?.('', { ...base, tipo: 'Pasantía' })).toBeNull()
    expect(reglas.salario?.('-5', { ...base, tipo: 'Pasantía' })).not.toBeNull()
  })

  it('el cierre no puede ser anterior a la publicación ni a hoy', () => {
    const datos = { ...base, fechaPublicacion: enDias(10) }
    expect(reglas.fechaCierre?.(enDias(5), datos)).toMatch(/posterior/)
    expect(reglas.fechaCierre?.(enDias(-1), datos)).toMatch(/anterior a hoy/)
    expect(reglas.fechaCierre?.(enDias(10), datos)).toMatch(/posterior/)
    expect(reglas.fechaCierre?.(enDias(11), datos)).toBeNull()
  })

  it('el salario máximo no puede ser menor que el mínimo', () => {
    const datos = { ...base, salario: '750' }
    expect(reglas.salarioMaximo?.('700', datos)).toMatch(/mayor que el salario mínimo/)
    expect(reglas.salarioMaximo?.('750', datos)).toBeNull()
    expect(reglas.salarioMaximo?.('', { ...base, tipo: 'Pasantía' })).toBeNull()
  })

  it('pide entre 3 y 10 competencias', () => {
    const una = [{ nombre: 'React', nivel: 'basico' as const }]
    expect(reglas.competencias?.(una, base)).toMatch(/faltan 2/)
    const once = Array.from({ length: 11 }, (_, i) => ({
      nombre: `C${i}`,
      nivel: 'basico' as const,
    }))
    expect(reglas.competencias?.(once, base)).toMatch(/quita 1/)
  })

  it('separa los requisitos guiados de los libres y los vuelve a unir', () => {
    const datos = {
      ...base,
      formacion: 'Cuarto nivel',
      idiomas: 'No requerido',
      otrosRequisitos: 'Licencia tipo B\n\n',
    }
    const { requisitos } = aVacante(datos)
    expect(requisitos).toEqual([
      'Formación mínima: Cuarto nivel',
      'Idiomas: No requerido',
      'Licencia tipo B',
    ])
    const vacante = { ...SEMILLAS.vacantes[0], ...aVacante(datos) } as Vacante
    expect(aFormulario(vacante)).toMatchObject({
      formacion: 'Cuarto nivel',
      carreras: '',
      otrosRequisitos: 'Licencia tipo B',
    })
  })

  it('no repite competencias y usa la escritura sugerida', () => {
    const lista = agregarCompetencia([], { nombre: ' react ', nivel: 'basico' }, ['React'])
    expect(lista).toEqual([{ nombre: 'React', nivel: 'basico' }])
    expect(agregarCompetencia(lista, { nombre: 'REACT', nivel: 'avanzado' }, ['React'])).toEqual([
      { nombre: 'React', nivel: 'avanzado' },
    ])
  })

  it('muestra la fecha guardada sin correrse un día', () => {
    expect(mostrarFecha('2026-12-11')).toBe('11/12/2026')
  })
})

describe('reglas del ATS', () => {
  const postulacion = SEMILLAS.postulaciones.find((p) => p.id === 'pos-01') as Postulacion

  it('agrega el cambio al historial', () => {
    const cambios = prepararCambio(postulacion, 'Entrevista', ' Lunes 10:00 ')
    expect(cambios.estado).toBe('Entrevista')
    expect(cambios.historial).toHaveLength(postulacion.historial.length + 1)
    expect(cambios.historial?.at(-1)).toMatchObject({ estado: 'Entrevista', nota: 'Lunes 10:00' })
  })

  it('exige motivo al descartar y lo borra al reconsiderar', () => {
    expect(() => prepararCambio(postulacion, 'Descartada', '  ')).toThrow(/motivo/)
    const descartada = {
      ...postulacion,
      estado: 'Descartada' as const,
      motivoDescarte: 'Sin experiencia',
    }
    expect(prepararCambio(descartada, 'EnRevision', '').motivoDescarte).toBeUndefined()
  })

  it('permite volver a etapas anteriores, pero nunca asignar ni deshacer «Retirada»', () => {
    expect(TRANSICIONES.Entrevista).toContain('EnRevision')
    expect(TRANSICIONES.Seleccionada).toContain('Recibida')
    expect(TRANSICIONES.EnRevision).not.toContain('EnRevision')
    expect(Object.values(TRANSICIONES).flat()).not.toContain('Retirada')
    expect(TRANSICIONES.Retirada).toEqual([])
  })

  it('no mueve una postulación que la persona retiró mientras tanto', async () => {
    await postulacionesRepo.update('pos-01', { estado: 'Retirada' })
    await expect(cambiarEstado('pos-01', 'Entrevista', '')).rejects.toThrow(/Retirada/)
  })

  it('una empresa solo ve a sus postulantes', async () => {
    const { postulantes } = await cargarPostulantes('usr-emp-01')
    expect(postulantes.map((p) => p.postulacion.id).toSorted()).toEqual([
      'pos-01',
      'pos-02',
      'pos-03',
    ])
  })

  it('el CSV escapa comillas y fórmulas', async () => {
    const { postulantes } = await cargarPostulantes('usr-emp-01')
    const [primero] = postulantes
    if (!primero) throw new Error('faltan postulantes en la semilla')
    const csv = aCsv([{ ...primero, nombre: '=1+1 "x"' }])
    expect(csv).toContain(`"'=1+1 ""x""";`)
  })
})

// Recorre formularios de varios pasos: en un CI lento puede pasar de los 5 s por defecto.
describe('B3 · Publicar vacante', { timeout: 15_000 }, () => {
  it.each(['usr-emp-04', 'usr-emp-06'])('bloquea a una empresa no aprobada (%s)', async (id) => {
    abrir('/empresa/vacantes/nueva', id)
    expect(await screen.findByText('Todavía no puedes publicar vacantes')).toBeInTheDocument()
    expect(screen.queryByLabelText(/Título del puesto/)).not.toBeInTheDocument()
  })

  it('valida cada paso, revisa y envía a moderación', async () => {
    abrir('/empresa/vacantes/nueva')
    const titulo = await screen.findByLabelText(/Título del puesto/)
    await pulsar(/Siguiente: Requisitos/)
    expect(titulo).toHaveFocus()
    expect(titulo).toHaveAccessibleDescription(/obligatorio/)

    await userEvent.type(titulo, 'Analista de prueba')
    await userEvent.selectOptions(screen.getByLabelText(/Área/), 'Tecnología')
    await userEvent.selectOptions(screen.getByLabelText(/Modalidad/), 'Remota')
    await userEvent.type(screen.getByLabelText(/Ubicación/), 'Manta, Manabí')
    await pulsar(/Siguiente: Requisitos/)

    await pulsar(/Siguiente: Condiciones/)
    expect(screen.getByLabelText(/Formación mínima/)).toHaveFocus()
    await userEvent.selectOptions(screen.getByLabelText(/Formación mínima/), 'Cuarto nivel')
    await userEvent.selectOptions(screen.getByLabelText(/Carreras afines/), 'Cualquier carrera')
    await userEvent.selectOptions(screen.getByLabelText(/Experiencia requerida/), 'Sin experiencia')
    await userEvent.selectOptions(screen.getByLabelText(/^Idiomas/), 'No requerido')
    await pulsar('React')
    await pulsar('Git')
    await userEvent.type(screen.getByLabelText(/Funciones del puesto/), 'Probar el sistema.')
    await pulsar(/Siguiente: Condiciones/)
    expect(screen.getByText(/te falta 1/)).toBeInTheDocument()
    // Queda escrita sin pulsar "Agregar": no debe perderse al continuar.
    await userEvent.type(screen.getByLabelText(/Falta alguna/), 'scrum')
    await pulsar(/Siguiente: Condiciones/)

    await userEvent.type(screen.getByLabelText(/Salario mínimo/), '750')
    await userEvent.type(screen.getByLabelText(/Salario máximo/), '700')
    await userEvent.type(screen.getByLabelText(/Fecha de cierre/), enDias(30))
    await pulsar(/Siguiente: Revisión/)
    expect(screen.getByLabelText(/Salario máximo/)).toHaveAccessibleDescription(/mayor que el/)
    await userEvent.clear(screen.getByLabelText(/Salario máximo/))
    await userEvent.type(screen.getByLabelText(/Salario máximo/), '900,50')
    await pulsar(/Siguiente: Revisión/)

    expect(screen.getByText('Formación mínima: Cuarto nivel')).toBeInTheDocument()
    await pulsar('Enviar a moderación')

    expect(await screen.findByRole('heading', { name: 'Mis vacantes' })).toBeInTheDocument()
    const fila = (await screen.findByText('Analista de prueba')).closest('tr') as HTMLElement
    expect(within(fila).getByText('En moderación')).toBeInTheDocument()
    expect(await vacantesRepo.find((v) => v.titulo === 'Analista de prueba')).toMatchObject({
      empresaId: 'emp-01',
      estado: 'EnModeracion',
      descripcion: 'Probar el sistema.',
      salario: 750,
      salarioMaximo: 900.5,
      requisitos: [
        'Formación mínima: Cuarto nivel',
        'Carreras afines: Cualquier carrera',
        'Experiencia requerida: Sin experiencia',
        'Idiomas: No requerido',
      ],
      competenciasRequeridas: [
        { nombre: 'React', nivel: 'intermedio' },
        { nombre: 'Git', nivel: 'intermedio' },
        { nombre: 'scrum', nivel: 'intermedio' },
      ],
    })
  })

  it('guarda un borrador con el paso 1 completo', async () => {
    abrir('/empresa/vacantes/nueva')
    const titulo = await screen.findByLabelText(/Título del puesto/)
    await pulsar('Guardar borrador')
    expect(titulo).toHaveFocus()

    await userEvent.type(titulo, 'Vacante a medias')
    await userEvent.selectOptions(screen.getByLabelText(/Área/), 'Diseño')
    await userEvent.selectOptions(screen.getByLabelText(/Modalidad/), 'Presencial')
    await userEvent.type(screen.getByLabelText(/Ubicación/), 'Manta, Manabí')
    await pulsar('Guardar borrador')

    // El título también está en la vista previa de B3: se espera a Mis vacantes antes de buscarlo.
    await screen.findByRole('heading', { name: 'Mis vacantes' })
    const fila = (await screen.findByText('Vacante a medias')).closest('tr') as HTMLElement
    expect(within(fila).getByText('Borrador')).toBeInTheDocument()
  })

  it('al corregir una rechazada la reenvía sin el motivo anterior', async () => {
    await vacantesRepo.update('vac-010', { fechaCierre: '2099-01-01' })
    abrir('/empresa/vacantes/nueva?editar=vac-010', 'usr-emp-02')
    expect(await screen.findByText(/pedía fotografía/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Guardar borrador' })).not.toBeInTheDocument()
    await pulsar(/Siguiente: Requisitos/)
    await userEvent.selectOptions(screen.getByLabelText(/Formación mínima/), 'Cuarto nivel')
    await userEvent.selectOptions(screen.getByLabelText(/Carreras afines/), 'Cualquier carrera')
    await userEvent.selectOptions(screen.getByLabelText(/Experiencia requerida/), '1 – 3 años')
    await userEvent.selectOptions(screen.getByLabelText(/^Idiomas/), 'No requerido')
    await userEvent.type(screen.getByLabelText(/Falta alguna/), 'Auditoría{Enter}')
    await pulsar(/Siguiente: Condiciones/)
    await userEvent.type(screen.getByLabelText(/Salario máximo/), '800')
    await pulsar(/Siguiente: Revisión/)
    await pulsar('Enviar a moderación')
    await screen.findByRole('heading', { name: 'Mis vacantes' })
    const vacante = await vacantesRepo.get('vac-010')
    expect(vacante?.estado).toBe('EnModeracion')
    expect(vacante?.motivoRechazo).toBeUndefined()
    // Los requisitos libres que ya tenía se conservan después de los guiados.
    expect(vacante?.requisitos).toContain('Graduado en Contabilidad y Auditoría')
  })

  it('no abre la vacante de otra empresa', async () => {
    abrir('/empresa/vacantes/nueva?editar=vac-002')
    expect(await screen.findByText('No encontramos esa vacante')).toBeInTheDocument()
  })
})

describe('Mis vacantes', () => {
  it('cierra una vacante publicada después de confirmar', async () => {
    abrir('/empresa/vacantes')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Cerrar Desarrollador/a Frontend Junior' }),
    )
    expect((await vacantesRepo.get('vac-001'))?.estado).toBe('Publicada')
    await pulsar('Cerrar vacante')
    expect(await screen.findByText('Vacante cerrada')).toBeInTheDocument()
    expect((await vacantesRepo.get('vac-001'))?.estado).toBe('Cerrada')
  })

  it('elimina, tras confirmar, una vacante sin postulantes', async () => {
    abrir('/empresa/vacantes')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Eliminar Desarrollador/a Backend Node.js' }),
    )
    expect(screen.getByText(/no podrás recuperarla/)).toBeInTheDocument()
    await pulsar('Eliminar vacante')
    expect(await screen.findByText('Vacante eliminada')).toBeInTheDocument()
    expect(await vacantesRepo.get('vac-007')).toBeNull()
  })

  it('no ofrece eliminar una vacante con postulantes, solo cerrarla', async () => {
    abrir('/empresa/vacantes')
    expect(
      await screen.findByRole('button', { name: 'Cerrar Desarrollador/a Frontend Junior' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Eliminar Desarrollador/a Frontend Junior' }),
    ).not.toBeInTheDocument()
  })

  it('no elimina si llegó una postulación mientras se confirmaba', async () => {
    await postulacionesRepo.create({
      ...SEMILLAS.postulaciones[0]!,
      id: 'pos-prueba',
      vacanteId: 'vac-007',
    })
    await expect(eliminarVacante('vac-007')).rejects.toThrow(/ya no se puede eliminar/)
    expect(await vacantesRepo.get('vac-007')).not.toBeNull()
  })

  it('muestra el estado vacío y el bloqueo a una empresa pendiente', async () => {
    abrir('/empresa/vacantes', 'usr-emp-04')
    expect(await screen.findByText('Aún no tienes vacantes')).toBeInTheDocument()
    expect(screen.getByText('Todavía no puedes publicar vacantes')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Publicar vacante' })).not.toBeInTheDocument()
  })
})

describe('B4 · Postulantes (ATS)', () => {
  const abrirMenu = async (nombre: RegExp) =>
    userEvent.click(await screen.findByRole('button', { name: nombre }))

  it('pide motivo para descartar y mueve la tarjeta de columna', async () => {
    abrir('/empresa/postulantes?vacante=vac-001')
    expect(
      await screen.findByRole('heading', { name: 'Desarrollador/a Frontend Junior' }),
    ).toBeInTheDocument()
    await abrirMenu(/Acciones de María/)
    expect(screen.getByRole('menuitem', { name: 'Ver hoja de vida' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: /Mover a… Recibida/ })).toHaveFocus()
    await userEvent.click(screen.getByRole('menuitem', { name: /Descartada/ }))
    expect(screen.getByLabelText(/Nuevo estado/)).toHaveValue('Descartada')
    await pulsar('Descartar postulación')
    const motivo = screen.getByLabelText(/Motivo del descarte/)
    expect(motivo).toHaveAccessibleDescription(/Escribe el motivo/)

    await userEvent.type(motivo, 'Falta experiencia')
    await pulsar('Descartar postulación')
    const columna = screen.getByRole('region', { name: /Descartada/ })
    const tarjeta = (await within(columna).findByText(/María Fernanda/)).closest('li')
    await waitFor(() => expect(tarjeta).toHaveFocus())
    expect(within(columna).getByText('Falta experiencia')).toBeInTheDocument()
  })

  describe('arrastrar y soltar', () => {
    // jsdom no implementa DataTransfer: basta con lo que usa el tablero.
    const dataTransfer = () => ({ setData() {}, effectAllowed: '', dropEffect: '' })
    const columna = (nombre: RegExp) => screen.getByRole('region', { name: nombre })
    async function arrastrarA(persona: RegExp, destino: RegExp) {
      // El aviso «… pasó a …» también nombra a la persona: se busca la tarjeta del tablero.
      const tarjeta = (await screen.findAllByText(persona))
        .map((texto) => texto.closest('li[draggable]'))
        .find((li) => li !== null)!
      const zona = columna(destino)
      const datos = dataTransfer()
      fireEvent.dragStart(tarjeta, { dataTransfer: datos })
      fireEvent.dragOver(zona, { dataTransfer: datos })
      fireEvent.drop(zona, { dataTransfer: datos })
      fireEvent.dragEnd(tarjeta, { dataTransfer: datos })
    }

    it('mueve la tarjeta a una columna permitida y lo confirma', async () => {
      abrir('/empresa/postulantes?vacante=vac-001')
      await arrastrarA(/María Fernanda/, /^Entrevista/)
      expect(await within(columna(/^Entrevista/)).findByText(/María Fernanda/)).toBeInTheDocument()
      expect(await screen.findByText('Estado actualizado')).toBeInTheDocument()
    })

    it('ignora la columna «Retirada» (solo la persona candidata se retira)', async () => {
      abrir('/empresa/postulantes?vacante=vac-001')
      await arrastrarA(/María Fernanda/, /^Retirada/)
      expect(within(columna(/En revisión/)).getByText(/María Fernanda/)).toBeInTheDocument()
      expect(within(columna(/^Retirada/)).queryByText(/María Fernanda/)).toBeNull()
    })

    it('permite regresar de «Entrevista» a «En revisión»', async () => {
      abrir('/empresa/postulantes?vacante=vac-001')
      await arrastrarA(/María Fernanda/, /^Entrevista/)
      await within(columna(/^Entrevista/)).findByText(/María Fernanda/)
      await arrastrarA(/María Fernanda/, /En revisión/)
      expect(await within(columna(/En revisión/)).findByText(/María Fernanda/)).toBeInTheDocument()
    })

    it('al soltar en Descartada pide el motivo antes de guardar', async () => {
      abrir('/empresa/postulantes?vacante=vac-001')
      await arrastrarA(/María Fernanda/, /^Descartada/)
      expect(screen.getByRole('dialog')).toBeInTheDocument()
      expect(screen.getByLabelText(/Nuevo estado/)).toHaveValue('Descartada')
      expect(within(columna(/En revisión/)).getByText(/María Fernanda/)).toBeInTheDocument()
    })
  })

  it('cierra el menú con Esc y devuelve el foco al botón', async () => {
    abrir('/empresa/postulantes?vacante=vac-001')
    await abrirMenu(/Acciones de María/)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Acciones de María/ })).toHaveFocus()
  })

  it('muestra la hoja de vida sin cédula ni fecha de nacimiento', async () => {
    abrir('/empresa/postulantes?vacante=vac-001')
    await abrirMenu(/Acciones de María/)
    await userEvent.click(screen.getByRole('menuitem', { name: 'Ver hoja de vida' }))
    const dialogo = screen.getByRole('dialog')
    expect(within(dialogo).getByText('React · Intermedio')).toBeInTheDocument()
    expect(dialogo).not.toHaveTextContent('1305123455')
    expect(dialogo).not.toHaveTextContent('2003')
  })

  it('filtra por nombre y ofrece limpiar los filtros', async () => {
    abrir('/empresa/postulantes')
    await userEvent.type(await screen.findByLabelText('Buscar postulante'), 'zzz')
    expect(screen.getByText('Ningún postulante coincide')).toBeInTheDocument()
    await pulsar('Limpiar filtros')
    expect(screen.getAllByText(/María Fernanda/).length).toBeGreaterThan(0)
  })

  it('calcula la afinidad solo con competencias', () => {
    const candidato = {
      competencias: [
        { nombre: 'React', nivel: 'avanzado' as const },
        { nombre: 'git', nivel: 'basico' as const },
      ],
    }
    const vacante = {
      competenciasRequeridas: [
        { nombre: 'React', nivel: 'intermedio' as const },
        { nombre: 'Git', nivel: 'intermedio' as const },
        { nombre: 'Docker', nivel: 'basico' as const },
        { nombre: 'SQL', nivel: 'basico' as const },
      ],
    }
    // React cumple (1), Git en nivel menor (0,5), Docker y SQL faltan: 1,5 / 4.
    expect(calcularAfinidad(candidato, vacante)).toBe(38)
    expect(calcularAfinidad(candidato, { competenciasRequeridas: [] })).toBeNull()
  })
})
