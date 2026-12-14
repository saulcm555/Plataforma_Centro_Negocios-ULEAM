/** Identificadores para enlazar ayuda y error con su campo (aria-describedby). */
export const hintId = (id: string) => `${id}-hint`
export const errorId = (id: string) => `${id}-error`

/** Construye aria-describedby: primero el error (lo más importante), luego la ayuda. */
export function describedBy(id: string, hint?: string, error?: string): string | undefined {
  const ids = [error && errorId(id), hint && hintId(id)].filter(Boolean)
  return ids.length > 0 ? ids.join(' ') : undefined
}
