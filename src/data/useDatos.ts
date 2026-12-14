import { useCallback, useEffect, useState, type DependencyList } from 'react'
import { RepositoryError, suscribirseADatos } from './repository'

export type EstadoCarga = 'cargando' | 'listo' | 'error'

export interface ResultadoDatos<T> {
  estado: EstadoCarga
  /** Último resultado cargado (se conserva mientras se recarga). */
  datos: T | undefined
  /** Mensaje en español para mostrar en `ErrorState`. */
  error: string | null
  /** Vuelve a ejecutar la consulta (botón "Reintentar"). */
  recargar: () => void
}

interface OpcionesDatos {
  /**
   * Nombres de repositorios que, al cambiar desde otra pantalla, recargan la consulta
   * (p. ej. `['postulaciones']` en "Mis postulaciones" para reflejar el ATS).
   */
  escuchar?: readonly string[]
}

/** Respuesta de una consulta, asociada a las dependencias y la versión que la pidieron. */
interface Respuesta<T> {
  deps: DependencyList
  version: number
  ok: boolean
  datos: T | undefined
  error: string | null
}

function mensajeDeError(error: unknown): string {
  if (error instanceof RepositoryError) return error.message
  return 'No pudimos cargar la información. Revisa tu conexión e inténtalo de nuevo.'
}

function mismasDeps(a: DependencyList, b: DependencyList): boolean {
  return a.length === b.length && a.every((valor, i) => Object.is(valor, b[i]))
}

/**
 * Ejecuta una consulta asíncrona a los repositorios y expone los estados de carga, éxito y error.
 *
 *   const { estado, datos, error, recargar } = useDatos(
 *     () => vacantesRepo.list((v) => v.estado === 'Publicada'),
 *     [],
 *   )
 *   if (estado === 'cargando') return <LoadingState />
 *   if (estado === 'error') return <ErrorState title="…" description={error ?? undefined} … />
 */
export function useDatos<T>(
  consulta: () => Promise<T>,
  deps: DependencyList,
  opciones: OpcionesDatos = {},
): ResultadoDatos<T> {
  const [version, setVersion] = useState(0)
  const [respuesta, setRespuesta] = useState<Respuesta<T> | null>(null)

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    let vigente = true
    const pedidoCon = deps
    consulta()
      .then((datos) => {
        if (vigente) {
          setRespuesta({ deps: pedidoCon, version, ok: true, datos, error: null })
        }
      })
      .catch((causa: unknown) => {
        if (vigente) {
          setRespuesta((previa) => ({
            deps: pedidoCon,
            version,
            ok: false,
            datos: previa?.datos,
            error: mensajeDeError(causa),
          }))
        }
      })
    return () => {
      vigente = false
    }
    // Las dependencias las define quien llama, igual que en useEffect.
    // oxlint-disable-next-line react/exhaustive-deps, react/exhaustive-effect-dependencies
  }, [...deps, version])

  const escuchar = opciones.escuchar?.join('|') ?? ''
  useEffect(() => {
    if (!escuchar) return
    const nombres = escuchar.split('|')
    return suscribirseADatos((entidad) => {
      if (entidad === '*' || nombres.includes(entidad)) recargar()
    })
  }, [escuchar, recargar])

  // La respuesta solo vale si corresponde a la consulta actual; si no, se está cargando.
  const vigente = respuesta && respuesta.version === version && mismasDeps(respuesta.deps, deps)
  const estado: EstadoCarga = vigente ? (respuesta.ok ? 'listo' : 'error') : 'cargando'

  return {
    estado,
    datos: respuesta?.datos,
    error: vigente ? respuesta.error : null,
    recargar,
  }
}
