/**
 * Consultas de la página de inicio (A1). Lee la capa de datos simulados de la Parte 2, así que
 * lo que se muestra coincide con lo que verán el candidato (C4) y el administrador (D1).
 */
import {
  empresasRepo,
  eventosRepo,
  vacantesRepo,
  type Empresa,
  type Evento,
  type Vacante,
} from '@/data'

export const DESTACADAS_MAX = 3
export const EVENTOS_MAX = 3

export interface VacanteDestacada {
  vacante: Vacante
  empresa: Empresa | undefined
}

export interface DatosInicio {
  vacantes: VacanteDestacada[]
  eventos: Evento[]
}

/** Más recientes primero; las fechas ISO `aaaa-mm-dd` se ordenan bien como texto. */
function porPublicacionDesc(a: Vacante, b: Vacante): number {
  return b.fechaPublicacion.localeCompare(a.fechaPublicacion)
}

export async function cargarDatosInicio(ahora: Date = new Date()): Promise<DatosInicio> {
  const [vacantes, empresas, eventos] = await Promise.all([
    vacantesRepo.list((v) => v.estado === 'Publicada' && !v.marcadaInapropiada),
    empresasRepo.list((e) => e.estado === 'Aprobada'),
    eventosRepo.list((e) => new Date(e.fin).getTime() >= ahora.getTime()),
  ])
  const empresaPorId = new Map(empresas.map((empresa) => [empresa.id, empresa]))

  return {
    // Solo empresas aprobadas: una vacante de una empresa no verificada nunca se destaca.
    vacantes: [...vacantes]
      .filter((vacante) => empresaPorId.has(vacante.empresaId))
      .sort(porPublicacionDesc)
      .slice(0, DESTACADAS_MAX)
      .map((vacante) => ({ vacante, empresa: empresaPorId.get(vacante.empresaId) })),
    eventos: [...eventos].sort((a, b) => a.inicio.localeCompare(b.inicio)).slice(0, EVENTOS_MAX),
  }
}
