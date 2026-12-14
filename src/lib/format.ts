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
