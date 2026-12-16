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
  type EstadoEmpresa,
  type NivelCompetencia,
  type PerfilHojaDeVida,
  type PreferenciasCandidato,
  type Vacante,
} from '@/data'
import { calcularAfinidad } from '@/features/vacantes-empresa/ats'
import { mostrarFecha, NIVEL_LABELS } from '@/features/vacantes-empresa/vacantesEmpresa'
import { formatDate } from '@/lib/format'
import { aFechaIso, parseFecha, parseMonto, validar, type ReglasFormulario } from '@/validation'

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

export type SeccionPerfil = 'datos' | 'formacion' | 'experiencia' | 'competencias' | 'certificados'
export type TabPerfil = SeccionPerfil | 'preferencias'

export interface PasoPerfil {
  id: SeccionPerfil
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
    portafolio: c.portafolio ?? '',
    bachTitulo: c.bachillerato?.titulo ?? '',
    bachInstitucion: c.bachillerato?.institucion ?? '',
    bachPeriodo: c.bachillerato?.periodo ?? '',
    prefTipo: c.preferencias?.tipo ?? '',
    prefModalidad: c.preferencias?.modalidad ?? '',
    prefSalario: c.preferencias?.salarioMinimo?.toFixed(2) ?? '',
  }
}

export type DatosPerfil = ReturnType<typeof datosPerfil>

export const RESUMEN_MAX = 600
/** Año de creación de la ULEAM: nadie pudo graduarse antes. */
const ANIO_ULEAM = 1985

/** El bachillerato es opcional, pero si se empieza a llenar se piden sus tres datos. */
const conBachillerato = (d: DatosPerfil) =>
  Boolean(d.bachTitulo.trim() || d.bachInstitucion.trim() || d.bachPeriodo.trim())

function validarPeriodo(valor: string): string | null {
  const [, inicio, fin] = /^(\d{4})\s*[-–]\s*(\d{4})$/.exec(valor.trim()) ?? []
  if (!inicio || !fin) return 'Escribe los años de inicio y fin, por ejemplo 2014 - 2020.'
  if (Number(inicio) > Number(fin)) return 'El año de fin debe ser igual o posterior al de inicio.'
  return Number(fin) > new Date().getFullYear() ? 'El año de fin no puede ser futuro.' : null
}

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
  portafolio: (v) => (v.trim() ? validar.url(v) : null),
  bachTitulo: (v, d) =>
    conBachillerato(d) ? validar.requerido(v, 'el título de bachillerato') : null,
  bachInstitucion: (v, d) =>
    conBachillerato(d) ? validar.requerido(v, 'el nombre del colegio') : null,
  bachPeriodo: (v, d) => (conBachillerato(d) ? validarPeriodo(v) : null),
  prefSalario: (v) => (v.trim() ? validar.monto(v) : null),
}

export function tabDelCampo(campo: keyof DatosPerfil): TabPerfil {
  if (campo.startsWith('pref')) return 'preferencias'
  return ['celular', 'ciudad', 'resumen', 'portafolio'].includes(campo) ? 'datos' : 'formacion'
}

/** Aplica el formulario sobre el candidato; solo conserva el semestre o el año según su tipo. */
export function aplicarDatos(candidato: Candidato, d: DatosPerfil): Candidato {
  const graduado = d.tipo === 'graduado'
  const preferencias: PreferenciasCandidato = {
    tipo: (d.prefTipo || undefined) as PreferenciasCandidato['tipo'],
    modalidad: (d.prefModalidad || undefined) as PreferenciasCandidato['modalidad'],
    salarioMinimo: parseMonto(d.prefSalario) ?? undefined,
  }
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
    portafolio: d.portafolio.trim() || undefined,
    bachillerato: conBachillerato(d)
      ? {
          titulo: d.bachTitulo.trim(),
          institucion: d.bachInstitucion.trim(),
          periodo: d.bachPeriodo.trim().replace(/\s*[-–]\s*/, ' – '),
        }
      : undefined,
    preferencias: Object.values(preferencias).some(Boolean) ? preferencias : undefined,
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
  { id: 'certificados', label: 'Certificados e idiomas' },
]

const TEXTOS = {
  es: {
    encabezado: 'Hoja de vida estandarizada',
    origen: 'Bolsa de Empleo · Centro de Negocios',
    perfil: 'Perfil profesional',
    formacion: 'Formación académica',
    experiencia: 'Experiencia y prácticas',
    competencias: 'Competencias',
    certificados: 'Certificados e idiomas',
    estudiante: 'Estudiante ULEAM',
    graduado: 'Graduado/a ULEAM',
    semestre: 'semestre',
    evidencias: 'Evidencias',
    tecnicas: 'Técnicas',
    transversales: 'Transversales',
    certificadosEtiqueta: 'Certificados',
    idiomas: 'Idiomas',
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
    certificados: 'Certificates and languages',
    estudiante: 'ULEAM student',
    graduado: 'ULEAM graduate',
    semestre: 'semester',
    evidencias: 'Evidence',
    tecnicas: 'Technical',
    transversales: 'Soft skills',
    certificadosEtiqueta: 'Certificates',
    idiomas: 'Languages',
    actualidad: 'Present',
    generado: 'Generated on',
    aviso: 'Fictitious data · IS-701 prototype',
    niveles: { basico: 'Basic', intermedio: 'Intermediate', avanzado: 'Advanced' },
  },
} as const

/**
 * Una entrada de la hoja de vida. Diseño (C3): «titulo» en negrita con «fecha» a la derecha,
 * «detalle» en gris, «texto» como párrafo, «puntos» como viñetas y «etiqueta: texto» para listas.
 */
export interface BloqueCv {
  titulo?: string
  fecha?: string
  detalle?: string
  etiqueta?: string
  texto?: string
  puntos?: string[]
}

export interface ContenidoCv {
  encabezado: string
  origen: string
  nombre: string
  profesion: string
  ubicacion: string
  /** Teléfono, correo y portafolio: van en una sola línea separados por «|». */
  contacto: string[]
  /** Solo si la persona eligió incluirla. */
  foto?: string
  secciones: { id: SeccionCvId; titulo: string; bloques: BloqueCv[] }[]
  pie: string
  aviso: string
}

export interface OpcionesCv {
  secciones?: readonly SeccionCvId[]
  idioma?: IdiomaCv
  conFoto?: boolean
}

/**
 * Contenido de la hoja de vida. Nunca incluye cédula ni fecha de nacimiento: no hacen falta para
 * evaluar a la persona. Las secciones sin datos se omiten.
 */
export function contenidoCv(
  c: PerfilHojaDeVida,
  correo: string,
  opciones: OpcionesCv = {},
): ContenidoCv {
  const t = TEXTOS[opciones.idioma ?? 'es']
  const incluidas = opciones.secciones ?? SECCIONES_CV.map((s) => s.id)
  const situacion =
    c.tipo === 'graduado'
      ? [t.graduado, c.anioGraduacion].filter(Boolean).join(' ')
      : [t.estudiante, c.semestre && `${t.semestre} ${c.semestre}`].filter(Boolean).join(', ')
  const evidencias = c.competencias
    .filter((x) => x.evidencia)
    .map((x) => `${x.nombre}: ${x.evidencia}`)
  const tecnicas = c.competencias
    .filter((x) => !esTransversal(x.nombre))
    .map((x) => `${x.nombre} (${t.niveles[x.nivel]})`)
  const transversales = c.competencias.filter((x) => esTransversal(x.nombre)).map((x) => x.nombre)
  const lista = (etiqueta: string, valores: readonly string[]): BloqueCv => ({
    etiqueta,
    texto: valores.join(', '),
  })

  const bloques: Record<SeccionCvId, BloqueCv[]> = {
    perfil: [{ texto: c.resumen }],
    formacion: [
      {
        titulo: c.carrera && `${c.carrera} | ULEAM`,
        detalle: [c.facultad, situacion].filter(Boolean).join(' · '),
      },
      {
        titulo: c.bachillerato && `${c.bachillerato.titulo} | ${c.bachillerato.institucion}`,
        fecha: c.bachillerato?.periodo,
      },
    ],
    experiencia: c.experiencia
      .toSorted((a, b) => b.inicio.localeCompare(a.inicio))
      .map((e) => ({
        titulo: `${e.cargo} | ${e.organizacion}`,
        fecha: `${mostrarFecha(e.inicio)} – ${e.fin ? mostrarFecha(e.fin) : t.actualidad}`,
        puntos: (e.descripcion ?? '')
          .split('\n')
          .map((linea) => linea.trim())
          .filter(Boolean),
      })),
    competencias: [
      lista(t.tecnicas, tecnicas),
      lista(t.transversales, transversales),
      { etiqueta: t.evidencias, texto: evidencias.join('; ') },
    ],
    certificados: [
      lista(
        t.certificadosEtiqueta,
        c.certificados.map((x) => x.nombre),
      ),
      lista(
        t.idiomas,
        (c.idiomas ?? []).map((x) => `${x.nombre} (${x.nivel})`),
      ),
    ],
  }

  return {
    encabezado: t.encabezado,
    origen: t.origen,
    nombre: `${c.nombres} ${c.apellidos}`,
    profesion: [c.carrera, situacion].filter(Boolean).join(' · '),
    ubicacion: c.ciudad,
    contacto: [c.celular, correo, c.portafolio ?? ''].filter(Boolean),
    foto: opciones.conFoto ? c.foto : undefined,
    secciones: SECCIONES_CV.filter(({ id }) => incluidas.includes(id))
      .map(({ id }) => ({
        id,
        titulo: t[id],
        bloques: bloques[id].filter((b) => b.titulo || b.detalle || b.texto || b.puntos?.length),
      }))
      .filter((s) => s.bloques.length > 0),
    pie: `${t.encabezado} ULEAM · ${t.generado} ${formatDate(new Date())} · ${codigoCv(c.id)}`,
    aviso: t.aviso,
  }
}

/**
 * Código de verificación SIMULADO: es estable para cada persona, pero ningún servidor lo comprueba.
 */
export function codigoCv(candidatoId: string): string {
  let numero = 0
  for (const letra of candidatoId) numero = (numero * 31 + letra.charCodeAt(0)) % 1_000_000
  return `HV-${new Date().getFullYear()}-${String(numero).padStart(6, '0')}`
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

export interface CitaEntrevista {
  fecha: Date
  hora?: string
  modalidad?: string
}

/**
 * Lee la cita de la nota que deja la empresa al pasar a "Entrevista", por ejemplo
 * "Entrevista presencial el 17/12/2026 a las 10:00." (el ATS no tiene un campo de fecha).
 */
export function leerCita(nota: string | undefined): CitaEntrevista | null {
  const fecha = parseFecha(/\d{2}\/\d{2}\/\d{4}/.exec(nota ?? '')?.[0] ?? '')
  if (!fecha) return null
  return {
    fecha,
    hora: /\b\d{1,2}:\d{2}\b/.exec(nota ?? '')?.[0],
    modalidad: /virtual|presencial/i.exec(nota ?? '')?.[0].toLowerCase(),
  }
}

function cumplePreferencias(v: Vacante, p: PreferenciasCandidato = {}): boolean {
  const tope = v.salarioMaximo ?? v.salario
  return (
    (!p.tipo || v.tipo === p.tipo) &&
    (!p.modalidad || v.modalidad === p.modalidad) &&
    (!p.salarioMinimo || (tope !== null && tope >= p.salarioMinimo))
  )
}

/** "hoy", "ayer" o "hace 4 días". */
export function haceDias(iso: string, hoy: Date = new Date()): string {
  const fecha = parseFecha(iso.slice(0, 10)) ?? hoy
  const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const dias = Math.max(0, Math.round((inicioHoy.getTime() - fecha.getTime()) / 86_400_000))
  if (dias === 0) return 'hoy'
  return dias === 1 ? 'ayer' : `hace ${dias} días`
}

export interface VacanteInicio {
  vacante: Vacante
  empresa: string
  estadoEmpresa: EstadoEmpresa | undefined
  afinidad: number
}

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

  const vigentes: VacanteInicio[] = vacantes
    .filter((v) => v.estado === 'Publicada' && v.fechaCierre >= aFechaIso(ahora))
    .map((vacante) => ({
      vacante,
      empresa: empresaDe(vacante.empresaId),
      estadoEmpresa: empresas.find((e) => e.id === vacante.empresaId)?.estado,
      afinidad: calcularAfinidad(candidato, vacante) ?? 0,
    }))

  // Primero las más afines; si no hay suficientes, se completa con las más recientes.
  const recomendadas = vigentes
    .filter(
      ({ vacante }) =>
        !postulaciones.some((p) => p.vacanteId === vacante.id) &&
        cumplePreferencias(vacante, candidato.preferencias),
    )
    .toSorted(
      (a, b) =>
        b.afinidad - a.afinidad ||
        b.vacante.fechaPublicacion.localeCompare(a.vacante.fechaPublicacion),
    )
    .slice(0, 2)

  const entrevistas = postulaciones
    .filter((p) => p.estado === 'Entrevista')
    .map((p) => ({ ...p, cita: leerCita(p.nota) }))
  const proxima = entrevistas
    .flatMap((p) => (p.cita && aFechaIso(p.cita.fecha) >= aFechaIso(ahora) ? [p] : []))
    .toSorted((a, b) => (a.cita?.fecha.getTime() ?? 0) - (b.cita?.fecha.getTime() ?? 0))[0]

  const ferias = eventos
    .map((evento) => ({ evento, inscrito: inscripciones.some((i) => i.eventoId === evento.id) }))
    .toSorted((a, b) => a.evento.inicio.localeCompare(b.evento.inicio))

  return {
    candidato,
    postulaciones,
    activas: postulaciones.filter((p) => ESTADOS_ACTIVOS.includes(p.estado)).length,
    entrevistas,
    proxima,
    vigentes,
    /** Fecha ISO dentro de 7 días, para avisar qué vacantes cierran pronto. */
    enUnaSemana: aFechaIso(new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 7)),
    recomendadas,
    ferias,
  }
}
