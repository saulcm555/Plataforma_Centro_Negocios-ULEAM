/**
 * CONTRATO DE SESIÓN compartido por todo el equipo.
 * La Parte 2 (Lilibeth) es dueña de la autenticación real; si cambia este archivo,
 * debe avisar al equipo porque lo usan los layouts y las guardas de ruta.
 */

export const ROLES = ['candidato', 'empresa', 'admin'] as const
export type Role = (typeof ROLES)[number]

export const ROLE_LABELS: Record<Role, string> = {
  candidato: 'Candidato',
  empresa: 'Empresa',
  admin: 'Administrador',
}

/** Datos mínimos del usuario en sesión (sin contraseña ni datos sensibles). */
export interface SessionUser {
  id: string
  nombre: string
  correo: string
  rol: Role
}

export interface SignInOptions {
  /**
   * `true` (por defecto): la sesión se guarda en localStorage y sobrevive a cerrar el navegador.
   * `false`: se guarda en sessionStorage y termina al cerrar la pestaña ("Recordar este dispositivo").
   */
  remember?: boolean
}

/** Resultado de `login` (ver `ResultadoLogin` en `authService.ts`). */
export type LoginResult =
  | { ok: true; usuario: SessionUser }
  | { ok: false; motivo: 'credenciales'; intentosRestantes: number }
  | { ok: false; motivo: 'bloqueado'; hasta: Date }
  | { ok: false; motivo: 'correoNoVerificado'; correo: string }

export interface SessionContextValue {
  user: SessionUser | null
  /** `true` si la sesión terminó porque la persona pulsó "Cerrar sesión" (no por falta de acceso). */
  signedOutByUser: boolean
  /**
   * Verifica correo y contraseña contra los datos simulados y, si son correctos y el correo
   * está verificado, inicia la sesión. Devuelve el motivo si no se pudo.
   */
  login: (correo: string, contrasena: string, options?: SignInOptions) => Promise<LoginResult>
  /** Cierra la sesión (alias de `signOut`). */
  logout: () => void
  /** Inicia sesión con un usuario YA autenticado (p. ej. después de verificar el correo en A4). */
  signIn: (user: SessionUser, options?: SignInOptions) => void
  signOut: () => void
  /** Olvida la marca `signedOutByUser` una vez usada (la llama <RequireRole>). */
  acknowledgeSignOut: () => void
}

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

export function isSessionUser(value: unknown): value is SessionUser {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.nombre === 'string' &&
    typeof candidate.correo === 'string' &&
    isRole(candidate.rol)
  )
}
