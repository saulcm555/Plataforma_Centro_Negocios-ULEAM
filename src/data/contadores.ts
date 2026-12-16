import { candidatosRepo, postulacionesRepo } from './repositories'
import type { EstadoPostulacion } from './types'

/** Estados en los que una postulación sigue en curso (ni descartada ni retirada). */
export const ESTADOS_POSTULACION_ACTIVOS: readonly EstadoPostulacion[] = [
  'Recibida',
  'EnRevision',
  'Entrevista',
]

/** Postulaciones en curso del candidato con esa cuenta (0 si no tiene perfil de candidato). */
export async function contarPostulacionesActivas(usuarioId: string): Promise<number> {
  const candidato = await candidatosRepo.find((c) => c.usuarioId === usuarioId)
  if (!candidato) return 0
  const propias = await postulacionesRepo.list(
    (p) => p.candidatoId === candidato.id && ESTADOS_POSTULACION_ACTIVOS.includes(p.estado),
  )
  return propias.length
}
