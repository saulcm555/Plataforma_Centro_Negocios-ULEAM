import {
  empresasRepo,
  postulacionesRepo,
  RepositoryError,
  vacantesRepo,
  type Postulacion,
} from '@/data'
import { cargarCatalogo } from './catalogo'

export function puedeRetirar(postulacion: Postulacion): boolean {
  return ['Recibida', 'EnRevision', 'Entrevista'].includes(postulacion.estado)
}

export async function retirarPostulacion(id: string, candidatoId: string) {
  return postulacionesRepo.update(id, (actual) => {
    if (actual.candidatoId !== candidatoId || !puedeRetirar(actual)) {
      throw new RepositoryError('La postulación ya no se puede retirar. Revisa su estado actual.')
    }
    return {
      estado: 'Retirada',
      historial: [...actual.historial, { estado: 'Retirada', fecha: new Date().toISOString() }],
    }
  })
}

export async function cargarSeguimiento(usuarioId: string) {
  const catalogo = await cargarCatalogo(usuarioId)
  if (!catalogo.candidato) return { ...catalogo, postulaciones: [] }

  const candidatoId = catalogo.candidato.id
  const postulaciones = await postulacionesRepo.list((p) => p.candidatoId === candidatoId)
  const filas = await Promise.all(
    postulaciones
      .toSorted((a, b) => b.fechaPostulacion.localeCompare(a.fechaPostulacion))
      .map(async (postulacion) => {
        const vacante = await vacantesRepo.get(postulacion.vacanteId)
        const visible =
          vacante &&
          !vacante.marcadaInapropiada &&
          (vacante.estado === 'Publicada' || vacante.estado === 'Cerrada')
        const empresa = visible ? await empresasRepo.get(vacante.empresaId) : null
        return { postulacion, vacante: visible ? vacante : null, empresa }
      }),
  )
  return { ...catalogo, postulaciones: filas }
}

export type FilaPostulacion = Awaited<ReturnType<typeof cargarSeguimiento>>['postulaciones'][number]
