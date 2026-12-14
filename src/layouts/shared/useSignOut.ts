import { useCallback } from 'react'
import { useSession } from '@/auth/sessionContext'
import { useToast } from '@/ui'

/**
 * Cierra sesión y confirma con un mensaje. La redirección al inicio la hace <RequireRole>
 * (sabe que fue un cierre voluntario), así no compite con otra navegación.
 */
export function useSignOut() {
  const { signOut } = useSession()
  const { showToast } = useToast()

  return useCallback(() => {
    signOut()
    showToast({ tone: 'info', title: 'Cerraste sesión', message: 'Vuelve cuando quieras.' })
  }, [showToast, signOut])
}
