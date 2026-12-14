import { createContext, useContext } from 'react'
import type { SessionContextValue } from './types'

export const SessionContext = createContext<SessionContextValue | null>(null)

/** Usuario actual y acciones de sesión: `const { user, signOut } = useSession()`. */
export function useSession(): SessionContextValue {
  const context = useContext(SessionContext)
  if (!context) {
    throw new Error('useSession debe usarse dentro de <SessionProvider>.')
  }
  return context
}
