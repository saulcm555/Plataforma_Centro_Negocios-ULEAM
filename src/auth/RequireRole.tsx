import { useEffect, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { PATHS } from '@/app/paths'
import { ROLE_HOME } from './roleHome'
import { useSession } from './sessionContext'
import type { Role } from './types'

/** Estado que recibe /ingresar para volver a la pantalla que se intentó abrir. */
export interface LoginRedirectState {
  from: string
}

interface RequireRoleProps {
  role: Role
  children: ReactNode
}

/**
 * Protege un grupo de rutas:
 * - sin sesión → envía a /ingresar recordando la ruta pedida;
 * - recién cerró sesión → envía al inicio público;
 * - con otro rol → envía al inicio de SU rol (una empresa no ve pantallas de administrador).
 */
export function RequireRole({ role, children }: RequireRoleProps) {
  const { user, signedOutByUser, acknowledgeSignOut } = useSession()
  const location = useLocation()
  const redirectingAfterSignOut = !user && signedOutByUser

  // La marca es de un solo uso: al salir del área protegida se olvida, para que una visita
  // posterior sin sesión vaya a /ingresar como corresponde.
  useEffect(() => {
    if (redirectingAfterSignOut) return acknowledgeSignOut
  }, [redirectingAfterSignOut, acknowledgeSignOut])

  if (redirectingAfterSignOut) {
    return <Navigate to={PATHS.home} replace />
  }
  if (!user) {
    const state: LoginRedirectState = { from: location.pathname + location.search }
    return <Navigate to={PATHS.ingresar} replace state={state} />
  }
  if (user.rol !== role) {
    return <Navigate to={ROLE_HOME[user.rol]} replace />
  }
  return children
}
