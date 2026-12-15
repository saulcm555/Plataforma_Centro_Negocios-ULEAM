/**
 * Repositorios de cada entidad: el ÚNICO punto de acceso a los datos simulados.
 *
 *   import { vacantesRepo } from '@/data'
 *   const publicadas = await vacantesRepo.list((v) => v.estado === 'Publicada')
 *
 * Todas las funciones son asíncronas (simulan una red), así que la pantalla debe mostrar
 * su estado de carga mientras esperan. `useDatos` (en `@/data`) ya lo resuelve.
 */
import { borrarDatosGuardados, createRepository } from './repository'
import candidatosSeed from './seed/candidatos.json'
import consentimientosSeed from './seed/consentimientos.json'
import empresasSeed from './seed/empresas.json'
import eventosSeed from './seed/eventos.json'
import inscripcionesSeed from './seed/inscripciones.json'
import postulacionesSeed from './seed/postulaciones.json'
import usuariosSeed from './seed/usuarios.json'
import vacantesSeed from './seed/vacantes.json'
import type {
  Candidato,
  Consentimiento,
  Empresa,
  Evento,
  Inscripcion,
  Postulacion,
  Usuario,
  Vacante,
} from './types'

/**
 * TypeScript infiere los JSON con tipos amplios (string en vez de uniones);
 * `seeds.test.ts` comprueba que las semillas respetan los tipos y las reglas de validación.
 */
function semilla<T>(datos: unknown): readonly T[] {
  return datos as T[]
}

export const SEMILLAS = {
  usuarios: semilla<Usuario>(usuariosSeed),
  candidatos: semilla<Candidato>(candidatosSeed),
  empresas: semilla<Empresa>(empresasSeed),
  vacantes: semilla<Vacante>(vacantesSeed),
  postulaciones: semilla<Postulacion>(postulacionesSeed),
  eventos: semilla<Evento>(eventosSeed),
  inscripciones: semilla<Inscripcion>(inscripcionesSeed),
  consentimientos: semilla<Consentimiento>(consentimientosSeed),
} as const

export const usuariosRepo = createRepository<Usuario>('usuarios', SEMILLAS.usuarios, 'usr')
export const candidatosRepo = createRepository<Candidato>('candidatos', SEMILLAS.candidatos, 'cand')
export const empresasRepo = createRepository<Empresa>('empresas', SEMILLAS.empresas, 'emp')
export const vacantesRepo = createRepository<Vacante>('vacantes', SEMILLAS.vacantes, 'vac')
export const postulacionesRepo = createRepository<Postulacion>(
  'postulaciones',
  SEMILLAS.postulaciones,
  'pos',
)
export const eventosRepo = createRepository<Evento>('eventos', SEMILLAS.eventos, 'evt')
export const inscripcionesRepo = createRepository<Inscripcion>(
  'inscripciones',
  SEMILLAS.inscripciones,
  'ins',
)
export const consentimientosRepo = createRepository<Consentimiento>(
  'consentimientos',
  SEMILLAS.consentimientos,
  'con',
)

export function cambiarVacanteGuardada(candidatoId: string, vacanteId: string, guardar: boolean) {
  return candidatosRepo.update(candidatoId, (candidato) => {
    const ids = new Set(candidato.vacantesGuardadas)
    if (guardar) ids.add(vacanteId)
    else ids.delete(vacanteId)
    return { vacantesGuardadas: [...ids] }
  })
}

/** Prefijo de las claves de autenticación simulada (intentos fallidos, verificación pendiente…). */
const AUTH_KEY_PREFIX = 'uleam.auth.'

/**
 * Vuelve todos los datos a las semillas originales (botón "Restablecer datos de demostración").
 * También borra intentos fallidos y bloqueos de inicio de sesión. La sesión abierta se conserva.
 */
export function restablecerDatosDemo(): void {
  borrarDatosGuardados(Object.keys(SEMILLAS))
  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      const claves = Array.from({ length: storage.length }, (_, i) => storage.key(i))
      for (const clave of claves) {
        if (clave?.startsWith(AUTH_KEY_PREFIX)) storage.removeItem(clave)
      }
    } catch (error) {
      console.warn('[datos] No se pudieron borrar las claves de autenticación.', error)
    }
  }
}
