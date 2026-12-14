/**
 * Librería de validaciones del Anexo A.1 (Parte 2 – Lilibeth).
 *
 *   import { validar, useForm } from '@/validation'
 *   validar.cedula('1305123455')  // null → válido
 *   validar.celular('0812345678') // "El celular debe empezar con 09…"
 */
import {
  archivo,
  celular,
  cedula,
  codigoVerificacion,
  confirmarContrasena,
  consentimiento,
  contrasena,
  correo,
  fecha,
  monto,
  rangoFechas,
  rangoMontos,
  requerido,
  ruc,
  url,
} from './rules'

/** Las reglas agrupadas en un objeto: `validar.correo(valor)`. */
export const validar = {
  requerido,
  cedula,
  ruc,
  correo,
  celular,
  contrasena,
  confirmarContrasena,
  fecha,
  rangoFechas,
  monto,
  rangoMontos,
  archivo,
  url,
  consentimiento,
  codigoVerificacion,
} as const

export {
  aFechaIso,
  CONTRASENA_MIN,
  CORREO_MAX,
  digitoVerificadorCedula,
  fortalezaContrasena,
  MB,
  parseFecha,
  parseMonto,
  requisitosContrasena,
  TIPOS_ARCHIVO,
  type ArchivoLike,
  type NivelFortaleza,
  type OpcionesFecha,
  type OpcionesMonto,
  type OpcionesRango,
  type RequisitoContrasena,
  type ResultadoValidacion,
  type TipoArchivo,
} from './rules'
export { useForm, type ErroresFormulario, type ReglasFormulario } from './useForm'
