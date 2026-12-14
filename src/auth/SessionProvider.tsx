import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { readJson, removeKey, writeJson } from '@/lib/storage'
import { SessionContext } from './sessionContext'
import { isSessionUser, type SessionUser } from './types'

export const SESSION_STORAGE_KEY = 'uleam.session.v1'

/** Mantiene la sesión simulada en localStorage para que sobreviva a recargas de página. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(() =>
    readJson(SESSION_STORAGE_KEY, isSessionUser),
  )

  const [signedOutByUser, setSignedOutByUser] = useState(false)

  const signIn = useCallback((nextUser: SessionUser) => {
    writeJson(SESSION_STORAGE_KEY, nextUser)
    setSignedOutByUser(false)
    setUser(nextUser)
  }, [])

  const signOut = useCallback(() => {
    removeKey(SESSION_STORAGE_KEY)
    setSignedOutByUser(true)
    setUser(null)
  }, [])

  const acknowledgeSignOut = useCallback(() => setSignedOutByUser(false), [])

  const value = useMemo(
    () => ({ user, signedOutByUser, signIn, signOut, acknowledgeSignOut }),
    [user, signedOutByUser, signIn, signOut, acknowledgeSignOut],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
