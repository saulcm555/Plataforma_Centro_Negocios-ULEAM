import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  ChevronDown,
  Info,
  LockKeyhole,
  LogIn,
  Mail,
  Megaphone,
  ShieldCheck,
  UserPlus,
  UserRound,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { PATHS } from '@/app/paths'
import { BLOQUEO_MINUTOS, MAX_INTENTOS } from '@/auth/authService'
import type { LoginRedirectState } from '@/auth/RequireRole'
import { ROLE_HOME } from '@/auth/roleHome'
import { useSession } from '@/auth/sessionContext'
import { ROLE_LABELS, type SessionUser } from '@/auth/types'
import { ResetDemoDataButton } from '@/data/ResetDemoDataButton'
import { Alert, Badge, Button, ButtonLink, Checkbox, PageHeader, TextField, useToast } from '@/ui'
import { useForm, validar } from '@/validation'
import { AuthSplit, type Beneficio } from './AuthSplit'
import styles from './auth.module.css'

/** Contraseña común de las cuentas de prueba (datos ficticios, ver README). */
export const DEMO_PASSWORD = 'Demo#2026uleam'

interface CuentaPrueba {
  rol: string
  correo: string
}

const CUENTA_CANDIDATO: CuentaPrueba = { rol: 'Candidato', correo: 'candidato@demo.ec' }
const CUENTA_EMPRESA: CuentaPrueba = { rol: 'Empresa aprobada', correo: 'empresa@demo.ec' }
const CUENTA_PENDIENTE: CuentaPrueba = { rol: 'Empresa pendiente', correo: 'pendiente@demo.ec' }
const CUENTA_ADMIN: CuentaPrueba = { rol: 'Administrador', correo: 'admin@demo.ec' }

const BENEFICIOS_EMPRESA: readonly Beneficio[] = [
  { icon: BadgeCheck, text: 'Empresa verificada por el Centro de Negocios' },
  { icon: Megaphone, text: 'Publica vacantes y pasantías para talento ULEAM' },
  { icon: Users, text: 'Gestiona a tus postulantes en un solo lugar' },
]

/**
 * Textos y enlaces de cada acceso. Es la misma pantalla y la misma cuenta: el acceso empresarial
 * solo cambia el mensaje, las cuentas de prueba y lleva al registro de empresa en vez del general.
 */
const VARIANTES = {
  general: {
    panel: {
      panelTitle: 'Bienvenido/a de nuevo',
      panelText: 'Ingresa para revisar tus postulaciones, vacantes y procesos.',
    },
    overline: 'Tu portal profesional',
    titulo: 'Inicia sesión',
    descripcion: 'Usa el correo con el que te registraste.',
    registro: { to: PATHS.registro, label: 'Crear una cuenta nueva', icon: UserPlus },
    alterno: {
      pregunta: '¿Eres empresa?',
      label: 'Portal empresarial',
      to: PATHS.accesoEmpresa,
      icon: Building2,
    },
    cuentas: [CUENTA_CANDIDATO, CUENTA_EMPRESA, CUENTA_PENDIENTE, CUENTA_ADMIN],
  },
  empresa: {
    panel: {
      eyebrow: 'Portal empresarial',
      panelTitle: 'Encuentra talento ULEAM',
      panelText: 'Publica vacantes y pasantías, y da seguimiento a cada postulación.',
      benefits: BENEFICIOS_EMPRESA,
    },
    overline: 'Portal empresarial',
    titulo: 'Ingresa como empresa',
    descripcion: 'Usa el correo con el que registraste tu empresa.',
    registro: { to: PATHS.registroEmpresa, label: 'Registrar mi empresa', icon: Building2 },
    alterno: {
      pregunta: '¿Buscas empleo?',
      label: 'Acceso para candidatos',
      to: PATHS.ingresar,
      icon: UserRound,
    },
    cuentas: [CUENTA_EMPRESA, CUENTA_PENDIENTE],
  },
} as const

export type VarianteLogin = keyof typeof VARIANTES

type AvisoLogin =
  { tipo: 'credenciales'; intentosRestantes: number } | { tipo: 'bloqueado'; hasta: Date }

function getRedirectTarget(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'from' in state) {
    const from = (state as LoginRedirectState).from
    return typeof from === 'string' && from.startsWith('/') ? from : null
  }
  return null
}

function horaCorta(fecha: Date): string {
  return fecha.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })
}

/** PARTE 2 – Lilibeth · A5 Iniciar sesión (y A6 Acceso para empresas con `variante="empresa"`). */
export function LoginForm({ variante = 'general' }: { variante?: VarianteLogin }) {
  const textos = VARIANTES[variante]
  const { user, login } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const { showToast } = useToast()
  const redirectTo = getRedirectTarget(location.state)
  const [aviso, setAviso] = useState<AvisoLogin | null>(null)
  // Correo de la cuenta de prueba que está ingresando (muestra la carga en su botón «Usar»).
  const [ingresandoCon, setIngresandoCon] = useState<string | null>(null)

  const form = useForm({
    valoresIniciales: { correo: '', contrasena: '', recordar: false },
    reglas: {
      correo: (valor) => validar.correo(valor),
      contrasena: (valor) => (valor === '' ? 'Escribe tu contraseña.' : null),
    },
  })

  // Con sesión abierta no tiene sentido mostrar el formulario: va a su pantalla (o a la que pidió).
  if (user) {
    return <Navigate to={destinoPara(user, redirectTo)} replace />
  }

  /** Ingreso compartido por el formulario y por los botones «Usar» de las cuentas de prueba. */
  async function ingresar({
    correo,
    contrasena,
    recordar,
  }: {
    correo: string
    contrasena: string
    recordar: boolean
  }) {
    setAviso(null)
    const resultado = await login(correo, contrasena, { remember: recordar })
    if (resultado.ok) {
      showToast({
        tone: 'success',
        title: `¡Hola, ${resultado.usuario.nombre}!`,
        message: `Ingresaste como ${ROLE_LABELS[resultado.usuario.rol].toLowerCase()}.`,
      })
      return // El <Navigate> de arriba lleva a la pantalla de su rol.
    }
    if (resultado.motivo === 'correoNoVerificado') {
      showToast({
        tone: 'info',
        title: 'Verifica tu correo',
        message: 'Antes de ingresar, confirma tu correo con el código de 6 dígitos.',
      })
      navigate(PATHS.verificarCorreo)
      return
    }
    if (resultado.motivo === 'bloqueado') {
      setAviso({ tipo: 'bloqueado', hasta: resultado.hasta })
      form.setError('contrasena', undefined)
      return
    }
    setAviso({ tipo: 'credenciales', intentosRestantes: resultado.intentosRestantes })
    form.setError('contrasena', 'Revisa mayúsculas y minúsculas.')
    document.getElementById('login-contrasena')?.focus()
  }

  const enviar = form.handleSubmit(ingresar)

  /**
   * Cuenta de prueba: entra directamente, sin pasar por «Iniciar sesión». También rellena el
   * formulario, para que si el ingreso falla (p. ej., cuenta bloqueada) se vea con qué datos.
   */
  async function usarCuenta(correo: string) {
    if (ingresandoCon) return
    const valores = { correo, contrasena: DEMO_PASSWORD, recordar: form.valores.recordar }
    form.reset(valores)
    setIngresandoCon(correo)
    try {
      await ingresar(valores)
    } finally {
      setIngresandoCon(null)
    }
  }

  const RegistroIcon = textos.registro.icon
  const AlternoIcon = textos.alterno.icon

  return (
    <AuthSplit {...textos.panel}>
      <div className={styles.topRow}>
        <Link to={PATHS.home} className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          Volver al inicio
        </Link>
        {/* Acceso del otro público como «chip»: ícono, recuadro y toda la frase clicable. */}
        <Link to={textos.alterno.to} className={styles.altAccess}>
          <span className={styles.altIcon} aria-hidden="true">
            <AlternoIcon size={16} />
          </span>
          <span>
            <span className={styles.altQuestion}>{textos.alterno.pregunta} </span>
            <strong>{textos.alterno.label}</strong>
          </span>
          <ArrowRight size={16} aria-hidden="true" className={styles.altArrow} />
        </Link>
      </div>

      <div className={styles.formColumn}>
        <PageHeader
          overline={textos.overline}
          title={textos.titulo}
          description={textos.descripcion}
        />

        {redirectTo && !aviso && (
          <Alert tone="info">Inicia sesión para continuar a la pantalla que abriste.</Alert>
        )}

        {aviso?.tipo === 'credenciales' && (
          <Alert tone="danger" title="Correo o contraseña incorrectos" live>
            Verifica tus datos. Tras {MAX_INTENTOS} intentos fallidos la cuenta se bloquea{' '}
            {BLOQUEO_MINUTOS} minutos. Te{' '}
            {aviso.intentosRestantes === 1
              ? 'queda 1 intento'
              : `quedan ${aviso.intentosRestantes} intentos`}
            .
          </Alert>
        )}
        {aviso?.tipo === 'bloqueado' && (
          <Alert tone="danger" title="Cuenta bloqueada temporalmente" live>
            Por seguridad bloqueamos el ingreso con este correo durante {BLOQUEO_MINUTOS} minutos.
            Podrás intentarlo de nuevo a las {horaCorta(aviso.hasta)}.
          </Alert>
        )}

        <form className={styles.form} onSubmit={enviar} noValidate>
          <TextField
            id="login-correo"
            label="Correo electrónico"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="nombre@correo.ec"
            icon={<Mail size={18} />}
            required
            {...form.campo('correo')}
          />
          <TextField
            id="login-contrasena"
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            placeholder="Ingresa tu contraseña"
            icon={<LockKeyhole size={18} />}
            required
            revealable
            {...form.campo('contrasena')}
          />
          <div className={styles.row}>
            <Checkbox label="Recordar este dispositivo" {...form.casilla('recordar')} />
            <Button
              variant="tertiary"
              size="sm"
              onClick={() =>
                showToast({
                  tone: 'info',
                  title: 'Recuperación simulada',
                  message:
                    'En este prototipo no se envían correos. Usa una de las cuentas de prueba.',
                })
              }
            >
              ¿Olvidaste tu contraseña?
            </Button>
          </div>
          <Button
            id="login-submit"
            type="submit"
            fullWidth
            loading={form.enviando}
            icon={<LogIn size={18} />}
          >
            Iniciar sesión
          </Button>
        </form>

        <div className={styles.divider} aria-hidden="true">
          <span>o</span>
        </div>

        <ButtonLink
          to={textos.registro.to}
          variant="secondary"
          fullWidth
          icon={<RegistroIcon size={18} />}
        >
          {textos.registro.label}
        </ButtonLink>

        {variante === 'empresa' && (
          <p className={styles.note}>
            <Info size={16} aria-hidden="true" />
            Podrás publicar vacantes cuando el Centro de Negocios verifique tu empresa (máximo 48
            horas laborables).
          </p>
        )}

        <section className={styles.demoBox} aria-labelledby="cuentas-prueba">
          <details open>
            <summary className={styles.demoSummary}>
              <Info size={18} aria-hidden="true" className={styles.demoInfo} />
              <span id="cuentas-prueba" className={styles.demoTitle}>
                Cuentas de prueba
              </span>
              <Badge tone="neutral">Demo</Badge>
              <ChevronDown size={18} aria-hidden="true" className={styles.demoChevron} />
            </summary>
            <div className={styles.demoContent}>
              <p className={styles.demoNote}>Datos ficticios para explorar el portal.</p>
              <ul className={styles.demoList}>
                {textos.cuentas.map((cuenta) => (
                  <li key={cuenta.correo}>
                    <span className={styles.demoAccount}>
                      <strong>{cuenta.rol}</strong>
                      <span className={styles.mono}>{cuenta.correo}</span>
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void usarCuenta(cuenta.correo)}
                      loading={ingresandoCon === cuenta.correo}
                      disabled={ingresandoCon !== null && ingresandoCon !== cuenta.correo}
                      aria-label={`Ingresar con la cuenta de ${cuenta.rol.toLowerCase()}`}
                    >
                      Usar
                      <ArrowRight size={14} aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
              <p className={styles.demoNote}>
                Contraseña para todas: <span className={styles.mono}>{DEMO_PASSWORD}</span>. No son
                contraseñas reales: se guardan con un hash simulado solo en este navegador.
              </p>
              <ResetDemoDataButton />
            </div>
          </details>
        </section>

        <p className={styles.trust}>
          <ShieldCheck size={16} aria-hidden="true" />
          Un espacio seguro para tu futuro profesional
        </p>
      </div>
    </AuthSplit>
  )
}

export default function LoginPage() {
  return <LoginForm />
}

/** Vuelve a la ruta que pidió (si es de su rol) o va al inicio de su rol. */
function destinoPara(user: SessionUser, redirectTo: string | null): string {
  const home = ROLE_HOME[user.rol]
  return redirectTo && redirectTo.startsWith(home) ? redirectTo : home
}
