import { LogIn } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { PendingPage } from '@/app/pages/PendingPage'
import pageStyles from '@/app/pages/pages.module.css'
import { SCREENS } from '@/app/screens'
import { DEMO_USERS } from '@/auth/demoUsers'
import { ROLE_HOME } from '@/auth/roleHome'
import { useSession } from '@/auth/sessionContext'
import { ROLE_LABELS, type SessionUser } from '@/auth/types'
import type { LoginRedirectState } from '@/auth/RequireRole'
import { Button, Card } from '@/ui'

function getRedirectTarget(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'from' in state) {
    const from = (state as LoginRedirectState).from
    return typeof from === 'string' && from.startsWith('/') ? from : null
  }
  return null
}

/**
 * PARTE 2 – Lilibeth (pantalla A5). Hoy solo ofrece un acceso de demostración por rol
 * para que el equipo pueda probar los paneles. Reemplázalo por el formulario real.
 */
export default function LoginPage() {
  const { signIn } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = getRedirectTarget(location.state)

  function enterAs(user: SessionUser) {
    signIn(user)
    const target =
      redirectTo && redirectTo.startsWith(ROLE_HOME[user.rol]) ? redirectTo : ROLE_HOME[user.rol]
    navigate(target, { replace: true })
  }

  return (
    <PendingPage screen={SCREENS.ingresar} layout="public">
      <Card
        as="section"
        title="Acceso de demostración (temporal)"
        subtitle="Entra con un usuario ficticio para recorrer cada panel. Se reemplazará por el inicio de sesión real."
        titleAs="h2"
      >
        <div className={pageStyles.demoGrid}>
          {DEMO_USERS.map((user) => (
            <Button
              key={user.id}
              variant="secondary"
              icon={<LogIn size={18} />}
              onClick={() => enterAs(user)}
            >
              Entrar como {ROLE_LABELS[user.rol].toLowerCase()}
            </Button>
          ))}
        </div>
      </Card>
    </PendingPage>
  )
}
