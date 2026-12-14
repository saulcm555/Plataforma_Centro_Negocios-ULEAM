/**
 * Acceso seguro a localStorage. Puede fallar (modo privado, cuota llena, datos corruptos),
 * así que nunca lanza errores: devuelve `null` o `false` y deja un aviso en consola.
 */

export type Guard<T> = (value: unknown) => value is T

export function readJson<T>(key: string, isValid: Guard<T>): T | null {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    if (isValid(parsed)) return parsed
    console.warn(`[storage] Datos con formato inesperado en "${key}"; se ignoran.`)
    window.localStorage.removeItem(key)
    return null
  } catch (error) {
    console.warn(`[storage] No se pudo leer "${key}".`, error)
    return null
  }
}

export function writeJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (error) {
    console.warn(`[storage] No se pudo guardar "${key}".`, error)
    return false
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch (error) {
    console.warn(`[storage] No se pudo borrar "${key}".`, error)
  }
}
