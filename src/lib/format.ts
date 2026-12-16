const moneyFormatter = new Intl.NumberFormat('es-EC', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
})

const dateFormatter = new Intl.DateTimeFormat('es-EC', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** 1250 → "$1.250,00" (USD, formato Ecuador). */
export function formatMoney(value: number): string {
  return moneyFormatter.format(value)
}

/** Date → "dd/mm/aaaa", el formato que exige el Anexo A.1. */
export function formatDate(value: Date): string {
  return dateFormatter.format(value)
}

/** Los eventos y horarios se muestran en hora de Ecuador, sin depender de la zona del navegador. */
const EC_TIME_ZONE = 'America/Guayaquil'
const ecDay = new Intl.DateTimeFormat('es-EC', { day: '2-digit', timeZone: EC_TIME_ZONE })
const ecMonth = new Intl.DateTimeFormat('es-EC', { month: 'short', timeZone: EC_TIME_ZONE })
const ecLongDate = new Intl.DateTimeFormat('es-EC', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: EC_TIME_ZONE,
})
const ecTime = new Intl.DateTimeFormat('es-EC', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: EC_TIME_ZONE,
})

/** Date → { day: "18", month: "dic" } para los bloques de fecha de eventos (hora de Ecuador). */
export function formatDayMonth(value: Date): { day: string; month: string } {
  return { day: ecDay.format(value), month: ecMonth.format(value).replace('.', '') }
}

/** Date → "viernes, 18 de diciembre de 2026" (hora de Ecuador). */
export function formatLongDate(value: Date): string {
  return ecLongDate.format(value)
}

/** Date → "09:00" en 24 h (hora de Ecuador). */
export function formatTime(value: Date): string {
  return ecTime.format(value)
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * "2026-12-11" → "11/12/2026" sin pasar por `Date`: `new Date('2026-12-11')` es medianoche UTC y
 * en Ecuador (UTC−5) se mostraría el día anterior. Si el texto no es una fecha ISO, lo devuelve igual.
 */
export function formatIsoDate(value: string): string {
  const match = ISO_DATE.exec(value)
  if (!match) return value
  const [, year, month, day] = match
  return `${day}/${month}/${year}`
}

/** "María Fernanda Zambrano" → "MZ". Devuelve "?" si no hay nombre. */
export function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : ''
  return (first + last).toUpperCase()
}

/** 2_500_000 → "2.4 MB". Para mostrar tamaños de archivos adjuntos. */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
