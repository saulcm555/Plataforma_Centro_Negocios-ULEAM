import { empresasRepo, vacantesRepo, type Vacante } from '@/data'
import { puedePublicar } from '../empresa-registro/puedePublicar'
import { hoyLocal } from '../vacantes-candidato/catalogo'

export async function cargarModeracion() {
  const [empresas, vacantes] = await Promise.all([empresasRepo.list(), vacantesRepo.list()])
  return { empresas: new Map(empresas.map((e) => [e.id, e])), vacantes }
}

// Aviso orientativo para revisión humana. No cambia el estado ni marca automáticamente.
export function requiereRevision(texto: string) {
  return /\b(edad|sexo|estado civil|buena presencia|fotograf[ií]a|solo (mujeres|hombres)|[0-9]+ a [0-9]+ años de edad)\b/i.test(
    texto,
  )
}
export type Accion = 'Aprobar' | 'Rechazar' | 'Devolver para cambios' | 'Marcar' | 'Desmarcar'

export async function moderar(v: Vacante, accion: Accion, motivo = '') {
  const detalle = motivo.trim()
  if ((accion === 'Rechazar' || accion === 'Devolver para cambios') && !detalle)
    throw new Error('Escribe un mensaje para la empresa.')
  if (accion === 'Aprobar' && !puedePublicar(await empresasRepo.get(v.empresaId)))
    throw new Error('Solo una empresa aprobada puede publicar vacantes.')
  return vacantesRepo.update(v.id, (actual) => {
    if (
      actual.estado !== 'EnModeracion' ||
      actual.empresaId !== v.empresaId ||
      actual.marcadaInapropiada !== v.marcadaInapropiada ||
      actual.descripcion !== v.descripcion ||
      actual.titulo !== v.titulo ||
      JSON.stringify(actual.requisitos) !== JSON.stringify(v.requisitos)
    )
      throw new Error('Esta vacante cambió. Vuelve a revisarla antes de continuar.')
    if (accion === 'Marcar' || accion === 'Desmarcar')
      return { marcadaInapropiada: accion === 'Marcar' }
    if (accion === 'Aprobar') {
      if (actual.marcadaInapropiada)
        throw new Error('Revisa la marca de contenido inapropiado antes de aprobar.')
      if (actual.fechaCierre < hoyLocal())
        throw new Error('La fecha de cierre ya pasó. Solicita una nueva fecha.')
      return { estado: 'Publicada', motivoRechazo: undefined, devueltaParaCambios: undefined }
    }
    return {
      estado: 'Rechazada',
      motivoRechazo: detalle,
      devueltaParaCambios: accion === 'Devolver para cambios',
    }
  })
}
