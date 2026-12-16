/** Reglas del ATS (B4): cambios de estado permitidos, historial y exportación. */
import {
  candidatosRepo,
  ESTADO_POSTULACION_LABELS,
  ESTADOS_POSTULACION,
  postulacionesRepo,
  RepositoryError,
  usuariosRepo,
  vacantesRepo,
  type CambiosRegistro,
  type Candidato,
  type EstadoPostulacion,
  type Postulacion,
  type Vacante,
} from '@/data'
import { evaluarAfinidad } from '@/data/afinidad'
import { formatDate } from '@/lib/format'
import type { BadgeTone } from '@/ui'
import { empresaDeUsuario } from './vacantesEmpresa'

export interface Postulante {
  postulacion: Postulacion
  vacante: Vacante
  candidato: Candidato
  nombre: string
  correo: string
  /** Porcentaje orientativo; `null` si la vacante no pide competencias. */
  afinidad: number | null
}

export function calcularAfinidad(
  candidato: Pick<Candidato, 'competencias'>,
  vacante: Pick<Vacante, 'competenciasRequeridas'>,
): number | null {
  return evaluarAfinidad(candidato.competencias, vacante.competenciasRequeridas).porcentaje
}

export function tonoAfinidad(afinidad: number): BadgeTone {
  if (afinidad >= 70) return 'success'
  return afinidad >= 40 ? 'warning' : 'neutral'
}

/** "Hoy", "Ayer" o "dd/mm" para las tarjetas del tablero. */
export function fechaCorta(iso: string, hoy: Date = new Date()): string {
  const fecha = new Date(iso)
  const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const dias = Math.round((dia(hoy) - dia(fecha)) / 86_400_000)
  if (dias === 0) return 'Hoy'
  if (dias === 1) return 'Ayer'
  return formatDate(fecha).slice(0, 5)
}

/** "Ing. en Software · 8.º sem." o "Comercio Exterior · Graduado/a". */
export function perfilCorto(candidato: Candidato): string {
  const situacion =
    candidato.tipo === 'graduado'
      ? 'Graduado/a'
      : candidato.semestre
        ? `${candidato.semestre}.º sem.`
        : 'Estudiante'
  return `${candidato.carrera} · ${situacion}`
}

export const TONO_POSTULACION: Record<EstadoPostulacion, BadgeTone> = {
  Recibida: 'neutral',
  EnRevision: 'info',
  Entrevista: 'warning',
  Seleccionada: 'success',
  Descartada: 'danger',
  Retirada: 'neutral',
}

/** «Retirada» la decide solo la persona candidata (C7): la empresa no la asigna ni la deshace. */
const ESTADOS_DE_LA_EMPRESA = ESTADOS_POSTULACION.filter((estado) => estado !== 'Retirada')

/** Cualquier otra etapa que gestiona la empresa, hacia adelante o hacia atrás. */
function otrasEtapas(origen: EstadoPostulacion): readonly EstadoPostulacion[] {
  return ESTADOS_DE_LA_EMPRESA.filter((destino) => destino !== origen)
}

/**
 * A qué estados puede pasar la empresa desde cada uno. Puede corregir el proceso en ambos
 * sentidos (p. ej. de «Entrevista» de vuelta a «En revisión»); una postulación retirada no
 * tiene salida.
 */
export const TRANSICIONES: Record<EstadoPostulacion, readonly EstadoPostulacion[]> = {
  Recibida: otrasEtapas('Recibida'),
  EnRevision: otrasEtapas('EnRevision'),
  Entrevista: otrasEtapas('Entrevista'),
  Seleccionada: otrasEtapas('Seleccionada'),
  Descartada: otrasEtapas('Descartada'),
  Retirada: [],
}

/** Calcula los cambios de una postulación; lanza `RepositoryError` si no se permiten. */
export function prepararCambio(
  postulacion: Postulacion,
  estado: EstadoPostulacion,
  nota: string,
  ahora: Date = new Date(),
): CambiosRegistro<Postulacion> {
  const texto = nota.trim()
  if (!TRANSICIONES[postulacion.estado].includes(estado)) {
    throw new RepositoryError(
      `La postulación está en «${ESTADO_POSTULACION_LABELS[postulacion.estado]}» y no puede pasar a «${ESTADO_POSTULACION_LABELS[estado]}». Cierra esta ventana y revisa el tablero.`,
    )
  }
  if (estado === 'Descartada' && !texto) {
    throw new RepositoryError('Escribe el motivo del descarte.')
  }
  return {
    estado,
    motivoDescarte: estado === 'Descartada' ? texto : undefined,
    historial: [
      ...postulacion.historial,
      { estado, fecha: ahora.toISOString(), ...(texto ? { nota: texto } : {}) },
    ],
  }
}

/** Valida sobre el estado vigente, por si la persona retiró su postulación. */
export async function cambiarEstado(
  id: string,
  estado: EstadoPostulacion,
  nota: string,
): Promise<Postulacion> {
  return postulacionesRepo.update(id, (actual) => prepararCambio(actual, estado, nota))
}

/** Vacantes de la empresa y quienes postularon, de la postulación más reciente a la más antigua. */
export async function cargarPostulantes(
  usuarioId: string,
): Promise<{ vacantes: Vacante[]; postulantes: Postulante[] }> {
  const empresa = await empresaDeUsuario(usuarioId)
  if (!empresa) return { vacantes: [], postulantes: [] }
  const [vacantes, postulaciones, candidatos, usuarios] = await Promise.all([
    vacantesRepo.list((v) => v.empresaId === empresa.id),
    postulacionesRepo.list(),
    candidatosRepo.list(),
    usuariosRepo.list(),
  ])
  const postulantes = postulaciones
    .flatMap((postulacion) => {
      const vacante = vacantes.find((v) => v.id === postulacion.vacanteId)
      const candidato = candidatos.find((c) => c.id === postulacion.candidatoId)
      if (!vacante || !candidato) return []
      const nombre = `${candidato.nombres} ${candidato.apellidos}`
      const correo = usuarios.find((u) => u.id === candidato.usuarioId)?.correo ?? ''
      const afinidad = calcularAfinidad(postulacion.hojaDeVida?.perfil ?? candidato, vacante)
      return [{ postulacion, vacante, candidato, nombre, correo, afinidad }]
    })
    .toSorted((a, b) =>
      b.postulacion.fechaPostulacion.localeCompare(a.postulacion.fechaPostulacion),
    )
  return { vacantes, postulantes }
}

/** Celda CSV entre comillas; el apóstrofo evita que Excel ejecute el texto como fórmula. */
function celda(valor: string): string {
  const seguro = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor
  return `"${seguro.replaceAll('"', '""')}"`
}

/** Lista en CSV con ";" y BOM, para que Excel en español separe columnas y lea las tildes. */
export function aCsv(postulantes: readonly Postulante[]): string {
  const filas = postulantes.map(({ postulacion, vacante, candidato, nombre, afinidad }) => [
    nombre,
    candidato.tipo === 'graduado' ? 'Graduado' : 'Estudiante',
    candidato.carrera,
    vacante.titulo,
    afinidad === null ? '' : `${afinidad} %`,
    ESTADO_POSTULACION_LABELS[postulacion.estado],
    formatDate(new Date(postulacion.fechaPostulacion)),
    postulacion.motivoDescarte ?? '',
  ])
  const encabezado = [
    'Candidato',
    'Tipo',
    'Carrera',
    'Vacante',
    'Afinidad orientativa',
    'Estado',
    'Fecha de postulación',
    'Motivo de descarte',
  ]
  return '﻿' + [encabezado, ...filas].map((f) => f.map(celda).join(';')).join('\r\n')
}

export function descargarCsv(postulantes: readonly Postulante[]): void {
  const url = URL.createObjectURL(new Blob([aCsv(postulantes)], { type: 'text/csv;charset=utf-8' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = 'postulantes.csv'
  enlace.click()
  URL.revokeObjectURL(url)
}
