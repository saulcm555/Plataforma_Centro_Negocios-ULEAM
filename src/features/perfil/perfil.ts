/** Lógica de la Parte 5 (F3): progreso del perfil, reglas del formulario y contenido de la hoja de vida. */
import {
  candidatosRepo,
  empresasRepo,
  eventosRepo,
  inscripcionesRepo,
  postulacionesRepo,
  RepositoryError,
  vacantesRepo,
  type Candidato,
  type Competencia,
  type NivelCompetencia,
} from '@/data'
import { calcularAfinidad } from '@/features/vacantes-empresa/ats'
import { mostrarFecha, NIVEL_LABELS } from '@/features/vacantes-empresa/vacantesEmpresa'
import { formatDate } from '@/lib/format'
import { aFechaIso, validar, type ReglasFormulario } from '@/validation'

export const NIVELES: readonly NivelCompetencia[] = ['basico', 'intermedio', 'avanzado']

/** Habilidades transversales de C2: se guardan como competencias, pero se eligen con chips. */
export const TRANSVERSALES = [
  'Trabajo en equipo',
  'Comunicación efectiva',
  'Resolución de problemas',
  'Liderazgo',
  'Pensamiento crítico',
  'Adaptabilidad',
] as const

const mismo = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export function esTransversal(nombre: string): boolean {
  return TRANSVERSALES.some((t) => mismo(t, nombre))
}

export async function candidatoDeUsuario(usuarioId: string): Promise<Candidato> {
  const candidato = await candidatosRepo.find((c) => c.usuarioId === usuarioId)
  if (!candidato) {
    throw new RepositoryError('No encontramos tu perfil. Cierra sesión y vuelve a ingresar.')
  }
  return candidato
}

/** Agrega una competencia sin repetirla y con la misma escritura que la sugerencia. */
export function agregarCompetencia(
  lista: readonly Competencia[],
  escrito: string,
  sugerencias: readonly string[],
): { error: string } | { lista: Competencia[] } {
  const error = validar.requerido(escrito, 'el nombre de la competencia')
  if (error) return { error }
  if (lista.some((c) => mismo(c.nombre, escrito))) {
    return { error: 'Ya tienes esta competencia en tu perfil. Cambia su nivel en la lista.' }
  }
  const nombre = [...TRANSVERSALES, ...sugerencias].find((s) => mismo(s, escrito)) ?? escrito.trim()
  return { lista: [...lista, { nombre, nivel: 'intermedio' }] }
}

// ---------------------------------------------------------------------------
// Progreso del perfil
// ---------------------------------------------------------------------------

export type TabPerfil = 'datos' | 'formacion' | 'experiencia' | 'competencias' | 'certificados'

export interface PasoPerfil {
  id: TabPerfil
  titulo: string
  /** Qué hacer para completarlo. */
  pendiente: string
  completo: boolean
  /** Sin esta sección la hoja de vida queda incompleta. */
  obligatorio: boolean
}

/** Cinco secciones con el mismo peso (20 % cada una). */
export function progresoPerfil(c: Candidato): { porcentaje: number; pasos: PasoPerfil[] } {
  const pasos: PasoPerfil[] = [
    {
      id: 'datos',
      titulo: 'Datos personales',
      pendiente: 'agrega tu ciudad, celular y resumen',
      completo: Boolean(c.ciudad && c.celular && c.resumen),
      obligatorio: true,
    },
    {
      id: 'formacion',
      titulo: 'Formación académica',
      pendiente: `indica tu facultad y ${c.tipo === 'graduado' ? 'año de graduación' : 'semestre'}`,
      completo: Boolean(
        c.carrera && c.facultad && (c.tipo === 'graduado' ? c.anioGraduacion : c.semestre),
      ),
      obligatorio: true,
    },
    {
      id: 'experiencia',
      titulo: 'Experiencia y prácticas',
      pendiente: 'agrega al menos 1',
      completo: c.experiencia.length > 0,
      obligatorio: false,
    },
    {
      id: 'competencias',
      titulo: 'Competencias',
      pendiente: 'agrega al menos 1',
      completo: c.competencias.length > 0,
      obligatorio: true,
    },
    {
      id: 'certificados',
      titulo: 'Certificados',
      pendiente: 'sube al menos 1',
      completo: c.certificados.length > 0,
      obligatorio: false,
    },
  ]
  return { porcentaje: pasos.filter((p) => p.completo).length * 20, pasos }
}

// ---------------------------------------------------------------------------
// Formulario de C2
// ---------------------------------------------------------------------------

export function datosPerfil(c: Candidato) {
  return {
    celular: c.celular,
    ciudad: c.ciudad,
    resumen: c.resumen,
    tipo: c.tipo,
    carrera: c.carrera,
    facultad: c.facultad,
    semestre: c.semestre ? String(c.semestre) : '',
    anioGraduacion: c.anioGraduacion ? String(c.anioGraduacion) : '',
  }
}

export type DatosPerfil = ReturnType<typeof datosPerfil>

export const RESUMEN_MAX = 600
/** Año de creación de la ULEAM: nadie pudo graduarse antes. */
const ANIO_ULEAM = 1985

export const reglasPerfil: ReglasFormulario<DatosPerfil> = {
  celular: validar.celular,
  ciudad: (v) => validar.requerido(v, 'tu ciudad'),
  resumen: (v) =>
    v.length > RESUMEN_MAX
      ? `El resumen puede tener máximo ${RESUMEN_MAX} caracteres; tiene ${v.length}.`
      : null,
  carrera: (v) => validar.requerido(v, 'tu carrera'),
  facultad: (v) => validar.requerido(v, 'tu facultad'),
  semestre: (v, datos) =>
    datos.tipo === 'graduado' || /^([1-9]|10)$/.test(v.trim())
      ? null
      : 'Escribe tu semestre con un número del 1 al 10.',
  anioGraduacion: (v, datos) => {
    if (datos.tipo === 'estudiante') return null
    const actual = new Date().getFullYear()
    const valido = /^\d{4}$/.test(v.trim()) && Number(v) >= ANIO_ULEAM && Number(v) <= actual
    return valido ? null : `Escribe el año con 4 dígitos, entre ${ANIO_ULEAM} y ${actual}.`
  },
}

export function tabDelCampo(campo: keyof DatosPerfil): TabPerfil {
  return campo === 'celular' || campo === 'ciudad' || campo === 'resumen' ? 'datos' : 'formacion'
}

/** Aplica el formulario sobre el candidato; solo conserva el semestre o el año según su tipo. */
export function aplicarDatos(candidato: Candidato, d: DatosPerfil): Candidato {
  const graduado = d.tipo === 'graduado'
  return {
    ...candidato,
    celular: d.celular.trim(),
    ciudad: d.ciudad.trim(),
    resumen: d.resumen.trim(),
    tipo: d.tipo,
    carrera: d.carrera.trim(),
    facultad: d.facultad.trim(),
    semestre: !graduado && d.semestre ? Number(d.semestre) : undefined,
    anioGraduacion: graduado && d.anioGraduacion ? Number(d.anioGraduacion) : undefined,
  }
}

// ---------------------------------------------------------------------------
// Hoja de vida (C3): un solo contenido para la vista previa y el PDF
// ---------------------------------------------------------------------------

export type IdiomaCv = 'es' | 'en'
export type SeccionCvId = 'perfil' | 'formacion' | 'experiencia' | 'competencias' | 'certificados'

export const SECCIONES_CV: readonly { id: SeccionCvId; label: string }[] = [
  { id: 'perfil', label: 'Perfil profesional' },
  { id: 'formacion', label: 'Formación académica' },
  { id: 'experiencia', label: 'Experiencia y prácticas' },
  { id: 'competencias', label: 'Competencias' },
  { id: 'certificados', label: 'Certificados' },
]

const TEXTOS = {
  es: {
    encabezado: 'Hoja de vida estandarizada',
    origen: 'Bolsa de Empleo · Centro de Negocios',
    perfil: 'Perfil profesional',
    formacion: 'Formación académica',
    experiencia: 'Experiencia y prácticas',
    competencias: 'Competencias',
    certificados: 'Certificados',
    estudiante: 'Estudiante ULEAM',
    graduado: 'Graduado/a ULEAM',
    semestre: 'semestre',
    evidencias: 'Evidencias',
    actualidad: 'Actualidad',
    generado: 'Generado el',
    aviso: 'Datos ficticios · Prototipo IS-701',
    niveles: NIVEL_LABELS,
  },
  en: {
    encabezado: 'Standardized résumé',
    origen: 'Job Board · Business Center',
    perfil: 'Professional profile',
    formacion: 'Education',
    experiencia: 'Work experience',
    competencias: 'Skills',
    certificados: 'Certificates',
    estudiante: 'ULEAM student',
    graduado: 'ULEAM graduate',
    semestre: 'semester',
    evidencias: 'Evidence',
    actualidad: 'Present',
    generado: 'Generated on',
    aviso: 'Fictitious data · IS-701 prototype',
    niveles: { basico: 'Basic', intermedio: 'Intermediate', avanzado: 'Advanced' },
  },
} as const

export interface BloqueCv {
  titulo?: string
  detalle?: string
  texto?: string
}

export interface ContenidoCv {
  encabezado: string
  origen: string
  nombre: string
  profesion: string
  contacto: string[]
  secciones: { id: SeccionCvId; titulo: string; bloques: BloqueCv[] }[]
  pie: string
  aviso: string
}

export interface OpcionesCv {
  secciones?: readonly SeccionCvId[]
  idioma?: IdiomaCv
}

/**
 * Contenido de la hoja de vida. Nunca incluye cédula ni fecha de nacimiento: no hacen falta para
 * evaluar a la persona. Las secciones sin datos se omiten.
 */
export function contenidoCv(c: Candidato, correo: string, opciones: OpcionesCv = {}): ContenidoCv {
  const t = TEXTOS[opciones.idioma ?? 'es']
  const incluidas = opciones.secciones ?? SECCIONES_CV.map((s) => s.id)
  const situacion =
    c.tipo === 'graduado'
      ? [t.graduado, c.anioGraduacion].filter(Boolean).join(' ')
      : [t.estudiante, c.semestre && `${t.semestre} ${c.semestre}`].filter(Boolean).join(', ')
  const evidencias = c.competencias
    .filter((x) => x.evidencia)
    .map((x) => `${x.nombre}: ${x.evidencia}`)
  const competencias = c.competencias.map((x) =>
    esTransversal(x.nombre) ? x.nombre : `${x.nombre} (${t.niveles[x.nivel]})`,
  )

  const bloques: Record<SeccionCvId, BloqueCv[]> = {
    perfil: [{ texto: c.resumen }],
    formacion: [
      {
        titulo: c.carrera && `${c.carrera} · ULEAM`,
        detalle: [c.facultad, situacion].filter(Boolean).join(' · '),
      },
    ],
    experiencia: c.experiencia
      .toSorted((a, b) => b.inicio.localeCompare(a.inicio))
      .map((e) => ({
        titulo: `${e.cargo} · ${e.organizacion}`,
        detalle: `${mostrarFecha(e.inicio)} – ${e.fin ? mostrarFecha(e.fin) : t.actualidad}`,
        texto: e.descripcion,
      })),
    competencias: [
      { texto: competencias.join(' · ') },
      { detalle: evidencias.length > 0 ? `${t.evidencias}: ${evidencias.join('; ')}` : '' },
    ],
    certificados: [{ texto: c.certificados.map((x) => x.nombre).join(' · ') }],
  }

  return {
    encabezado: t.encabezado,
    origen: t.origen,
    nombre: `${c.nombres} ${c.apellidos}`,
    profesion: `${c.carrera} · ${situacion}`,
    contacto: [correo, c.celular, c.ciudad].filter(Boolean),
    secciones: SECCIONES_CV.filter(({ id }) => incluidas.includes(id))
      .map(({ id }) => ({
        id,
        titulo: t[id],
        bloques: bloques[id].filter((b) => b.titulo || b.detalle || b.texto),
      }))
      .filter((s) => s.bloques.length > 0),
    pie: `${t.generado} ${formatDate(new Date())}`,
    aviso: t.aviso,
  }
}

/** "HV_Maria_Fernanda_Zambrano_Vera.pdf": sin tildes ni símbolos, válido en cualquier sistema. */
export function nombreArchivoCv(c: Pick<Candidato, 'nombres' | 'apellidos'>): string {
  const limpio = `${c.nombres} ${c.apellidos}`
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
  return `HV_${limpio || 'candidato'}.pdf`
}

// ---------------------------------------------------------------------------
// Inicio del candidato (C1)
// ---------------------------------------------------------------------------

const ESTADOS_ACTIVOS = ['Recibida', 'EnRevision', 'Entrevista']

export async function cargarInicio(usuarioId: string, ahora: Date = new Date()) {
  const [candidato, todas, vacantes, empresas, eventos, inscripciones] = await Promise.all([
    candidatoDeUsuario(usuarioId),
    postulacionesRepo.list(),
    vacantesRepo.list(),
    empresasRepo.list(),
    eventosRepo.list((e) => new Date(e.fin) >= ahora),
    inscripcionesRepo.list((i) => i.usuarioId === usuarioId && i.estado === 'Activa'),
  ])
  const empresaDe = (id: string | undefined) =>
    empresas.find((e) => e.id === id)?.nombreComercial ?? 'Empresa no disponible'

  const postulaciones = todas
    .filter((p) => p.candidatoId === candidato.id)
    .map((p) => {
      const vacante = vacantes.find((v) => v.id === p.vacanteId)
      const ultimo = p.historial.at(-1)
      return {
        ...p,
        titulo: vacante?.titulo ?? 'Vacante no disponible',
        empresa: empresaDe(vacante?.empresaId),
        actualizada: ultimo?.fecha ?? p.fechaPostulacion,
        nota: ultimo?.nota,
      }
    })
    .toSorted((a, b) => b.actualizada.localeCompare(a.actualizada))

  const recomendadas = vacantes
    .filter(
      (v) =>
        v.estado === 'Publicada' &&
        v.fechaCierre >= aFechaIso(ahora) &&
        !postulaciones.some((p) => p.vacanteId === v.id),
    )
    .map((vacante) => ({
      vacante,
      empresa: empresaDe(vacante.empresaId),
      afinidad: calcularAfinidad(candidato, vacante) ?? 0,
    }))
    .filter((r) => r.afinidad > 0)
    .toSorted((a, b) => b.afinidad - a.afinidad)
    .slice(0, 2)

  const ferias = eventos
    .map((evento) => ({ evento, inscrito: inscripciones.some((i) => i.eventoId === evento.id) }))
    .toSorted((a, b) => a.evento.inicio.localeCompare(b.evento.inicio))

  return {
    candidato,
    postulaciones,
    activas: postulaciones.filter((p) => ESTADOS_ACTIVOS.includes(p.estado)).length,
    entrevistas: postulaciones.filter((p) => p.estado === 'Entrevista'),
    recomendadas,
    ferias,
  }
}
