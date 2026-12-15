import type { Competencia, CompetenciaRequerida, NivelCompetencia } from './types'

const PESO_NIVEL: Record<NivelCompetencia, number> = { basico: 1, intermedio: 2, avanzado: 3 }

export function normalizarTexto(texto: string): string {
  return texto
    .trim()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/** La afinidad sólo recibe competencias. Un nivel inferior suma medio punto. */
export function evaluarAfinidad(
  competencias: readonly Competencia[],
  requeridas: readonly CompetenciaRequerida[],
) {
  const niveles = new Map<string, number>()
  for (const { nombre, nivel } of competencias) {
    const clave = normalizarTexto(nombre)
    niveles.set(clave, Math.max(niveles.get(clave) ?? 0, PESO_NIVEL[nivel]))
  }

  const detalle = requeridas.map((requisito) => {
    const nivelPropio = niveles.get(normalizarTexto(requisito.nombre)) ?? 0
    const puntos = nivelPropio >= PESO_NIVEL[requisito.nivel] ? 1 : nivelPropio > 0 ? 0.5 : 0
    return { ...requisito, puntos }
  })
  const puntos = detalle.reduce((suma, competencia) => suma + competencia.puntos, 0)
  return {
    porcentaje: detalle.length ? Math.round((puntos / detalle.length) * 100) : null,
    cumple: detalle.filter((competencia) => competencia.puntos === 1),
    pendiente: detalle.filter((competencia) => competencia.puntos < 1),
  }
}
