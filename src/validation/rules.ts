/**
 * REGLAS DE VALIDACIÓN del Anexo A.1 (Parte 2 – Lilibeth).
 *
 * Cada regla recibe el valor y devuelve:
 *   - `null` si es válido, o
 *   - un mensaje en español que explica CÓMO corregirlo (se muestra junto al campo).
 *
 *   import { validar } from '@/validation'
 *   const error = validar.cedula('1305123455') // null
 */

export type ResultadoValidacion = string | null

const PROVINCIAS_VALIDAS = new Set([
  ...Array.from({ length: 24 }, (_, i) => String(i + 1).padStart(2, '0')),
  '30', // ecuatorianos registrados en el exterior
])

function vacio(valor: string | null | undefined): boolean {
  return valor === null || valor === undefined || valor.trim() === ''
}

// ---------------------------------------------------------------------------
// Requerido
// ---------------------------------------------------------------------------

/** Campo obligatorio. `nombreCampo` va en minúsculas: "Escribe tus nombres." */
export function requerido(
  valor: string | null | undefined,
  nombreCampo = 'este dato',
): ResultadoValidacion {
  return vacio(valor) ? `Completa ${nombreCampo}; es obligatorio.` : null
}

// ---------------------------------------------------------------------------
// 1. Cédula ecuatoriana (10 dígitos + verificador módulo 10)
// ---------------------------------------------------------------------------

/** Dígito verificador de una cédula a partir de sus primeros 9 dígitos (algoritmo módulo 10). */
export function digitoVerificadorCedula(nueveDigitos: string): number {
  const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2]
  const suma = coeficientes.reduce((total, coef, i) => {
    let producto = Number(nueveDigitos[i]) * coef
    if (producto > 9) producto -= 9
    return total + producto
  }, 0)
  return (10 - (suma % 10)) % 10
}

export function cedula(valor: string): ResultadoValidacion {
  const limpio = valor.trim()
  if (limpio === '') return 'Escribe tu número de cédula (10 dígitos).'
  if (!/^\d+$/.test(limpio)) return 'La cédula solo lleva números, sin guiones ni espacios.'
  if (limpio.length !== 10) {
    return `La cédula debe tener 10 dígitos; escribiste ${limpio.length}.`
  }
  if (!PROVINCIAS_VALIDAS.has(limpio.slice(0, 2))) {
    return 'Los dos primeros dígitos deben ser un código de provincia válido (01 a 24, o 30).'
  }
  if (Number(limpio[2]) > 5) {
    return 'El tercer dígito de una cédula debe estar entre 0 y 5. Revisa el número.'
  }
  if (digitoVerificadorCedula(limpio.slice(0, 9)) !== Number(limpio[9])) {
    return 'El número de cédula no es válido (el dígito verificador no coincide). Revisa que esté bien escrito.'
  }
  return null
}

// ---------------------------------------------------------------------------
// 2. RUC (13 dígitos, provincia válida, termina en 001)
// ---------------------------------------------------------------------------

export function ruc(valor: string): ResultadoValidacion {
  const limpio = valor.trim()
  if (limpio === '') return 'Escribe el RUC de la empresa (13 dígitos).'
  if (!/^\d+$/.test(limpio)) return 'El RUC solo lleva números, sin guiones ni espacios.'
  if (limpio.length !== 13) return `El RUC debe tener 13 dígitos; escribiste ${limpio.length}.`
  if (!PROVINCIAS_VALIDAS.has(limpio.slice(0, 2))) {
    return 'Los dos primeros dígitos del RUC deben ser un código de provincia válido (01 a 24, o 30).'
  }
  const tercero = Number(limpio[2])
  if (tercero === 7 || tercero === 8) {
    return 'El tercer dígito del RUC debe ser 0–6 (persona natural o entidad pública) o 9 (sociedad).'
  }
  if (!limpio.endsWith('001')) return 'El RUC de un establecimiento principal termina en 001.'
  return null
}

// ---------------------------------------------------------------------------
// 3. Correo electrónico (formato, minúsculas, máximo 120 caracteres)
// ---------------------------------------------------------------------------

export const CORREO_MAX = 120
const CORREO_REGEX = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/

export function correo(valor: string): ResultadoValidacion {
  const limpio = valor.trim()
  if (limpio === '') return 'Escribe tu correo electrónico, por ejemplo nombre@correo.ec.'
  if (limpio.length > CORREO_MAX) {
    return `El correo puede tener máximo ${CORREO_MAX} caracteres; tiene ${limpio.length}.`
  }
  if (/\s/.test(limpio)) return 'El correo no puede tener espacios.'
  if (limpio !== limpio.toLowerCase()) return 'Escribe el correo solo en minúsculas.'
  if (!CORREO_REGEX.test(limpio)) {
    return 'Revisa el formato del correo: debe ser como nombre@dominio.ec.'
  }
  return null
}

// ---------------------------------------------------------------------------
// 4. Celular (10 dígitos que empiezan con 09)
// ---------------------------------------------------------------------------

export function celular(valor: string): ResultadoValidacion {
  const limpio = valor.trim()
  if (limpio === '') return 'Escribe tu número de celular (10 dígitos, empieza con 09).'
  if (!/^\d+$/.test(limpio)) return 'El celular solo lleva números, sin espacios, guiones ni +593.'
  if (!limpio.startsWith('09')) return 'El celular debe empezar con 09, por ejemplo 0991234567.'
  if (limpio.length !== 10) return `El celular debe tener 10 dígitos; escribiste ${limpio.length}.`
  return null
}

// ---------------------------------------------------------------------------
// 5. Contraseña segura (10+ caracteres con mayúscula, minúscula, número y símbolo)
// ---------------------------------------------------------------------------

export const CONTRASENA_MIN = 10

export interface RequisitoContrasena {
  id: 'longitud' | 'mayuscula' | 'minuscula' | 'numero' | 'simbolo'
  texto: string
  cumple: boolean
}

/** Lista de requisitos y si se cumplen: úsala para el indicador de fortaleza (A3). */
export function requisitosContrasena(valor: string): RequisitoContrasena[] {
  return [
    {
      id: 'longitud',
      texto: `Al menos ${CONTRASENA_MIN} caracteres`,
      cumple: valor.length >= CONTRASENA_MIN,
    },
    { id: 'mayuscula', texto: 'Una letra mayúscula', cumple: /\p{Lu}/u.test(valor) },
    { id: 'minuscula', texto: 'Una letra minúscula', cumple: /\p{Ll}/u.test(valor) },
    { id: 'numero', texto: 'Un número', cumple: /\d/.test(valor) },
    {
      id: 'simbolo',
      texto: 'Un símbolo, por ejemplo # $ % & *',
      cumple: /[^\p{L}\d\s]/u.test(valor),
    },
  ]
}

export type NivelFortaleza = 'vacia' | 'debil' | 'media' | 'fuerte'

/** Fortaleza para el indicador visual: 0–5 requisitos cumplidos. */
export function fortalezaContrasena(valor: string): { nivel: NivelFortaleza; cumplidos: number } {
  const cumplidos = requisitosContrasena(valor).filter((r) => r.cumple).length
  if (valor === '') return { nivel: 'vacia', cumplidos: 0 }
  if (cumplidos <= 2) return { nivel: 'debil', cumplidos }
  if (cumplidos <= 4) return { nivel: 'media', cumplidos }
  return { nivel: 'fuerte', cumplidos }
}

export function contrasena(valor: string): ResultadoValidacion {
  if (valor === '') return 'Crea una contraseña.'
  if (/\s/.test(valor)) return 'La contraseña no puede tener espacios.'
  const faltan = requisitosContrasena(valor).filter((r) => !r.cumple)
  if (faltan.length === 0) return null
  const lista = faltan.map((r) => r.texto.toLowerCase())
  return `A tu contraseña le falta: ${lista.join(', ')}.`
}

/** Confirmación de contraseña (A3). */
export function confirmarContrasena(valor: string, original: string): ResultadoValidacion {
  if (valor === '') return 'Vuelve a escribir la contraseña para confirmarla.'
  return valor === original ? null : 'Las contraseñas no coinciden. Escríbelas de nuevo.'
}

// ---------------------------------------------------------------------------
// 6. Fechas (dd/mm/aaaa) y rango de fechas (inicio ≤ fin)
// ---------------------------------------------------------------------------

/**
 * Convierte "dd/mm/aaaa" (lo que escribe la persona) o "aaaa-mm-dd" (lo que entrega
 * `<input type="date">`) en una fecha local. Devuelve `null` si no existe en el calendario.
 */
export function parseFecha(valor: string): Date | null {
  const limpio = valor.trim()
  let dia: number, mes: number, anio: number
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(limpio)
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(limpio)
  if (dmy) {
    ;[dia, mes, anio] = [Number(dmy[1]), Number(dmy[2]), Number(dmy[3])]
  } else if (iso) {
    ;[anio, mes, dia] = [Number(iso[1]), Number(iso[2]), Number(iso[3])]
  } else {
    return null
  }
  const resultado = new Date(anio, mes - 1, dia)
  const existe =
    resultado.getFullYear() === anio &&
    resultado.getMonth() === mes - 1 &&
    resultado.getDate() === dia
  return existe ? resultado : null
}

/** Date → "aaaa-mm-dd" (formato en que se guardan las fechas en `@/data`). */
export function aFechaIso(valor: Date): string {
  const mm = String(valor.getMonth() + 1).padStart(2, '0')
  const dd = String(valor.getDate()).padStart(2, '0')
  return `${valor.getFullYear()}-${mm}-${dd}`
}

function inicioDelDia(valor: Date): number {
  return new Date(valor.getFullYear(), valor.getMonth(), valor.getDate()).getTime()
}

export interface OpcionesFecha {
  /** Rechaza fechas posteriores a hoy (p. ej. fecha de nacimiento). */
  noFutura?: boolean
  /** Rechaza fechas anteriores a hoy (p. ej. cierre de una vacante). */
  noPasada?: boolean
  /** Edad mínima en años (p. ej. 16 para registrarse). */
  edadMinima?: number
  /** Fecha de referencia para "hoy" (útil en pruebas). */
  hoy?: Date
}

export function fecha(valor: string, opciones: OpcionesFecha = {}): ResultadoValidacion {
  if (valor.trim() === '') return 'Escribe la fecha con el formato dd/mm/aaaa.'
  const parsed = parseFecha(valor)
  if (!parsed) {
    const formatoOk = /^\d{2}\/\d{2}\/\d{4}$|^\d{4}-\d{2}-\d{2}$/.test(valor.trim())
    return formatoOk
      ? 'Esa fecha no existe en el calendario. Revisa el día y el mes.'
      : 'Escribe la fecha con el formato dd/mm/aaaa, por ejemplo 18/04/2003.'
  }
  const hoy = opciones.hoy ?? new Date()
  if (opciones.noFutura && inicioDelDia(parsed) > inicioDelDia(hoy)) {
    return 'La fecha no puede ser posterior a hoy.'
  }
  if (opciones.noPasada && inicioDelDia(parsed) < inicioDelDia(hoy)) {
    return 'La fecha no puede ser anterior a hoy.'
  }
  if (opciones.edadMinima !== undefined) {
    const limite = new Date(hoy.getFullYear() - opciones.edadMinima, hoy.getMonth(), hoy.getDate())
    if (inicioDelDia(parsed) > inicioDelDia(limite)) {
      return `Debes tener al menos ${opciones.edadMinima} años para registrarte.`
    }
  }
  return null
}

export interface OpcionesRango {
  /** Permite dejar vacía la fecha de fin (p. ej. "trabajo actual"). */
  finOpcional?: boolean
}

/** Coherencia entre dos fechas: inicio ≤ fin. Devuelve el error para mostrar junto a la fecha de fin. */
export function rangoFechas(
  inicio: string,
  fin: string,
  opciones: OpcionesRango = {},
): ResultadoValidacion {
  const errorInicio = fecha(inicio)
  if (errorInicio)
    return `Fecha de inicio: ${errorInicio.charAt(0).toLowerCase()}${errorInicio.slice(1)}`
  if (fin.trim() === '' && opciones.finOpcional) return null
  const errorFin = fecha(fin)
  if (errorFin) return `Fecha de fin: ${errorFin.charAt(0).toLowerCase()}${errorFin.slice(1)}`
  const a = parseFecha(inicio)
  const b = parseFecha(fin)
  if (a && b && a.getTime() > b.getTime()) {
    return 'La fecha de fin debe ser igual o posterior a la fecha de inicio.'
  }
  return null
}

// ---------------------------------------------------------------------------
// 7. Monto (positivo, máximo 2 decimales)
// ---------------------------------------------------------------------------

/** "850", "850.5", "850,50" → 850.5. Devuelve `null` si no es un monto válido. */
export function parseMonto(valor: string): number | null {
  const limpio = valor.trim().replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null
  return Number(limpio)
}

export interface OpcionesMonto {
  minimo?: number
  maximo?: number
}

export function monto(valor: string, opciones: OpcionesMonto = {}): ResultadoValidacion {
  const limpio = valor.trim()
  if (limpio === '') return 'Escribe el monto en dólares, por ejemplo 850.00.'
  if (limpio.startsWith('-')) return 'El monto debe ser un número positivo.'
  if (/^\d+[.,]\d{3,}$/.test(limpio)) return 'Usa máximo 2 decimales, por ejemplo 850.50.'
  const numero = parseMonto(limpio)
  if (numero === null) {
    return 'Escribe solo números con hasta 2 decimales, sin el símbolo $ ni separadores de miles.'
  }
  if (numero <= 0) return 'El monto debe ser mayor que 0.'
  if (opciones.minimo !== undefined && numero < opciones.minimo) {
    return `El monto mínimo es ${opciones.minimo.toFixed(2)}.`
  }
  if (opciones.maximo !== undefined && numero > opciones.maximo) {
    return `El monto máximo es ${opciones.maximo.toFixed(2)}.`
  }
  return null
}

/** Rango salarial de los filtros (C4): ambos opcionales, pero si hay dos, mínimo ≤ máximo. */
export function rangoMontos(minimo: string, maximo: string): ResultadoValidacion {
  if (minimo.trim() !== '') {
    const error = monto(minimo)
    if (error) return `Salario mínimo: ${error.charAt(0).toLowerCase()}${error.slice(1)}`
  }
  if (maximo.trim() !== '') {
    const error = monto(maximo)
    if (error) return `Salario máximo: ${error.charAt(0).toLowerCase()}${error.slice(1)}`
  }
  const a = parseMonto(minimo)
  const b = parseMonto(maximo)
  if (a !== null && b !== null && a > b) {
    return 'El salario mínimo no puede ser mayor que el máximo.'
  }
  return null
}

// ---------------------------------------------------------------------------
// 8. Archivos (PDF ≤ 5 MB; JPG o PNG ≤ 2 MB)
// ---------------------------------------------------------------------------

export const MB = 1024 * 1024

export const TIPOS_ARCHIVO = {
  pdf: {
    extensiones: ['pdf'],
    mimes: ['application/pdf'],
    maxBytes: 5 * MB,
    descripcion: 'PDF',
    accept: 'application/pdf,.pdf',
  },
  imagen: {
    extensiones: ['jpg', 'jpeg', 'png'],
    mimes: ['image/jpeg', 'image/png'],
    maxBytes: 2 * MB,
    descripcion: 'JPG o PNG',
    accept: 'image/jpeg,image/png,.jpg,.jpeg,.png',
  },
} as const

export type TipoArchivo = keyof typeof TIPOS_ARCHIVO

/** Lo mínimo de un `File` (así también se puede probar sin un archivo real). */
export interface ArchivoLike {
  name: string
  size: number
  type: string
}

export function archivo(
  valor: ArchivoLike | null | undefined,
  tipo: TipoArchivo,
): ResultadoValidacion {
  const regla = TIPOS_ARCHIVO[tipo]
  const limite = `${regla.maxBytes / MB} MB`
  if (!valor) return `Adjunta un archivo ${regla.descripcion} de máximo ${limite}.`
  const extension = valor.name.split('.').pop()?.toLowerCase() ?? ''
  const extensionOk = (regla.extensiones as readonly string[]).includes(extension)
  const mimeOk = valor.type === '' || (regla.mimes as readonly string[]).includes(valor.type)
  if (!extensionOk || !mimeOk) {
    return `"${valor.name}" no es un archivo ${regla.descripcion}. Elige un archivo ${regla.descripcion}.`
  }
  if (valor.size === 0) return `"${valor.name}" está vacío. Elige otro archivo.`
  if (valor.size > regla.maxBytes) {
    const pesa = (valor.size / MB).toFixed(1)
    return `"${valor.name}" pesa ${pesa} MB y el máximo es ${limite}. Comprímelo o elige otro.`
  }
  return null
}

// ---------------------------------------------------------------------------
// 9. URL (debe empezar con https://)
// ---------------------------------------------------------------------------

export function url(valor: string): ResultadoValidacion {
  const limpio = valor.trim()
  if (limpio === '') return 'Escribe la dirección del sitio web, por ejemplo https://miempresa.ec.'
  if (/\s/.test(limpio)) return 'La dirección no puede tener espacios.'
  if (!limpio.toLowerCase().startsWith('https://')) {
    return 'La dirección debe empezar con https:// (sitio seguro), por ejemplo https://miempresa.ec.'
  }
  try {
    const parsed = new URL(limpio)
    if (!parsed.hostname.includes('.') || parsed.hostname.endsWith('.')) {
      return 'Revisa el dominio: debe ser como https://miempresa.ec.'
    }
  } catch {
    return 'Revisa la dirección: debe ser como https://miempresa.ec.'
  }
  return null
}

// ---------------------------------------------------------------------------
// 10. Consentimiento (debe marcarse activamente)
// ---------------------------------------------------------------------------

export function consentimiento(
  marcado: boolean,
  mensaje = 'Para continuar, marca la casilla para aceptar.',
): ResultadoValidacion {
  return marcado === true ? null : mensaje
}

// ---------------------------------------------------------------------------
// Código de verificación (A4)
// ---------------------------------------------------------------------------

export function codigoVerificacion(valor: string): ResultadoValidacion {
  const limpio = valor.trim()
  if (limpio === '') return 'Escribe el código de 6 dígitos que enviamos a tu correo.'
  if (!/^\d+$/.test(limpio)) return 'El código solo tiene números.'
  if (limpio.length !== 6) return `El código tiene 6 dígitos; escribiste ${limpio.length}.`
  return null
}
