import { ArrowRight, BookOpen, Building2, GraduationCap } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { PATHS } from '@/app/paths'
import { AuthSplit } from '@/features/auth/AuthSplit'
import { Alert, Button, Card, PageHeader, Stepper } from '@/ui'
import { BarraRegistro } from './BarraRegistro'
import styles from './registro.module.css'

const opciones = [
  {
    tipo: 'estudiante',
    titulo: 'Estudiante',
    icono: BookOpen,
    detalle: 'Busca pasantías y vacantes mientras estudias en la ULEAM.',
  },
  {
    tipo: 'graduado',
    titulo: 'Graduado',
    icono: GraduationCap,
    detalle:
      'Crea tu hoja de vida y postúlate a vacantes. Servicios básicos gratuitos para graduados.',
  },
  {
    tipo: 'empresa',
    titulo: 'Empresa',
    icono: Building2,
    detalle: 'Registra tu empresa y publica vacantes tras la verificación del Centro de Negocios.',
  },
] as const

export default function TipoUsuarioPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [tipo, setTipo] = useState(params.get('tipo') === 'graduado' ? 'graduado' : 'estudiante')
  return (
    <AuthSplit
      panelTitle="Únete a la Bolsa de Empleo ULEAM"
      panelText="Un solo lugar para buscar empleo, postular y dar seguimiento a tus procesos."
    >
      <BarraRegistro />
      <Stepper steps={['Tipo de cuenta', 'Datos', 'Verificar correo']} current={0} />
      <form
        className={styles.columna}
        onSubmit={(event) => {
          event.preventDefault()
          navigate(
            tipo === 'empresa' ? PATHS.registroEmpresa : `${PATHS.registroCandidato}?tipo=${tipo}`,
          )
        }}
      >
        <div>
          <PageHeader
            title="Crea tu cuenta"
            description="Elige el tipo de cuenta. Podrás completar tu información en los siguientes pasos."
          />
          <fieldset className={styles.opciones}>
            <legend className="visually-hidden">Tipo de cuenta</legend>
            {opciones.map(({ tipo: valor, titulo, icono: Icono, detalle }) => (
              <Card key={valor} compact as="label" className={styles.opcion}>
                <span className={styles.icono}>
                  <Icono size={22} aria-hidden="true" />
                </span>
                <span>
                  <strong>{titulo}</strong>
                  <span className={styles.detalle}>{detalle}</span>
                </span>
                <input
                  type="radio"
                  name="tipo"
                  value={valor}
                  checked={tipo === valor}
                  onChange={() => setTipo(valor)}
                />
              </Card>
            ))}
          </fieldset>
        </div>
        <Alert title="Cuentas de administración">
          El Centro de Negocios crea las cuentas de administración. Si formas parte del equipo,
          solicita acceso a la Dirección.
        </Alert>
        <div className={styles.fila}>
          <p>
            ¿Ya tienes cuenta? <Link to={PATHS.ingresar}>Inicia sesión</Link>
          </p>
          <Button type="submit" icon={<ArrowRight size={18} />}>
            Continuar
          </Button>
        </div>
      </form>
    </AuthSplit>
  )
}
