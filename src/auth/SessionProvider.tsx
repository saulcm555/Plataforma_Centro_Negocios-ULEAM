import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { readJson, removeKey, writeJson } from '@/lib/storage'
import { autenticar } from './authService'
import { SessionContext } from './sessionContext'
import { isSessionUser, type SessionUser, type SignInOptions } from './types'

export const SESSION_STORAGE_KEY = 'uleam.session.v1'

/** Sesión "no recordada": vive en sessionStorage y termina al cerrar la pestaña. */
function readTabSession(): SessionUser | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    return isSessionUser(parsed) ? parsed : null
  } catch {
    return null
  }
}

function writeTabSession(user: SessionUser | null) {
  try {
    if (user) window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user))
    else window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
  } catch (error) {
    console.warn('[sesión] No se pudo usar sessionStorage.', error)
  }
}

/** Mantiene la sesión simulada en el navegador para que sobreviva a recargas de página. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(
    () => readJson(SESSION_STORAGE_KEY, isSessionUser) ?? readTabSession(),
  )

  const [signedOutByUser, setSignedOutByUser] = useState(false)

  const signIn = useCallback((nextUser: SessionUser, options: SignInOptions = {}) => {
    const remember = options.remember ?? true
    if (remember) {
      writeJson(SESSION_STORAGE_KEY, nextUser)
      writeTabSession(null)
    } else {
      removeKey(SESSION_STORAGE_KEY)
      writeTabSession(nextUser)
    }
    setSignedOutByUser(false)
    setUser(nextUser)
  }, [])

  const signOut = useCallback(() => {
    removeKey(SESSION_STORAGE_KEY)
    writeTabSession(null)
    setSignedOutByUser(true)
    setUser(null)
  }, [])

  const login = useCallback(
    async (correo: string, contrasena: string, options?: SignInOptions) => {
      const result = await autenticar(correo, contrasena)
      if (result.ok) signIn(result.usuario, options)
      return result
    },
    [signIn],
  )

  const acknowledgeSignOut = useCallback(() => setSignedOutByUser(false), [])

  const value = useMemo(
    () => ({
      user,
      signedOutByUser,
      login,
      logout: signOut,
      signIn,
      signOut,
      acknowledgeSignOut,
    }),
    [user, signedOutByUser, login, signIn, signOut, acknowledgeSignOut],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
