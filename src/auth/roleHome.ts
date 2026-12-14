import { PATHS } from '@/app/paths'
import type { Role } from './types'

/** Pantalla de inicio de cada rol después de iniciar sesión. */
export const ROLE_HOME: Record<Role, string> = {
  candidato: PATHS.candidato.inicio,
  empresa: PATHS.empresa.inicio,
  admin: PATHS.admin.inicio,
}
