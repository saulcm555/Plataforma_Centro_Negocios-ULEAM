/** Reglas de las vacantes de una empresa: quién publica, qué se puede editar y cómo se guarda (B3). */
import {
  candidatosRepo,
  empresasRepo,
  postulacionesRepo,
  RepositoryError,
  vacantesRepo,
  type CompetenciaRequerida,
  type Empresa,
  type EstadoVacante,
  type Modalidad,
  type NivelCompetencia,
  type TipoVacante,
  type Vacante,
} from '@/data'
import { puedePublicar as puedePublicarEmpresa } from '@/features/empresa-registro/puedePublicar'
import { formatDate, formatMoney } from '@/lib/format'
import type { BadgeTone } from '@/ui'
import { aFechaIso, parseFecha, parseMonto, validar, type ReglasFormulario } from '@/validation'

/**
 * Regla del Modelo: una empresa no publica hasta estar Aprobada. Usa la regla de la Parte 4 y
 * además le dice a TypeScript que, si devuelve `true`, la empresa existe.
 */
export function puedePublicar(empresa: Empresa | null): empresa is Empresa {
  return puedePublicarEmpresa(empresa)
}

export function empresaDeUsuario(usuarioId: string): Promise<Empresa | null> {
  return empresasRepo.find((e) => e.usuarioId === usuarioId)
}

export const TONO_VACANTE: Record<EstadoVacante, BadgeTone> = {
  Borrador: 'neutral',
  EnModeracion: 'warning',
  Publicada: 'success',
  Rechazada: 'danger',
  Cerrada: 'neutral',
}

export const NIVEL_LABELS: Record<NivelCompetencia, string> = {
  basico: 'Básico',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
}

/** Nivel con el que se agrega una competencia elegida en B3. */
export const NIVEL_POR_DEFECTO: NivelCompetencia = 'intermedio'

export const MIN_COMPETENCIAS = 3
export const MAX_COMPETENCIAS = 10
export const MAX_FUNCIONES = 2000

/** Una vacante cerrada es definitiva; las demás se corrigen y vuelven a moderación. */
export function esEditable(vacante: Vacante): boolean {
  return vacante.estado !== 'Cerrada'
}

/**
 * Se puede eliminar una vacante que nadie postuló: no hay procesos ni historial de personas
 * candidatas que perder. Con postulaciones (incluso retiradas) solo se puede cerrar.
 */
export function puedeEliminar(postulantes: number): boolean {
  return postulantes === 0
}

/** Elimina la vacante comprobando antes, con los datos vigentes, que siga sin postulaciones. */
export async function eliminarVacante(vacanteId: string): Promise<void> {
  const postulaciones = await postulacionesRepo.list((p) => p.vacanteId === vacanteId)
  if (!puedeEliminar(postulaciones.length)) {
    throw new RepositoryError(
      'Esta vacante acaba de recibir postulaciones, así que ya no se puede eliminar. Puedes cerrarla.',
    )
  }
  await vacantesRepo.remove(vacanteId)
}

/** Solo una vacante nueva o en borrador puede guardarse como borrador sin salir de su estado. */
export function admiteBorrador(vacante: Vacante | null): boolean {
  return !vacante || vacante.estado === 'Borrador'
}

/** "aaaa-mm-dd" → "dd/mm/aaaa" sin el desfase de zona horaria de `new Date('aaaa-mm-dd')`. */
export function mostrarFecha(iso: string): string {
  if (!iso) return ''
  const fecha = parseFecha(iso)
  return fecha ? formatDate(fecha) : iso
}

/** "$ 750,00 – $ 900,00 / mes", "$ 850,00 / mes" o el aviso de que no se informa. */
export function mostrarSalario({
  salario,
  salarioMaximo,
}: Pick<Vacante, 'salario' | 'salarioMaximo'>): string {
  if (salario === null) return 'Sin remuneración informada'
  if (salarioMaximo && salarioMaximo !== salario) {
    return `${formatMoney(salario)} – ${formatMoney(salarioMaximo)} / mes`
  }
  return `${formatMoney(salario)} / mes`
}

/**
 * Requisitos que B3 pide con listas. Se guardan dentro de `requisitos` como "Etiqueta: valor"
 * para no cambiar el modelo compartido, y C5 los muestra tal cual.
 */
export const REQUISITOS_GUIADOS = [
  { campo: 'formacion', etiqueta: 'Formación mínima' },
  { campo: 'carreras', etiqueta: 'Carreras afines' },
  { campo: 'experiencia', etiqueta: 'Experiencia requerida' },
  { campo: 'idiomas', etiqueta: 'Idiomas' },
] as const

type CampoGuiado = (typeof REQUISITOS_GUIADOS)[number]['campo']

// Es `type` y no `interface` porque `useForm` exige un Record<string, unknown>.
export type DatosVacante = {
  [K in CampoGuiado]: string
} & {
  titulo: string
  area: string
  tipo: TipoVacante
  modalidad: Modalidad | ''
  ubicacion: string
  competencias: CompetenciaRequerida[]
  /** Funciones del puesto: se guardan como la descripción de la vacante. */
  funciones: string
  /** Requisitos que no encajan en las listas, uno por línea. */
  otrosRequisitos: string
  salario: string
  salarioMaximo: string
  fechaPublicacion: string
  fechaCierre: string
}

function lineas(texto: string): string[] {
  return texto
    .split('\n')
    .map((linea) => linea.trim())
    .filter(Boolean)
}

/** Separa "Etiqueta: valor" de los requisitos guiados y deja el resto como texto libre. */
function leerRequisitos(requisitos: readonly string[]) {
  const guiados: Record<CampoGuiado, string> = {
    formacion: '',
    carreras: '',
    experiencia: '',
    idiomas: '',
  }
  const otros: string[] = []
  for (const linea of requisitos) {
    const guiado = REQUISITOS_GUIADOS.find((r) => linea.startsWith(`${r.etiqueta}: `))
    if (guiado) guiados[guiado.campo] = linea.slice(guiado.etiqueta.length + 2)
    else otros.push(linea)
  }
  return { guiados, otros }
}

export function aFormulario(vacante: Vacante | null): DatosVacante {
  const { guiados, otros } = leerRequisitos(vacante?.requisitos ?? [])
  return {
    ...guiados,
    titulo: vacante?.titulo ?? '',
    area: vacante?.area ?? '',
    tipo: vacante?.tipo ?? 'Empleo',
    modalidad: vacante?.modalidad ?? '',
    ubicacion: vacante?.ubicacion ?? '',
    competencias: vacante?.competenciasRequeridas ?? [],
    funciones: vacante?.descripcion ?? '',
    otrosRequisitos: otros.join('\n'),
    salario: vacante?.salario?.toFixed(2) ?? '',
    salarioMaximo: vacante?.salarioMaximo?.toFixed(2) ?? '',
    fechaPublicacion: vacante ? mostrarFecha(vacante.fechaPublicacion) : formatDate(new Date()),
    fechaCierre: vacante ? mostrarFecha(vacante.fechaCierre) : '',
  }
}

const elegir = (que: string) => (v: string) => (v ? null : `Selecciona ${que}.`)

export function reglasVacante(vacante: Vacante | null): ReglasFormulario<DatosVacante> {
  const publicacionOriginal = vacante && mostrarFecha(vacante.fechaPublicacion)
  return {
    titulo: (v) => validar.requerido(v, 'el título del puesto'),
    area: elegir('el área de la vacante'),
    modalidad: elegir('la modalidad de trabajo'),
    ubicacion: (v) => validar.requerido(v, 'la ciudad y la provincia'),
    formacion: elegir('la formación mínima'),
    carreras: elegir('las carreras afines'),
    experiencia: elegir('la experiencia requerida'),
    idiomas: elegir('los idiomas; elige «No requerido» si no aplica'),
    competencias: (v) => {
      if (v.length < MIN_COMPETENCIAS) {
        const faltan = MIN_COMPETENCIAS - v.length
        return `Selecciona al menos ${MIN_COMPETENCIAS} competencias (te ${faltan === 1 ? 'falta 1' : `faltan ${faltan}`}).`
      }
      return v.length > MAX_COMPETENCIAS
        ? `Selecciona como máximo ${MAX_COMPETENCIAS} competencias; quita ${v.length - MAX_COMPETENCIAS}.`
        : null
    },
    funciones: (v) =>
      v.trim().length > MAX_FUNCIONES
        ? `Resume las funciones en ${MAX_FUNCIONES} caracteres o menos.`
        : validar.requerido(v, 'las funciones del puesto'),
    // Solo una pasantía puede quedar sin monto (no remunerada).
    salario: (v, todos) => (v.trim() === '' && todos.tipo === 'Pasantía' ? null : validar.monto(v)),
    salarioMaximo: (v, todos) => {
      if (v.trim() === '' && todos.tipo === 'Pasantía' && todos.salario.trim() === '') return null
      const error = validar.monto(v)
      if (error) return error
      const minimo = parseMonto(todos.salario)
      const maximo = parseMonto(v)
      return minimo !== null && maximo !== null && maximo < minimo
        ? `Debe ser igual o mayor que el salario mínimo (${minimo.toFixed(2)}).`
        : null
    },
    // Al editar se acepta la fecha que ya tenía, aunque haya pasado.
    fechaPublicacion: (v) =>
      v === publicacionOriginal ? null : validar.fecha(v, { noPasada: true }),
    fechaCierre: (v, todos) => {
      const error = validar.fecha(v, { noPasada: true })
      if (error) return error
      const inicio = parseFecha(todos.fechaPublicacion)
      const fin = parseFecha(v)
      return inicio && fin && fin <= inicio
        ? `La fecha de cierre debe ser posterior a la de publicación (${todos.fechaPublicacion}).`
        : null
    },
  }
}

function fechaIso(valor: string): string {
  const fecha = parseFecha(valor)
  return fecha ? aFechaIso(fecha) : ''
}

type CamposVacante = Omit<Vacante, 'id' | 'empresaId' | 'estado' | 'creadaEn'>

/** Convierte el formulario en los campos de la vacante. Lo que aún no es válido queda vacío. */
export function aVacante(datos: DatosVacante): CamposVacante {
  const guiados = REQUISITOS_GUIADOS.filter((r) => datos[r.campo]).map(
    (r) => `${r.etiqueta}: ${datos[r.campo]}`,
  )
  const salario = parseMonto(datos.salario)
  return {
    titulo: datos.titulo.trim(),
    area: datos.area,
    tipo: datos.tipo,
    // Solo un borrador puede llegar sin modalidad, y el borrador exige el paso 1 completo.
    modalidad: datos.modalidad as Modalidad,
    ubicacion: datos.ubicacion.trim(),
    descripcion: datos.funciones.trim(),
    competenciasRequeridas: datos.competencias,
    requisitos: [...guiados, ...lineas(datos.otrosRequisitos)],
    salario,
    salarioMaximo: salario === null ? null : parseMonto(datos.salarioMaximo),
    fechaPublicacion: fechaIso(datos.fechaPublicacion),
    fechaCierre: fechaIso(datos.fechaCierre),
  }
}

function guardar(
  datos: DatosVacante,
  empresaId: string,
  vacante: Vacante | null,
  estado: 'Borrador' | 'EnModeracion',
): Promise<Vacante> {
  const campos = { ...aVacante(datos), estado }
  return vacante
    ? vacantesRepo.update(vacante.id, {
        ...campos,
        motivoRechazo: undefined,
        devueltaParaCambios: undefined,
      })
    : vacantesRepo.create({ ...campos, empresaId, creadaEn: new Date().toISOString() })
}

/** Guarda una vacante YA validada y la envía a moderación (nueva o corregida). */
export function enviarAModeracion(datos: DatosVacante, empresaId: string, vacante: Vacante | null) {
  return guardar(datos, empresaId, vacante, 'EnModeracion')
}

/** Guarda el avance sin enviarlo. Requiere el paso 1 validado. */
export function guardarBorrador(datos: DatosVacante, empresaId: string, vacante: Vacante | null) {
  return guardar(datos, empresaId, vacante, 'Borrador')
}

/** Marca o desmarca una competencia sugerida, conservando el nivel que ya tenía. */
export function alternarCompetencia(
  lista: readonly CompetenciaRequerida[],
  nombre: string,
): CompetenciaRequerida[] {
  const igual = (c: CompetenciaRequerida) => c.nombre.toLowerCase() === nombre.toLowerCase()
  return lista.some(igual)
    ? lista.filter((c) => !igual(c))
    : [...lista, { nombre, nivel: NIVEL_POR_DEFECTO }]
}

/**
 * Agrega una competencia escrita a mano, o cambia su nivel si ya estaba. Si coincide con una
 * sugerencia usa esa escritura, para que la afinidad (Parte 7) compare "react" y "React" igual.
 */
export function agregarCompetencia(
  lista: readonly CompetenciaRequerida[],
  nueva: CompetenciaRequerida,
  sugerencias: readonly string[],
): CompetenciaRequerida[] {
  const escrito = nueva.nombre.trim()
  if (!escrito) return [...lista]
  const igual = (nombre: string) => nombre.toLowerCase() === escrito.toLowerCase()
  const nombre = sugerencias.find(igual) ?? escrito
  return [...lista.filter((c) => !igual(c.nombre)), { nombre, nivel: nueva.nivel }]
}

/** Competencias que ya usan candidatos y vacantes, sin repetir y en orden alfabético. */
export async function sugerenciasDeCompetencias(): Promise<string[]> {
  const [candidatos, vacantes] = await Promise.all([candidatosRepo.list(), vacantesRepo.list()])
  const nombres = [
    ...candidatos.flatMap((c) => c.competencias),
    ...vacantes.flatMap((v) => v.competenciasRequeridas),
  ].map((c) => c.nombre)
  return [...new Set(nombres)].toSorted((a, b) => a.localeCompare(b, 'es'))
}
