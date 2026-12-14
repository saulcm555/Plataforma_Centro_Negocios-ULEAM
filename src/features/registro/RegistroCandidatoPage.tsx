import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { PATHS } from '@/app/paths'
import { existeCorreo } from '@/auth'
import { RepositoryError } from '@/data'
import { AuthSplit } from '@/features/auth/AuthSplit'
import { Alert, Button, ButtonLink, PageHeader, Select, Stepper, TextField, useToast } from '@/ui'
import { useForm } from '@/validation'
import { BarraRegistro } from './BarraRegistro'
import { Consentimientos } from './Consentimientos'
import { Fortaleza } from './Fortaleza'
import {
  carreras,
  datosIniciales,
  erroresDuplicado,
  existeCedula,
  registrarCandidato,
  reglasPorPaso,
  type DatosRegistro,
} from './registroCandidato'
import styles from './Candidato.module.css'
import comun from './registro.module.css'

const pasos = ['Datos personales', 'Cuenta', 'Consentimientos'] as const
const descripciones = [
  'Los campos con * son obligatorios. Usa datos ficticios en este prototipo.',
  'Usa un correo de prueba y una contraseña que no utilices en otros sitios.',
  'Revisa los documentos. Las dos casillas con * son obligatorias.',
] as const
const condiciones = [
  { value: 'estudiante', label: 'Estudiante' },
  { value: 'graduado', label: 'Graduado/a' },
]
type Paso = 0 | 1 | 2

export default function RegistroCandidatoPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [paso, setPaso] = useState<Paso>(0)
  const [aviso, setAviso] = useState('')
  const formulario = useRef<HTMLFormElement>(null)
  const foco = useRef<string | null>(null)
  const form = useForm<DatosRegistro>({
    valoresIniciales: datosIniciales(params.get('tipo') === 'graduado' ? 'graduado' : 'estudiante'),
    reglas: reglasPorPaso[paso],
  })
  const { campo, valores, enviando, errores } = form
  const totalErrores = Object.keys(errores).length

  // Espera a que React monte los campos del nuevo paso y quite el bloqueo de envío.
  useEffect(() => {
    if (!enviando && foco.current) {
      formulario.current?.querySelector<HTMLElement>(foco.current)?.focus()
      foco.current = null
    }
  })

  function irA(destino: Paso) {
    setAviso('')
    form.reset(valores)
    foco.current = '[tabindex="-1"]'
    setPaso(destino)
  }

  function duplicado(nombre: keyof typeof erroresDuplicado) {
    setPaso(nombre === 'cedula' ? 0 : 1)
    form.setError(nombre, erroresDuplicado[nombre])
    foco.current = `[name="${nombre}"]`
  }

  async function enviar(datos: DatosRegistro) {
    setAviso('')
    try {
      if (paso === 0) {
        if (await existeCedula(datos.cedula)) return duplicado('cedula')
        return irA(1)
      }
      if (paso === 1) {
        if (await existeCorreo(datos.correo)) return duplicado('correo')
        return irA(2)
      }
      const repetido = await registrarCandidato(datos)
      if (repetido) return duplicado(repetido)
      showToast({
        tone: 'success',
        title: 'Cuenta creada',
        message: 'Verifica tu correo para activarla.',
      })
      navigate(PATHS.verificarCorreo, { replace: true })
    } catch (error) {
      setAviso(
        error instanceof RepositoryError
          ? error.message
          : 'No pudimos completar este paso. Vuelve a intentarlo.',
      )
    }
  }

  return (
    <AuthSplit
      panelTitle="Crea tu perfil profesional"
      panelText="Completa tus datos básicos. Usaremos esta información para tu hoja de vida estandarizada."
    >
      <BarraRegistro />
      <Stepper steps={pasos} current={paso} />
      <form
        ref={formulario}
        onSubmit={(event) => form.handleSubmit(enviar)(event)}
        noValidate
        aria-busy={enviando}
      >
        <div tabIndex={-1} className={styles.encabezado}>
          <PageHeader title={pasos[paso]} description={descripciones[paso]} />
        </div>
        <fieldset className={comun.columna} disabled={enviando}>
          <legend className="visually-hidden">{pasos[paso]}</legend>
          {aviso && (
            <Alert live tone="danger" title="No se completó el registro">
              {aviso}
            </Alert>
          )}
          {totalErrores > 0 && (
            <Alert live tone="danger">
              {totalErrores === 1
                ? 'Revisa el campo indicado antes de continuar.'
                : `Revisa los ${totalErrores} campos indicados antes de continuar.`}
            </Alert>
          )}
          {paso === 0 && (
            <div className={styles.campos}>
              <TextField label="Nombres" autoComplete="given-name" required {...campo('nombres')} />
              <TextField
                label="Apellidos"
                autoComplete="family-name"
                required
                {...campo('apellidos')}
              />
              <TextField
                label="Cédula de identidad"
                inputMode="numeric"
                hint="10 dígitos, sin guiones."
                required
                {...campo('cedula')}
              />
              <TextField
                label="Fecha de nacimiento"
                autoComplete="bday"
                placeholder="dd/mm/aaaa"
                hint="Formato dd/mm/aaaa."
                required
                {...campo('fechaNacimiento')}
              />
              <TextField
                label="Celular"
                type="tel"
                autoComplete="tel-national"
                hint="10 dígitos que empiezan con 09."
                required
                {...campo('celular')}
              />
              <Select label="Condición" options={condiciones} required {...campo('tipo')} />
              <Select
                label="Carrera"
                placeholder="Selecciona tu carrera"
                options={carreras}
                required
                {...campo('carrera')}
                onChange={(event) => {
                  form.setValor('carrera', event.target.value)
                  form.setError('otraCarrera', undefined)
                }}
              />
              {valores.carrera === 'otra' && (
                <TextField label="Nombre de tu carrera" required {...campo('otraCarrera')} />
              )}
            </div>
          )}
          {paso === 1 && (
            <>
              <TextField
                label="Correo electrónico"
                type="email"
                autoComplete="email"
                placeholder="nombre@correo.ec"
                hint="Solo minúsculas, máximo 120 caracteres."
                required
                {...campo('correo')}
              />
              <div className={styles.campos}>
                <TextField
                  label="Contraseña"
                  type="password"
                  autoComplete="new-password"
                  required
                  revealable
                  {...campo('contrasena')}
                />
                <TextField
                  label="Confirmar contraseña"
                  type="password"
                  autoComplete="new-password"
                  required
                  revealable
                  hint="Debe coincidir con la contraseña."
                  {...campo('confirmacion')}
                />
              </div>
              <Fortaleza valor={valores.contrasena} />
            </>
          )}
          {paso === 2 && <Consentimientos form={form} />}
          <div className={comun.fila}>
            {paso === 0 ? (
              <ButtonLink
                to={`${PATHS.registro}?tipo=${valores.tipo}`}
                variant="secondary"
                icon={<ArrowLeft size={18} />}
              >
                Atrás
              </ButtonLink>
            ) : (
              <Button
                variant="secondary"
                icon={<ArrowLeft size={18} />}
                onClick={() => irA(paso === 2 ? 1 : 0)}
              >
                Atrás
              </Button>
            )}
            <Button
              className={styles.siguiente}
              type="submit"
              icon={<ArrowRight size={18} />}
              loading={enviando}
            >
              {aviso ? 'Reintentar' : paso === 2 ? 'Crear cuenta y verificar correo' : 'Continuar'}
            </Button>
          </div>
        </fieldset>
      </form>
    </AuthSplit>
  )
}
