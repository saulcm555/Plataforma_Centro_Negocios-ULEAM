const HORAS_LABORABLES_PLAZO = 48
/** 48 horas laborables = 2 días hábiles (lunes a viernes) después del envío, a la misma hora. */
export function calcularFechaLimite(fechaIso: string): Date | null {
  const fecha = new Date(fechaIso)
  if (Number.isNaN(fecha.getTime())) return null
  let diasHabiles = 0
  while (diasHabiles < HORAS_LABORABLES_PLAZO / 24) {
    fecha.setDate(fecha.getDate() + 1)
    const dia = fecha.getDay()
    if (dia !== 0 && dia !== 6) diasHabiles += 1
  }
  return fecha
}

// Contar solo el tramo de cada día laborable que cae dentro del intervalo.
export function horasHabiles(desde: Date, hasta: Date) {
  const inicio = new Date(desde)
  let ms = 0
  while (inicio < hasta) {
    const fin = new Date(inicio)
    fin.setHours(24, 0, 0, 0)
    if (inicio.getDay() !== 0 && inicio.getDay() !== 6) ms += Math.min(+fin, +hasta) - +inicio
    inicio.setTime(+fin)
  }
  return ms / 3_600_000
}
