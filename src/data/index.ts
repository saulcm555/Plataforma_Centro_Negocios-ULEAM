/**
 * Capa de datos simulados (Parte 2 – Lilibeth). Importa siempre desde aquí:
 *   import { vacantesRepo, useDatos, type Vacante } from '@/data'
 */
export * from './types'
export {
  candidatosRepo,
  cambiarVacanteGuardada,
  consentimientosRepo,
  empresasRepo,
  eventosRepo,
  inscripcionesRepo,
  postulacionesRepo,
  restablecerDatosDemo,
  SEMILLAS,
  usuariosRepo,
  vacantesRepo,
} from './repositories'
export {
  configurarSimulacion,
  generarId,
  RepositoryError,
  suscribirseADatos,
  type CambiosRegistro,
  type NuevoRegistro,
  type Repository,
} from './repository'
export {
  CONSENTIMIENTOS_VIGENTES,
  registrarConsentimiento,
  type TextoConsentimiento,
} from './consentimientos'
export { contarPostulacionesActivas, ESTADOS_POSTULACION_ACTIVOS } from './contadores'
export { useDatos, type EstadoCarga, type ResultadoDatos } from './useDatos'
export { ResetDemoDataButton } from './ResetDemoDataButton'
