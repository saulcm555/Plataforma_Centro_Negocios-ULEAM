import { empresasRepo, type Empresa } from '@/data'

export type Decision = 'Aprobar' | 'Rechazar' | 'Devolver para cambios'
export const controles = [
  'RUC vigente y legible',
  'Razón social coincidente con el RUC',
  'Nombramiento del representante válido',
  'Sitio web verificado (opcional)',
]
export function documentosCompletos(e: Empresa) {
  return ['ruc', 'nombramiento'].every((tipo) => e.documentos.some((d) => d.tipo === tipo))
}
export function decidirEmpresa(
  empresa: Empresa,
  decision: Decision,
  controlesMarcados: boolean[],
  motivo: string,
) {
  return empresasRepo.update(empresa.id, (actual) => {
    if (actual.estado !== 'Pendiente' || actual.fechaEnvio !== empresa.fechaEnvio)
      throw new Error('La solicitud ya cambió. Actualiza la lista antes de continuar.')
    const aprobar = decision === 'Aprobar'
    if (
      aprobar &&
      (!documentosCompletos(actual) || !controles.slice(0, 3).every((_, i) => controlesMarcados[i]))
    )
      throw new Error('Comprueba el RUC, la razón social y el nombramiento antes de aprobar.')
    if (!aprobar && !motivo.trim()) throw new Error('Indica el motivo de la decisión.')
    return {
      estado: aprobar ? 'Aprobada' : 'Rechazada',
      fechaRevision: new Date().toISOString(),
      motivoRechazo: aprobar ? undefined : motivo.trim(),
      devueltaParaCambios: decision === 'Devolver para cambios',
    }
  })
}
