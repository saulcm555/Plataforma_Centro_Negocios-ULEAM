import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PATHS } from '@/app/paths'
import { SESSION_STORAGE_KEY, SessionProvider } from '@/auth/SessionProvider'
import { candidatosRepo, SEMILLAS, type Candidato } from '@/data'
import { ToastProvider } from '@/ui'
import HojaDeVidaPage from './HojaDeVidaPage'
import InicioCandidatoPage from './InicioCandidatoPage'
import { generarPdf, textoPdf } from './pdf'
import {
  agregarCompetencia,
  aplicarDatos,
  cargarInicio,
  codigoCv,
  contenidoCv,
  datosPerfil,
  haceDias,
  leerCita,
  nombreArchivoCv,
  progresoPerfil,
  reglasPerfil,
} from './perfil'
import PerfilPage from './PerfilPage'

function semilla(id: string): Candidato {
  const candidato = SEMILLAS.candidatos.find((c) => c.id === id)
  if (!candidato) throw new Error(`Falta la semilla ${id}`)
  return structuredClone(candidato)
}

function abrir(ruta: string, usuarioId = 'usr-cand-01') {
  const usuario = SEMILLAS.usuarios.find((u) => u.id === usuarioId)
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(usuario))
  const router = createMemoryRouter(
    [
      { path: PATHS.candidato.inicio, element: <InicioCandidatoPage /> },
      { path: PATHS.candidato.perfil, element: <PerfilPage /> },
      { path: PATHS.candidato.hojaDeVida, element: <HojaDeVidaPage /> },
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

const pulsar = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const irA = async (name: RegExp) => userEvent.click(await screen.findByRole('tab', { name }))

beforeEach(() => sessionStorage.clear())

describe('lógica del perfil', () => {
  it('calcula el progreso por secciones', () => {
    expect(progresoPerfil(semilla('cand-01')).porcentaje).toBe(100)
    expect(progresoPerfil(semilla('cand-02')).porcentaje).toBe(80)
    expect(progresoPerfil(semilla('cand-03')).porcentaje).toBe(20)
  })

  it('agrega competencias sin repetir y con la escritura de la sugerencia', () => {
    const lista = semilla('cand-01').competencias
    expect(agregarCompetencia(lista, ' react ', [])).toHaveProperty('error')
    expect(agregarCompetencia(lista, '  ', [])).toHaveProperty('error')
    expect(agregarCompetencia([], 'node.js', ['Node.js'])).toEqual({
      lista: [{ nombre: 'Node.js', nivel: 'intermedio' }],
    })
  })

  it('pide semestre o año de graduación según la situación académica', () => {
    const datos = datosPerfil(semilla('cand-01'))
    expect(reglasPerfil.semestre?.('11', datos)).not.toBeNull()
    expect(reglasPerfil.semestre?.('10', datos)).toBeNull()
    const graduado = { ...datos, tipo: 'graduado' as const }
    expect(reglasPerfil.semestre?.('', graduado)).toBeNull()
    expect(reglasPerfil.anioGraduacion?.('1984', graduado)).not.toBeNull()
    expect(reglasPerfil.anioGraduacion?.('2024', graduado)).toBeNull()
    const cambiado = aplicarDatos(semilla('cand-01'), { ...graduado, anioGraduacion: '2024' })
    expect(cambiado).toMatchObject({ tipo: 'graduado', anioGraduacion: 2024, semestre: undefined })
  })

  it('carga solo datos propios y sugiere vacantes vigentes a las que no postuló', async () => {
    const inicio = await cargarInicio('usr-cand-01', new Date('2026-12-15T12:00:00Z'))
    expect(inicio.postulaciones).toHaveLength(3)
    expect(inicio.activas).toBe(2)
    const postuladas = inicio.postulaciones.map((p) => p.vacanteId)
    expect(inicio.recomendadas.some((r) => postuladas.includes(r.vacante.id))).toBe(false)

    await candidatosRepo.update('cand-03', {
      competencias: [{ nombre: 'Excel', nivel: 'avanzado' }],
    })
    const { recomendadas } = await cargarInicio('usr-cand-03', new Date('2026-12-15T12:00:00Z'))
    expect(recomendadas.length).toBeGreaterThan(0)
    expect(recomendadas.every((r) => r.vacante.estado === 'Publicada')).toBe(true)
  })
})

describe('datos opcionales del perfil', () => {
  it('lee la cita de la nota de la empresa', () => {
    const cita = leerCita('Entrevista presencial el 17/12/2026 a las 10:00.')
    expect(cita).toMatchObject({ hora: '10:00', modalidad: 'presencial' })
    expect(cita?.fecha.getDate()).toBe(17)
    expect(leerCita('Te llamaremos')).toBeNull()
    expect(leerCita(undefined)).toBeNull()
  })

  it('expresa hace cuánto se publicó una vacante', () => {
    const hoy = new Date(2026, 11, 15, 9)
    expect(haceDias('2026-12-15', hoy)).toBe('hoy')
    expect(haceDias('2026-12-14', hoy)).toBe('ayer')
    expect(haceDias('2026-12-01', hoy)).toBe('hace 14 días')
  })

  it('aplica las preferencias a las recomendadas', async () => {
    await candidatosRepo.update('cand-03', { preferencias: { tipo: 'Pasantía' } })
    const { recomendadas } = await cargarInicio('usr-cand-03', new Date('2026-12-15T12:00:00Z'))
    expect(recomendadas.length).toBeGreaterThan(0)
    expect(recomendadas.every((r) => r.vacante.tipo === 'Pasantía')).toBe(true)
  })

  it('valida bachillerato, portafolio y salario solo si se llenan', () => {
    const datos = datosPerfil(semilla('cand-01'))
    expect(reglasPerfil.bachInstitucion?.('', datos)).toBeNull()
    const conTitulo = { ...datos, bachTitulo: 'Ciencias' }
    expect(reglasPerfil.bachInstitucion?.('', conTitulo)).not.toBeNull()
    expect(reglasPerfil.bachPeriodo?.('2020 - 2014', conTitulo)).not.toBeNull()
    expect(reglasPerfil.bachPeriodo?.('2014 - 2020', conTitulo)).toBeNull()
    expect(reglasPerfil.portafolio?.('', datos)).toBeNull()
    expect(reglasPerfil.portafolio?.('mi portafolio', datos)).not.toBeNull()
    expect(reglasPerfil.prefSalario?.('abc', datos)).not.toBeNull()
  })

  it('lleva idiomas, bachillerato, portafolio y foto a la hoja de vida', () => {
    const candidato: Candidato = {
      ...semilla('cand-01'),
      portafolio: 'https://portafolio.demo.ec',
      foto: 'data:image/jpeg;base64,AA',
      idiomas: [{ nombre: 'Inglés', nivel: 'B1' }],
      bachillerato: { titulo: 'Ciencias', institucion: 'U.E. Manta', periodo: '2014 – 2020' },
    }
    const cv = contenidoCv(candidato, 'a@demo.ec')
    const texto = JSON.stringify(cv)
    expect(texto).toContain('Inglés (B1)')
    expect(texto).toContain('Ciencias · U.E. Manta')
    expect(cv.contacto).toContain('https://portafolio.demo.ec')
    expect(cv.pie).toContain(codigoCv('cand-01'))
    expect(cv.foto).toBeUndefined()
    expect(contenidoCv(candidato, '', { conFoto: true }).foto).toBe(candidato.foto)
  })
})

describe('hoja de vida', () => {
  it('nunca incluye cédula ni fecha de nacimiento y omite secciones vacías o desmarcadas', () => {
    const candidato = semilla('cand-01')
    const texto = JSON.stringify(contenidoCv(candidato, 'a@demo.ec'))
    expect(texto).toContain('React (Intermedio)')
    expect(texto).not.toContain(candidato.cedula)
    expect(texto).not.toContain('18/04/2003')
    expect(contenidoCv(candidato, '', { secciones: ['perfil'] }).secciones).toHaveLength(1)
    const vacio = contenidoCv(semilla('cand-03'), '').secciones.map((s) => s.id)
    expect(vacio).toEqual(['formacion'])
  })

  it('traduce los títulos al inglés', () => {
    const cv = contenidoCv(semilla('cand-01'), '', { idioma: 'en' })
    expect(cv.secciones.map((s) => s.titulo)).toContain('Skills')
  })

  it('crea un nombre de archivo sin tildes', () => {
    expect(nombreArchivoCv({ nombres: 'José Ñ.', apellidos: "O'Brien" })).toBe(
      'HV_Jose_N_O_Brien.pdf',
    )
  })

  it('genera un PDF y agrega páginas si el contenido no cabe', async () => {
    const candidato = semilla('cand-01')
    const una = await generarPdf(contenidoCv(candidato, 'a@demo.ec'))
    expect(una.paginas).toBe(1)
    expect(una.blob.type).toBe('application/pdf')
    const base = candidato.experiencia[0]
    if (!base) throw new Error('Falta la experiencia')
    candidato.experiencia = Array.from({ length: 30 }, (_, i) => ({ ...base, id: `e${i}` }))
    expect((await generarPdf(contenidoCv(candidato, 'a@demo.ec'))).paginas).toBeGreaterThan(1)
  })

  it('conserva tildes y quita símbolos que la fuente del PDF no tiene', () => {
    expect(textoPdf('Diseñó 🚀 – ágil')).toBe('Diseñó  – ágil')
  })
})

describe('pantallas', () => {
  it('C1 muestra estados vacíos a un candidato nuevo', async () => {
    abrir(PATHS.candidato.inicio, 'usr-cand-03')
    expect(await screen.findByText('Aún no has postulado')).toBeInTheDocument()
    expect(screen.getByText('Tu perfil está al 20 %')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Completar perfil' })).toBeInTheDocument()
  })

  it('C1 guarda una vacante con el corazón y la lista', async () => {
    abrir(PATHS.candidato.inicio, 'usr-cand-03')
    const [corazon] = await screen.findAllByRole('button', { name: /^Guardar / })
    if (!corazon) throw new Error('Falta el corazón')
    expect(corazon).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(corazon)
    expect(corazon).toHaveAttribute('aria-pressed', 'true')
    await waitFor(async () =>
      expect((await candidatosRepo.get('cand-03'))?.vacantesGuardadas).toHaveLength(1),
    )
    await pulsar('Ver guardadas')
    expect(screen.getByRole('dialog', { name: 'Vacantes guardadas' })).toBeInTheDocument()
  })

  it('C2 guarda idioma, preferencia y visibilidad', async () => {
    abrir(PATHS.candidato.perfil)
    await irA(/Formación/)
    await userEvent.selectOptions(screen.getByLabelText('Idioma'), 'Inglés')
    await pulsar('Agregar idioma')
    await irA(/Preferencias/)
    await userEvent.selectOptions(screen.getByLabelText(/Modalidad/), 'Remota')
    await userEvent.click(screen.getByRole('switch', { name: /Visible para empresas/ }))
    await pulsar('Guardar cambios')
    expect(await screen.findByText('Perfil guardado')).toBeInTheDocument()
    expect(await candidatosRepo.get('cand-01')).toMatchObject({
      idiomas: [{ nombre: 'Inglés', nivel: 'B1' }],
      preferencias: { modalidad: 'Remota' },
      visibleEmpresas: false,
    })
  })

  it('C2 guarda competencias y habilidades transversales', async () => {
    abrir(PATHS.candidato.perfil)
    await irA(/Competencias/)
    await userEvent.type(screen.getByLabelText('Agregar competencia'), 'Figma{Enter}')
    await userEvent.click(
      within(screen.getByRole('group', { name: 'Nivel de Figma' })).getByLabelText('Avanzado'),
    )
    await pulsar('Liderazgo')
    await pulsar('Guardar cambios')
    expect(await screen.findByText('Perfil guardado')).toBeInTheDocument()
    const { competencias } = (await candidatosRepo.get('cand-01')) ?? semilla('cand-01')
    expect(competencias).toContainEqual({ nombre: 'Figma', nivel: 'avanzado' })
    expect(competencias.some((c) => c.nombre === 'Liderazgo')).toBe(true)
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled()
  })

  it('C2 no acepta una experiencia que termina antes de empezar', async () => {
    abrir(PATHS.candidato.perfil)
    await irA(/Experiencia/)
    await pulsar('Agregar experiencia')
    const dialogo = within(screen.getByRole('dialog'))
    await userEvent.type(dialogo.getByLabelText(/Cargo/), 'Ayudante de cátedra')
    await userEvent.type(dialogo.getByLabelText(/Empresa/), 'Demo S.A.')
    await userEvent.type(dialogo.getByLabelText(/Fecha de inicio/), '10/05/2025')
    await userEvent.type(dialogo.getByLabelText(/Fecha de fin/), '01/05/2025')
    await userEvent.click(dialogo.getByRole('button', { name: 'Agregar' }))
    expect(dialogo.getByText(/debe ser igual o posterior/)).toBeInTheDocument()
    await userEvent.clear(dialogo.getByLabelText(/Fecha de fin/))
    await userEvent.type(dialogo.getByLabelText(/Fecha de fin/), '01/06/2025')
    await userEvent.click(dialogo.getByRole('button', { name: 'Agregar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('Ayudante de cátedra')).toBeInTheDocument()
  })

  it('C2 rechaza un certificado que no es PDF y permite eliminar uno cargado', async () => {
    abrir(PATHS.candidato.perfil)
    await irA(/Certificados/)
    const campo = screen.getByLabelText(/Subir certificado/)
    const subir = userEvent.setup({ applyAccept: false })
    await subir.upload(campo, new File(['x'], 'Curso.docx', { type: 'application/msword' }))
    expect(screen.getByText(/no es un archivo PDF/)).toBeInTheDocument()
    await pulsar('Descartar Curso.docx')
    expect(screen.queryByText('Curso.docx')).not.toBeInTheDocument()
    await subir.upload(campo, new File(['x'], 'Ingles_B1.pdf', { type: 'application/pdf' }))
    expect(screen.getByDisplayValue('Ingles B1')).toBeInTheDocument()
    await pulsar('Eliminar Ingles B1')
    expect(screen.queryByDisplayValue('Ingles B1')).not.toBeInTheDocument()
  })

  it('C2 lleva al campo con error aunque esté en otra pestaña', async () => {
    abrir(PATHS.candidato.perfil)
    await irA(/Datos personales/)
    await userEvent.clear(screen.getByLabelText(/Celular/))
    await irA(/Competencias/)
    await pulsar('Guardar cambios')
    expect(screen.getByLabelText(/Celular/)).toHaveFocus()
  })

  it('C2 avisa antes de salir con cambios sin guardar', async () => {
    abrir(PATHS.candidato.perfil)
    await irA(/Competencias/)
    await pulsar('Liderazgo')
    await userEvent.click(screen.getByRole('link', { name: 'Generar hoja de vida PDF' }))
    expect(screen.getByRole('dialog', { name: '¿Salir sin guardar?' })).toBeInTheDocument()
    await pulsar('Salir sin guardar')
    expect(
      await screen.findByRole('heading', { name: 'Hoja de vida estandarizada' }),
    ).toBeInTheDocument()
  })

  it('C3 avisa si faltan secciones obligatorias y descarga el PDF', async () => {
    URL.createObjectURL = vi.fn<() => string>(() => 'blob:pdf')
    URL.revokeObjectURL = vi.fn<() => void>()
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    abrir(PATHS.candidato.hojaDeVida, 'usr-cand-03')
    expect(await screen.findByText('Faltan secciones obligatorias')).toBeInTheDocument()
    expect(screen.getByText('Competencias: agrega al menos 1.')).toBeInTheDocument()
    expect(await screen.findByText('Hoja de vida generada')).toBeInTheDocument()
    const [descargar] = screen.getAllByRole('button', { name: 'Descargar PDF' })
    if (!descargar) throw new Error('Falta el botón')
    await userEvent.click(descargar)
    expect(screen.getByText('Descarga iniciada')).toBeInTheDocument()
    expect(clic).toHaveBeenCalledOnce()
  })
})
