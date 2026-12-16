/**
 * MODELOS DE DATOS compartidos por todo el equipo (Parte 2 – Lilibeth).
 * Todas las pantallas leen y escriben estos tipos a través de los repositorios de `@/data`.
 * Si necesitas un campo nuevo, avisa a la Parte 2 para no romper las semillas ni a otras partes.
 *
 * Convención de fechas: se guardan como texto ISO 8601
 * (`"2026-12-13"` para fechas y `"2026-12-13T15:30:00.000Z"` para fecha y hora).
 * Para mostrarlas usa `formatDate` de `@/lib/format`; para validar lo que escribe la persona
 * (dd/mm/aaaa) usa `@/validation`.
 */
import type { Role } from '@/auth/types'

/** Todas las entidades tienen un identificador de texto único. */
export interface Entidad {
  id: string
}

// ---------------------------------------------------------------------------
// Usuarios y consentimientos
// ---------------------------------------------------------------------------

export type Rol = Role

export interface Usuario extends Entidad {
  correo: string
  nombre: string
  rol: Rol
  /** Hash SIMULADO de la contraseña (ver `@/auth/password`). Nunca se guarda la contraseña. */
  contrasenaHash: string
  /** F1: la cuenta se activa al verificar el correo (A4). */
  correoVerificado: boolean
  creadoEn: string
}

export type TipoConsentimiento =
  'terminos' | 'privacidad' | 'alertasVacantes' | 'compartirDatos' | 'registroEmpresa'

/** Registro de un consentimiento aceptado, con la VERSIÓN del texto (criterio 9 y LOPDP). */
export interface Consentimiento extends Entidad {
  usuarioId: string
  tipo: TipoConsentimiento
  version: string
  /** Texto exacto que la persona aceptó. */
  texto: string
  aceptadoEn: string
  /** Vacante, empresa o evento al que se refiere (p. ej. al postular). */
  referenciaId?: string
}

// ---------------------------------------------------------------------------
// Candidatos
// ---------------------------------------------------------------------------

export type TipoCandidato = 'estudiante' | 'graduado'
export type NivelCompetencia = 'basico' | 'intermedio' | 'avanzado'

export interface Competencia {
  nombre: string
  nivel: NivelCompetencia
  /** Evidencia breve: proyecto, certificado, práctica… */
  evidencia?: string
}

export interface Experiencia extends Entidad {
  cargo: string
  organizacion: string
  /** Fecha ISO `aaaa-mm-dd`. */
  inicio: string
  /** Fecha ISO `aaaa-mm-dd`; `null` si es el trabajo actual. */
  fin: string | null
  descripcion?: string
}

export interface Certificado extends Entidad {
  nombre: string
  archivoNombre: string
  tamanoBytes: number
  subidoEn: string
}

/** Niveles del Marco Común Europeo de Referencia, más "Nativo". */
export const NIVELES_IDIOMA = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'Nativo'] as const
export type NivelIdioma = (typeof NIVELES_IDIOMA)[number]

export interface Idioma {
  nombre: string
  nivel: NivelIdioma
}

export interface Bachillerato {
  titulo: string
  institucion: string
  /** "2014 – 2020" */
  periodo: string
}

/** Preferencias de búsqueda (C2): ordenan las vacantes recomendadas en C1. */
export interface PreferenciasCandidato {
  tipo?: 'Empleo' | 'Pasantía'
  modalidad?: 'Presencial' | 'Híbrida' | 'Remota'
  salarioMinimo?: number
}

export interface Candidato extends Entidad {
  usuarioId: string
  nombres: string
  apellidos: string
  cedula: string
  /** Fecha ISO `aaaa-mm-dd`. */
  fechaNacimiento: string
  celular: string
  tipo: TipoCandidato
  carrera: string
  facultad: string
  /** Solo estudiantes. */
  semestre?: number
  /** Solo graduados. */
  anioGraduacion?: number
  ciudad: string
  resumen: string
  competencias: Competencia[]
  experiencia: Experiencia[]
  certificados: Certificado[]
  // --- Opcionales, agregados por la Parte 5 (C1–C3): las semillas pueden omitirlos ---
  /** Dirección https:// del portafolio. */
  portafolio?: string
  /** Imagen reducida como data URL; solo sale en la hoja de vida si la persona lo elige. */
  foto?: string
  bachillerato?: Bachillerato
  idiomas?: Idioma[]
  preferencias?: PreferenciasCandidato
  /** `false` si ocultó su perfil a las empresas; sin valor equivale a visible. */
  visibleEmpresas?: boolean
  /** Ids de las vacantes marcadas con el corazón. */
  vacantesGuardadas?: string[]
}

/** Datos visibles en la hoja de vida estandarizada. */
export type PerfilHojaDeVida = Pick<
  Candidato,
  | 'id'
  | 'nombres'
  | 'apellidos'
  | 'celular'
  | 'tipo'
  | 'carrera'
  | 'facultad'
  | 'semestre'
  | 'anioGraduacion'
  | 'ciudad'
  | 'resumen'
  | 'competencias'
  | 'experiencia'
  | 'bachillerato'
  | 'idiomas'
  | 'portafolio'
  | 'foto'
> & { certificados: Pick<Certificado, 'nombre'>[] }

// ---------------------------------------------------------------------------
// Empresas
// ---------------------------------------------------------------------------

export const ESTADOS_EMPRESA = ['Pendiente', 'Aprobada', 'Rechazada'] as const
export type EstadoEmpresa = (typeof ESTADOS_EMPRESA)[number]

export type TipoDocumentoEmpresa = 'ruc' | 'nombramiento' | 'logo'

export interface DocumentoEmpresa {
  tipo: TipoDocumentoEmpresa
  archivoNombre: string
  tamanoBytes: number
}

export interface Empresa extends Entidad {
  usuarioId: string
  razonSocial: string
  nombreComercial: string
  ruc: string
  sector: string
  sitioWeb: string
  ciudad: string
  contactoNombre: string
  contactoCorreo: string
  contactoCelular: string
  estado: EstadoEmpresa
  /** Fecha y hora en que envió la solicitud de verificación (inicia el plazo de 48 h laborables). */
  fechaEnvio: string
  /** Fecha y hora de la última decisión del administrador. */
  fechaRevision?: string
  /** Obligatorio cuando el estado es "Rechazada". */
  motivoRechazo?: string
  /** D2: distingue una solicitud de correcciones sin cambiar los estados de B2. */
  devueltaParaCambios?: boolean
  documentos: DocumentoEmpresa[]
}

// ---------------------------------------------------------------------------
// Vacantes y postulaciones
// ---------------------------------------------------------------------------

export const ESTADOS_VACANTE = [
  'Borrador',
  'EnModeracion',
  'Publicada',
  'Rechazada',
  'Cerrada',
] as const
export type EstadoVacante = (typeof ESTADOS_VACANTE)[number]

export const ESTADO_VACANTE_LABELS: Record<EstadoVacante, string> = {
  Borrador: 'Borrador',
  EnModeracion: 'En moderación',
  Publicada: 'Publicada',
  Rechazada: 'Rechazada',
  Cerrada: 'Cerrada',
}

export type Modalidad = 'Presencial' | 'Híbrida' | 'Remota'
export type TipoVacante = 'Empleo' | 'Pasantía'

export interface CompetenciaRequerida {
  nombre: string
  nivel: NivelCompetencia
}

export interface Vacante extends Entidad {
  empresaId: string
  titulo: string
  area: string
  modalidad: Modalidad
  ubicacion: string
  tipo: TipoVacante
  descripcion: string
  /** Base para calcular la afinidad (Parte 7). Nunca incluir atributos protegidos. */
  competenciasRequeridas: CompetenciaRequerida[]
  requisitos: string[]
  /** Salario mensual en USD; `null` si no se informa (p. ej. pasantías no remuneradas). */
  salario: number | null
  /** B3: tope del rango salarial en USD (opcional). Si existe, `salario` es el mínimo. */
  salarioMaximo?: number | null
  /** Fechas ISO `aaaa-mm-dd`. */
  fechaPublicacion: string
  fechaCierre: string
  estado: EstadoVacante
  motivoRechazo?: string
  devueltaParaCambios?: boolean
  /** D3: contenido marcado como inapropiado por el administrador. */
  marcadaInapropiada?: boolean
  creadaEn: string
}

export const ESTADOS_POSTULACION = [
  'Recibida',
  'EnRevision',
  'Entrevista',
  'Seleccionada',
  'Descartada',
  'Retirada',
] as const
export type EstadoPostulacion = (typeof ESTADOS_POSTULACION)[number]

export const ESTADO_POSTULACION_LABELS: Record<EstadoPostulacion, string> = {
  Recibida: 'Recibida',
  EnRevision: 'En revisión',
  Entrevista: 'Entrevista',
  Seleccionada: 'Seleccionada',
  Descartada: 'Descartada',
  Retirada: 'Retirada',
}

export interface CambioEstadoPostulacion {
  estado: EstadoPostulacion
  fecha: string
  /** Motivo del descarte, nota de la entrevista, etc. */
  nota?: string
}

export interface Postulacion extends Entidad {
  vacanteId: string
  candidatoId: string
  estado: EstadoPostulacion
  fechaPostulacion: string
  /** Línea de tiempo para C7 y B4; el último elemento coincide con `estado`. */
  historial: CambioEstadoPostulacion[]
  /** Consentimiento "compartirDatos" aceptado al postular (C6). */
  consentimientoId: string
  /** Copia compartida al postular. Las postulaciones anteriores pueden no tenerla. */
  hojaDeVida?: { perfil: PerfilHojaDeVida; correo: string }
  mensaje?: string
  motivoDescarte?: string
}

// ---------------------------------------------------------------------------
// Ferias y eventos (funcionalidad adicional, Parte 4)
// ---------------------------------------------------------------------------

export type TipoEvento = 'Feria' | 'Taller' | 'Charla'

export interface Evento extends Entidad {
  titulo: string
  tipo: TipoEvento
  descripcion: string
  /** Fecha y hora ISO de inicio y fin. */
  inicio: string
  fin: string
  lugar: string
  modalidad: Modalidad
  cupos: number
  organizador: string
}

export type EstadoInscripcion = 'Activa' | 'Cancelada'

export interface Inscripcion extends Entidad {
  eventoId: string
  usuarioId: string
  estado: EstadoInscripcion
  fecha: string
}
