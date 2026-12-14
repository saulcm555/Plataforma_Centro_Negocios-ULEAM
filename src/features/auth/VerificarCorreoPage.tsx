import { ArrowLeft, Check, CircleAlert, Clock, Mail, MailQuestion } from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Link, useNavigate } from 'react-router'
import { PATHS } from '@/app/paths'
import {
  cancelarVerificacion,
  CODIGO_DEMO,
  enmascararCorreo,
  obtenerVerificacionPendiente,
  reenviarCodigo,
  segundosParaReenviar,
  verificarCodigo,
} from '@/auth/authService'
import { ROLE_HOME } from '@/auth/roleHome'
import { useSession } from '@/auth/sessionContext'
import { Alert, Button, ButtonLink, EmptyState, Stepper, useToast } from '@/ui'
import { validar } from '@/validation'
import { AuthSplit } from './AuthSplit'
import styles from './auth.module.css'

const LONGITUD = 6
const PASOS = ['Tipo de cuenta', 'Datos personales', 'Verificar correo'] as const

function mmss(segundos: number): string {
  const m = Math.floor(segundos / 60)
  const s = segundos % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** PARTE 2 – Lilibeth · A4 Verificación de correo (simulada). */
export default function VerificarCorreoPage() {
  const { signIn } = useSession()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [pendiente] = useState(obtenerVerificacionPendiente)
  const [digitos, setDigitos] = useState<string[]>(() => Array<string>(LONGITUD).fill(''))
  const [error, setError] = useState<string | null>(null)
  const [verificando, setVerificando] = useState(false)
  const [espera, setEspera] = useState(() => segundosParaReenviar())
  const inputsRef = useRef<(HTMLInputElement | null)[]>([])

  // Cuenta regresiva para "Reenviar código" (60 s).
  useEffect(() => {
    if (espera <= 0) return
    const timer = window.setInterval(() => setEspera(segundosParaReenviar()), 1000)
    return () => window.clearInterval(timer)
  }, [espera])

  if (!pendiente) {
    return (
      <AuthSplit
        panelTitle="Un último paso"
        panelText="Verificamos tu correo para proteger tu cuenta y tus postulaciones."
      >
        <EmptyState
          titleAs="h1"
          icon={MailQuestion}
          title="No hay una verificación pendiente"
          description="Esta pantalla aparece después de crear tu cuenta o al ingresar con un correo sin verificar."
          actions={
            <>
              <ButtonLink to={PATHS.ingresar}>Iniciar sesión</ButtonLink>
              <ButtonLink to={PATHS.registro} variant="secondary">
                Crear una cuenta
              </ButtonLink>
            </>
          }
        />
      </AuthSplit>
    )
  }

  const correo = pendiente.correo
  const codigo = digitos.join('')

  function enfocar(indice: number) {
    inputsRef.current[Math.min(Math.max(indice, 0), LONGITUD - 1)]?.focus()
  }

  function escribirDesde(indice: number, texto: string) {
    const nuevos = texto
      .replace(/\D/g, '')
      .slice(0, LONGITUD - indice)
      .split('')
    if (nuevos.length === 0) return
    setDigitos((previos) => {
      const siguiente = [...previos]
      nuevos.forEach((d, i) => {
        siguiente[indice + i] = d
      })
      return siguiente
    })
    setError(null)
    enfocar(indice + nuevos.length)
  }

  function onKeyDown(indice: number, event: KeyboardEvent<HTMLInputElement>) {
    if (/^\d$/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Cada dígito reemplaza el de la casilla y pasa a la siguiente (aunque se escriba rápido).
      event.preventDefault()
      escribirDesde(indice, event.key)
    } else if (event.key === 'Backspace' && event.currentTarget.value === '' && indice > 0) {
      event.preventDefault()
      setDigitos((previos) => previos.map((d, i) => (i === indice - 1 ? '' : d)))
      enfocar(indice - 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      enfocar(indice - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      enfocar(indice + 1)
    }
  }

  function onPaste(indice: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault()
    escribirDesde(indice, event.clipboardData.getData('text'))
  }

  async function verificar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (verificando) return
    const errorFormato = validar.codigoVerificacion(codigo)
    if (errorFormato) {
      setError(errorFormato)
      enfocar(digitos.findIndex((d) => d === ''))
      return
    }
    setVerificando(true)
    try {
      const resultado = await verificarCodigo(codigo)
      if (!resultado.ok) {
        setError(resultado.mensaje)
        enfocar(0)
        return
      }
      signIn(resultado.usuario)
      showToast({
        tone: 'success',
        title: 'Correo verificado',
        message: 'Tu cuenta está activa. ¡Bienvenido/a a la plataforma!',
      })
      navigate(ROLE_HOME[resultado.usuario.rol], { replace: true })
    } catch {
      setError('No pudimos verificar el código. Inténtalo de nuevo.')
    } finally {
      setVerificando(false)
    }
  }

  function reenviar() {
    const restante = reenviarCodigo()
    setEspera(restante > 0 ? restante : segundosParaReenviar())
    if (restante === 0) {
      setDigitos(Array<string>(LONGITUD).fill(''))
      setError(null)
      enfocar(0)
      showToast({
        tone: 'info',
        title: 'Código reenviado',
        message: `Simulación: usa el código de prueba ${CODIGO_DEMO}.`,
      })
    }
  }

  function usarOtroCorreo() {
    cancelarVerificacion()
    navigate(PATHS.ingresar, { replace: true })
  }

  const errorId = 'codigo-error'

  return (
    <AuthSplit
      panelTitle="Un último paso"
      panelText="Verificamos tu correo para proteger tu cuenta y tus postulaciones."
    >
      <div className={styles.topRow}>
        <Link to={PATHS.home} className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          Volver al inicio
        </Link>
      </div>

      <div className={styles.stepper}>
        <Stepper steps={PASOS} current={2} />
      </div>

      <form className={styles.card} onSubmit={verificar} noValidate>
        <span className={styles.cardIcon} aria-hidden="true">
          <Mail size={24} />
        </span>
        <header className={styles.header}>
          <h1 className={styles.title}>Revisa tu correo</h1>
          <p className={styles.subtitle}>
            Enviamos un código de 6 dígitos a <strong>{enmascararCorreo(correo)}</strong>. Ingrésalo
            para activar tu cuenta.
          </p>
        </header>

        <fieldset className={styles.codeFieldset}>
          <legend className={`${styles.codeLegend} visually-hidden`}>
            Código de verificación de 6 dígitos
          </legend>
          <div className={styles.codeInputs}>
            {digitos.map((digito, indice) => (
              <input
                // Las casillas son fijas (6) y nunca cambian de orden.
                // oxlint-disable-next-line react/no-array-index-key
                key={indice}
                ref={(el) => {
                  inputsRef.current[indice] = el
                }}
                className={styles.digit}
                name={indice === 0 ? 'codigo' : undefined}
                value={digito}
                inputMode="numeric"
                autoComplete={indice === 0 ? 'one-time-code' : 'off'}
                maxLength={LONGITUD}
                aria-label={`Dígito ${indice + 1} de ${LONGITUD}`}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => {
                  const valor = event.target.value.replace(/\D/g, '')
                  if (valor === '') {
                    setDigitos((previos) => previos.map((d, i) => (i === indice ? '' : d)))
                  } else {
                    // Si la casilla ya tenía un dígito, se quita para quedarse solo con lo nuevo.
                    // Varios dígitos a la vez (escritura rápida o autocompletado del celular)
                    // se reparten en las casillas siguientes.
                    const nuevos =
                      digito !== '' && valor.length > 1 ? valor.replace(digito, '') : valor
                    escribirDesde(indice, nuevos || valor)
                  }
                }}
                onKeyDown={(event) => onKeyDown(indice, event)}
                onPaste={(event) => onPaste(indice, event)}
                onFocus={(event) => event.target.select()}
              />
            ))}
          </div>
          {error && (
            <p id={errorId} className={styles.codeError} role="alert">
              <CircleAlert size={16} aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}
        </fieldset>

        <div className={styles.alignStart}>
          <Alert tone="info" title="Simulación de verificación">
            Este prototipo no envía correos reales. Usa el código de prueba {CODIGO_DEMO}.
          </Alert>
        </div>

        <Button type="submit" fullWidth loading={verificando} icon={<Check size={18} />}>
          Verificar correo
        </Button>

        <div className={styles.resend} aria-live="polite">
          {espera > 0 ? (
            <>
              <Clock size={16} aria-hidden="true" />
              <span>¿No llegó? Podrás reenviar el código en {mmss(espera)}</span>
            </>
          ) : (
            <>
              <span>¿No llegó?</span>
              <Button variant="tertiary" size="sm" onClick={reenviar}>
                Reenviar código
              </Button>
            </>
          )}
        </div>

        <Button variant="tertiary" size="sm" onClick={usarOtroCorreo}>
          Usar otro correo electrónico
        </Button>
      </form>
    </AuthSplit>
  )
}
