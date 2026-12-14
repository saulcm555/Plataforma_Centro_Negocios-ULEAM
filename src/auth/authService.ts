/**
 * AUTENTICACIÓN SIMULADA (Parte 2 – Lilibeth): inicio de sesión, bloqueo por intentos,
 * registro de cuentas y verificación de correo. No hay servidor: todo vive en el navegador.
 *
 * Las pantallas normalmente usan `useSession().login(...)`; este módulo expone las piezas
 * para A3/B1 (registrar la cuenta) y A4 (verificar el correo).
 */
import { RepositoryError, usuariosRepo, type Rol, type Usuario } from '@/data'
import { hashContrasena, verificarContrasena } from './password'
import type { LoginResult, SessionUser } from './types'

export const MAX_INTENTOS = 5
export const BLOQUEO_MINUTOS = 15
/** Código fijo de la verificación simulada (se muestra en A4: no se envían correos reales). */
export const CODIGO_DEMO = '123456'
export const REENVIO_SEGUNDOS = 60

const INTENTOS_KEY = 'uleam.auth.intentos.v1'
const VERIFICACION_KEY = 'uleam.auth.verificacion.v1'

// ---------------------------------------------------------------------------
// Almacenamiento auxiliar (nunca lanza errores)
// ---------------------------------------------------------------------------

function leer<T>(storage: Storage, key: string): T | null {
  try {
    const raw = storage.getItem(key)
    return raw === null ? null : (JSON.parse(raw) as T)
  } catch {
    return null
  }
}

function escribir(storage: Storage, key: string, value: unknown): void {
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.warn(`[auth] No se pudo guardar "${key}".`, error)
  }
}

function borrar(storage: Storage, key: string): void {
  try {
    storage.removeItem(key)
  } catch {
    // Sin acceso al almacenamiento: no hay nada que borrar.
  }
}

export function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase()
}

export function aSessionUser(usuario: Usuario): SessionUser {
  return { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol }
}

// ---------------------------------------------------------------------------
// Intentos fallidos y bloqueo temporal (5 intentos → 15 minutos)
// ---------------------------------------------------------------------------

interface RegistroIntentos {
  fallidos: number
  /** Fecha ISO hasta la que la cuenta está bloqueada. */
  bloqueadoHasta?: string
}

type TablaIntentos = Record<string, RegistroIntentos>

function leerIntentos(): TablaIntentos {
  return leer<TablaIntentos>(window.localStorage, INTENTOS_KEY) ?? {}
}

function guardarIntentos(correo: string, registro: RegistroIntentos | null) {
  const tabla = leerIntentos()
  if (registro) tabla[correo] = registro
  else delete tabla[correo]
  escribir(window.localStorage, INTENTOS_KEY, tabla)
}

/** Fecha hasta la que el correo está bloqueado, o `null` si puede intentar. */
export function bloqueoActivo(correo: string, ahora = new Date()): Date | null {
  const hasta = leerIntentos()[normalizarCorreo(correo)]?.bloqueadoHasta
  if (!hasta) return null
  const fecha = new Date(hasta)
  return fecha.getTime() > ahora.getTime() ? fecha : null
}

// ---------------------------------------------------------------------------
// Inicio de sesión
// ---------------------------------------------------------------------------

export type ResultadoLogin = LoginResult

/**
 * Comprueba correo y contraseña. No revela si el correo existe (mismo mensaje en ambos casos).
 * Si la cuenta no verificó su correo, deja preparada la verificación (A4) y no inicia sesión.
 */
export async function autenticar(
  correoIngresado: string,
  contrasena: string,
  ahora = new Date(),
): Promise<ResultadoLogin> {
  const correo = normalizarCorreo(correoIngresado)
  const usuario = await usuariosRepo.find((u) => u.correo === correo)

  const hasta = bloqueoActivo(correo, ahora)
  if (hasta) return { ok: false, motivo: 'bloqueado', hasta }

  const valida = usuario
    ? verificarContrasena(contrasena, usuario.id, usuario.contrasenaHash)
    : false
  if (!usuario || !valida) {
    const previos = leerIntentos()[correo]
    // Si había un bloqueo vencido, el conteo vuelve a empezar.
    const fallidos = (previos?.bloqueadoHasta ? 0 : (previos?.fallidos ?? 0)) + 1
    if (fallidos >= MAX_INTENTOS) {
      const bloqueo = new Date(ahora.getTime() + BLOQUEO_MINUTOS * 60_000)
      guardarIntentos(correo, { fallidos: 0, bloqueadoHasta: bloqueo.toISOString() })
      return { ok: false, motivo: 'bloqueado', hasta: bloqueo }
    }
    guardarIntentos(correo, { fallidos })
    return { ok: false, motivo: 'credenciales', intentosRestantes: MAX_INTENTOS - fallidos }
  }

  guardarIntentos(correo, null)
  if (!usuario.correoVerificado) {
    iniciarVerificacion(usuario.correo, ahora)
    return { ok: false, motivo: 'correoNoVerificado', correo: usuario.correo }
  }
  return { ok: true, usuario: aSessionUser(usuario) }
}

// ---------------------------------------------------------------------------
// Registro de cuentas (lo usan A3 – Parte 3 y B1 – Parte 4)
// ---------------------------------------------------------------------------

export interface DatosNuevaCuenta {
  nombre: string
  correo: string
  /** Contraseña ya validada con `validar.contrasena`; aquí solo se guarda su hash. */
  contrasena: string
  rol: Rol
}

export async function existeCorreo(correo: string): Promise<boolean> {
  const normalizado = normalizarCorreo(correo)
  return (await usuariosRepo.find((u) => u.correo === normalizado)) !== null
}

/**
 * Crea la cuenta con el correo SIN verificar y prepara la verificación (A4).
 * Lanza `RepositoryError` si el correo ya está registrado (muéstralo junto al campo correo).
 *
 *   const usuario = await registrarUsuario({ nombre, correo, contrasena, rol: 'candidato' })
 *   navigate(PATHS.verificarCorreo)
 */
export async function registrarUsuario(datos: DatosNuevaCuenta): Promise<Usuario> {
  const correo = normalizarCorreo(datos.correo)
  if (await existeCorreo(correo)) {
    throw new RepositoryError(
      'Ya existe una cuenta con este correo. Inicia sesión o usa otro correo.',
    )
  }
  const id = `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  const usuario = await usuariosRepo.create({
    id,
    correo,
    nombre: datos.nombre.trim(),
    rol: datos.rol,
    contrasenaHash: hashContrasena(datos.contrasena, id),
    correoVerificado: false,
    creadoEn: new Date().toISOString(),
  })
  iniciarVerificacion(correo)
  return usuario
}

// ---------------------------------------------------------------------------
// Verificación de correo simulada (A4)
// ---------------------------------------------------------------------------

export interface VerificacionPendiente {
  correo: string
  /** Fecha ISO del último envío del código (para la espera de 60 s). */
  enviadoEn: string
}

/** Marca que se "envió" un código al correo. Se guarda en sessionStorage (sobrevive a recargas). */
export function iniciarVerificacion(correo: string, ahora = new Date()): void {
  const pendiente: VerificacionPendiente = {
    correo: normalizarCorreo(correo),
    enviadoEn: ahora.toISOString(),
  }
  escribir(window.sessionStorage, VERIFICACION_KEY, pendiente)
}

export function obtenerVerificacionPendiente(): VerificacionPendiente | null {
  const pendiente = leer<VerificacionPendiente>(window.sessionStorage, VERIFICACION_KEY)
  return pendiente &&
    typeof pendiente.correo === 'string' &&
    typeof pendiente.enviadoEn === 'string'
    ? pendiente
    : null
}

export function cancelarVerificacion(): void {
  borrar(window.sessionStorage, VERIFICACION_KEY)
}

/** Segundos que faltan para poder reenviar el código (0 si ya se puede). */
export function segundosParaReenviar(ahora = new Date()): number {
  const pendiente = obtenerVerificacionPendiente()
  if (!pendiente) return 0
  const transcurridos = (ahora.getTime() - new Date(pendiente.enviadoEn).getTime()) / 1000
  return Math.max(0, Math.ceil(REENVIO_SEGUNDOS - transcurridos))
}

/** "Reenvía" el código si ya pasó la espera. Devuelve los segundos de espera restantes (0 = enviado). */
export function reenviarCodigo(ahora = new Date()): number {
  const pendiente = obtenerVerificacionPendiente()
  const espera = segundosParaReenviar(ahora)
  if (!pendiente || espera > 0) return espera
  iniciarVerificacion(pendiente.correo, ahora)
  return 0
}

export type ResultadoVerificacion =
  { ok: true; usuario: SessionUser } | { ok: false; mensaje: string }

/** Comprueba el código; si es correcto, activa la cuenta y devuelve el usuario para iniciar sesión. */
export async function verificarCodigo(codigo: string): Promise<ResultadoVerificacion> {
  const pendiente = obtenerVerificacionPendiente()
  if (!pendiente) {
    return { ok: false, mensaje: 'No hay una verificación pendiente. Inicia sesión de nuevo.' }
  }
  const usuario = await usuariosRepo.find((u) => u.correo === pendiente.correo)
  if (!usuario) {
    cancelarVerificacion()
    return {
      ok: false,
      mensaje: 'No encontramos la cuenta de este correo. Vuelve a registrarte.',
    }
  }
  if (codigo.trim() !== CODIGO_DEMO) {
    return {
      ok: false,
      mensaje: 'El código no es correcto. Revisa los 6 dígitos o solicita uno nuevo.',
    }
  }
  const verificado = await usuariosRepo.update(usuario.id, { correoVerificado: true })
  cancelarVerificacion()
  return { ok: true, usuario: aSessionUser(verificado) }
}

/** Oculta parte del correo para mostrarlo en pantalla: "maria@correo.ec" → "m••••@correo.ec". */
export function enmascararCorreo(correo: string): string {
  const [local = '', dominio = ''] = correo.split('@')
  if (!dominio) return correo
  return `${local.charAt(0)}${'•'.repeat(Math.max(local.length - 1, 3))}@${dominio}`
}
