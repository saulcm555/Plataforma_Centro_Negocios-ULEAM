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

export interface SessionContextValue {
  user: SessionUser | null
  /** `true` si la sesión terminó porque la persona pulsó "Cerrar sesión" (no por falta de acceso). */
  signedOutByUser: boolean
  /** Inicia sesión con un usuario YA autenticado (la verificación de credenciales es de la Parte 2). */
  signIn: (user: SessionUser) => void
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
