/**
 * Vacantes de vitrina para la página de inicio. DATOS FICTICIOS.
 * Cuando exista el repositorio de vacantes (Parte 2), la Parte 7 puede leer las destacadas desde ahí.
 */
export interface FeaturedJob {
  id: string
  titulo: string
  empresa: string
  ubicacion: string
  modalidad: 'Presencial' | 'Híbrida' | 'Remota'
  tipo: 'Empleo' | 'Pasantía'
  salarioMensual: number | null
  publicadaHaceDias: number
}

export const FEATURED_JOBS: readonly FeaturedJob[] = [
  {
    id: 'vac-001',
    titulo: 'Desarrollador/a Frontend Junior',
    empresa: 'TecnoPacífico S.A.',
    ubicacion: 'Manta, Manabí',
    modalidad: 'Híbrida',
    tipo: 'Empleo',
    salarioMensual: 850,
    publicadaHaceDias: 2,
  },
  {
    id: 'vac-002',
    titulo: 'Asistente de Comercio Exterior',
    empresa: 'Atunera del Litoral Cía. Ltda.',
    ubicacion: 'Manta, Manabí',
    modalidad: 'Presencial',
    tipo: 'Empleo',
    salarioMensual: 720,
    publicadaHaceDias: 4,
  },
  {
    id: 'vac-003',
    titulo: 'Pasante de Marketing Digital',
    empresa: 'Agencia Brisa Creativa',
    ubicacion: 'Portoviejo, Manabí',
    modalidad: 'Remota',
    tipo: 'Pasantía',
    salarioMensual: null,
    publicadaHaceDias: 1,
  },
]
