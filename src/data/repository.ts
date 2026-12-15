/**
 * Repositorio genérico sobre localStorage (persistencia simulada, sin backend).
 *
 * - La primera lectura de cada entidad copia sus datos semilla JSON.
 * - Cada operación espera un RETRASO SIMULADO para que se vean los estados de carga.
 * - Cada escritura avisa con el evento `uleam:datos` para que otras pantallas puedan refrescarse.
 */
import { readJson, removeKey, writeJson } from '@/lib/storage'
import type { Entidad } from './types'

export const DATA_KEY_PREFIX = 'uleam.data.v1.'

/** Error de datos con un mensaje en español listo para mostrar en un `ErrorState` o un toast. */
export class RepositoryError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RepositoryError'
  }
}

// ---------------------------------------------------------------------------
// Simulación de red
// ---------------------------------------------------------------------------

interface Simulacion {
  /** Milisegundos de espera por operación. En pruebas es 0. */
  retrasoMs: number
}

const simulacion: Simulacion = {
  retrasoMs: import.meta.env.MODE === 'test' ? 0 : 400,
}

/** Cambia el retraso simulado (p. ej. `configurarSimulacion({ retrasoMs: 0 })` en una prueba). */
export function configurarSimulacion(cambios: Partial<Simulacion>): void {
  Object.assign(simulacion, cambios)
}

export function esperar(ms: number = simulacion.retrasoMs): Promise<void> {
  if (ms <= 0) return Promise.resolve()
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

/** Identificador corto y único, p. ej. `generarId('vac')` → "vac-m4x2k9-a7f3". */
export function generarId(prefijo: string): string {
  const tiempo = Date.now().toString(36)
  const azar = Math.random().toString(36).slice(2, 6)
  return `${prefijo}-${tiempo}-${azar}`
}

function isEntityArray(value: unknown): value is Entidad[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'object' && item !== null && typeof item.id === 'string')
  )
}

export const DATA_CHANGED_EVENT = 'uleam:datos'

export interface DataChangedDetail {
  entidad: string
}

function avisarCambio(entidad: string) {
  window.dispatchEvent(
    new CustomEvent<DataChangedDetail>(DATA_CHANGED_EVENT, { detail: { entidad } }),
  )
}

/**
 * Escucha cambios de datos hechos desde cualquier pantalla. Devuelve la función para dejar de escuchar.
 * `entidad` es el nombre del repositorio ("vacantes", "postulaciones"…) o "*" si se restablecieron todos.
 */
export function suscribirseADatos(listener: (entidad: string) => void): () => void {
  const handler = (event: Event) => {
    listener((event as CustomEvent<DataChangedDetail>).detail.entidad)
  }
  const desdeOtraPestana = (event: StorageEvent) => {
    if (event.storageArea !== window.localStorage) return
    if (event.key === null) listener('*')
    else if (event.key.startsWith(DATA_KEY_PREFIX))
      listener(event.key.slice(DATA_KEY_PREFIX.length))
  }
  window.addEventListener(DATA_CHANGED_EVENT, handler)
  window.addEventListener('storage', desdeOtraPestana)
  return () => {
    window.removeEventListener(DATA_CHANGED_EVENT, handler)
    window.removeEventListener('storage', desdeOtraPestana)
  }
}

// ---------------------------------------------------------------------------
// Repositorio
// ---------------------------------------------------------------------------

export type NuevoRegistro<T extends Entidad> = Omit<T, 'id'> & { id?: string }
export type CambiosRegistro<T extends Entidad> = Partial<Omit<T, 'id'>>
type Actualizacion<T extends Entidad> = CambiosRegistro<T> | ((actual: T) => CambiosRegistro<T>)

export interface Repository<T extends Entidad> {
  /** Nombre de la entidad (también es parte de la clave en localStorage). */
  readonly nombre: string
  /** Lista todos los registros o solo los que cumplen el filtro. */
  list(filtro?: (item: T) => boolean): Promise<T[]>
  /** Devuelve el registro o `null` si no existe. */
  get(id: string): Promise<T | null>
  /** Primer registro que cumple la condición, o `null`. */
  find(condicion: (item: T) => boolean): Promise<T | null>
  /** Crea un registro; si no trae `id`, se genera uno. */
  create(datos: NuevoRegistro<T>): Promise<T>
  /** Aplica cambios parciales o los calcula sobre el registro al momento de guardar. */
  update(id: string, cambios: Actualizacion<T>): Promise<T>
  /** Elimina un registro. Lanza `RepositoryError` si no existe. */
  remove(id: string): Promise<void>
}

export function createRepository<T extends Entidad>(
  nombre: string,
  semilla: readonly T[],
  prefijoId: string,
): Repository<T> {
  const key = DATA_KEY_PREFIX + nombre

  function leer(): T[] {
    const guardado = readJson(key, isEntityArray) as T[] | null
    if (guardado) return guardado
    const inicial = structuredClone(semilla) as T[]
    writeJson(key, inicial)
    return inicial
  }

  function guardar(items: T[]) {
    if (!writeJson(key, items)) {
      throw new RepositoryError(
        'No se pudieron guardar los cambios en este navegador. Libera espacio o desactiva el modo privado e inténtalo de nuevo.',
      )
    }
    avisarCambio(nombre)
  }

  function noEncontrado(id: string): RepositoryError {
    return new RepositoryError(`No encontramos el registro "${id}". Puede que se haya eliminado.`)
  }

  return {
    nombre,

    async list(filtro) {
      await esperar()
      const items = leer()
      return filtro ? items.filter(filtro) : items
    },

    async get(id) {
      await esperar()
      return leer().find((item) => item.id === id) ?? null
    },

    async find(condicion) {
      await esperar()
      return leer().find(condicion) ?? null
    },

    async create(datos) {
      await esperar()
      const items = leer()
      const nuevo = { ...datos, id: datos.id ?? generarId(prefijoId) } as T
      if (items.some((item) => item.id === nuevo.id)) {
        throw new RepositoryError(`Ya existe un registro con el identificador "${nuevo.id}".`)
      }
      guardar([...items, nuevo])
      return nuevo
    },

    async update(id, cambios) {
      await esperar()
      const items = leer()
      const index = items.findIndex((item) => item.id === id)
      const actual = items[index]
      if (!actual) throw noEncontrado(id)
      const parcial = typeof cambios === 'function' ? cambios(actual) : cambios
      const actualizado = { ...actual, ...parcial, id } as T
      const siguiente = [...items]
      siguiente[index] = actualizado
      guardar(siguiente)
      return actualizado
    },

    async remove(id) {
      await esperar()
      const items = leer()
      if (!items.some((item) => item.id === id)) throw noEncontrado(id)
      guardar(items.filter((item) => item.id !== id))
    },
  }
}

/** Borra todos los datos guardados para que la próxima lectura vuelva a las semillas. */
export function borrarDatosGuardados(nombres: readonly string[]): void {
  for (const nombre of nombres) removeKey(DATA_KEY_PREFIX + nombre)
  avisarCambio('*')
}
