import { Check, FileText, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { useBlocker } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import {
  candidatosRepo,
  RepositoryError,
  useDatos,
  type Candidato,
  type Experiencia,
  type Idioma,
} from '@/data'
import { Encabezado } from '@/features/vacantes-empresa/Encabezado'
import {
  mostrarFecha,
  sugerenciasDeCompetencias,
} from '@/features/vacantes-empresa/vacantesEmpresa'
import {
  Alert,
  Avatar,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  RadioGroup,
  Select,
  Tabs,
  TextArea,
  TextField,
  useToast,
} from '@/ui'
import { useForm } from '@/validation'
import { Certificados } from './Certificados'
import { Competencias } from './Competencias'
import { FotoPerfil } from './FotoPerfil'
import { Idiomas } from './Idiomas'
import { ModalExperiencia } from './ModalExperiencia'
import {
  aplicarDatos,
  candidatoDeUsuario,
  datosPerfil,
  progresoPerfil,
  reglasPerfil,
  RESUMEN_MAX,
  tabDelCampo,
  type DatosPerfil,
  type TabPerfil,
} from './perfil'
import styles from './perfil.module.css'
import { Progreso } from './Progreso'

const MIGAS = [
  { label: 'Portal del candidato', to: PATHS.candidato.inicio },
  { label: 'Mi perfil' },
]
const TITULO = 'Perfil y competencias'

interface EditorProps {
  inicial: Candidato
  correo: string
  sugerencias: readonly string[]
}

/** Todo lo que se edita en las pestañas es un borrador: se guarda junto con "Guardar cambios". */
function EditorPerfil({ inicial, correo, sugerencias }: EditorProps) {
  const { showToast } = useToast()
  const [tab, setTab] = useState<TabPerfil>(
    () => progresoPerfil(inicial).pasos.find((p) => !p.completo)?.id ?? 'competencias',
  )
  const [guardado, setGuardado] = useState(inicial)
  const [listas, setListas] = useState({
    competencias: inicial.competencias,
    experiencia: inicial.experiencia,
    certificados: inicial.certificados,
  })
  const [idiomas, setIdiomas] = useState<Idioma[]>(inicial.idiomas ?? [])
  const [foto, setFoto] = useState(inicial.foto)
  const [visible, setVisible] = useState(inicial.visibleEmpresas ?? true)
  const [enEdicion, setEnEdicion] = useState<Experiencia | 'nueva' | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null)
  const form = useForm<DatosPerfil>({
    valoresIniciales: datosPerfil(inicial),
    reglas: reglasPerfil,
  })

  const borrador: Candidato = {
    ...aplicarDatos(guardado, form.valores),
    ...listas,
    idiomas: idiomas.length > 0 ? idiomas : undefined,
    foto,
    visibleEmpresas: visible ? undefined : false,
  }
  const { porcentaje } = progresoPerfil(borrador)
  const sinGuardar = JSON.stringify(borrador) !== JSON.stringify(guardado)
  const nombre = `${inicial.nombres} ${inicial.apellidos}`

  const salida = useBlocker(
    ({ currentLocation, nextLocation }) =>
      sinGuardar && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!sinGuardar) return
    const avisar = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [sinGuardar])

  async function guardar() {
    setErrorGuardar(null)
    const [campo] = Object.keys(form.validarTodo()) as (keyof DatosPerfil)[]
    if (campo) {
      // El campo puede estar en otra pestaña: se abre antes de llevar el foco al error.
      flushSync(() => setTab(tabDelCampo(campo)))
      document.getElementsByName(campo)[0]?.focus()
      return
    }
    if (listas.certificados.some((c) => !c.nombre.trim())) {
      setTab('certificados')
      setErrorGuardar('Escribe el nombre de cada certificado antes de guardar.')
      return
    }
    setGuardando(true)
    try {
      const { id, ...cambios } = borrador
      setGuardado(await candidatosRepo.update(id, cambios))
      showToast({
        tone: 'success',
        title: 'Perfil guardado',
        message: 'Tu hoja de vida ya usa esta información.',
      })
    } catch (error) {
      setErrorGuardar(
        error instanceof RepositoryError
          ? error.message
          : 'No pudimos guardar los cambios. Inténtalo de nuevo.',
      )
    } finally {
      setGuardando(false)
    }
  }

  const datosPersonales = (
    <Card
      as="section"
      title="Datos personales"
      subtitle="Tu nombre, cédula y correo vienen del registro y no se editan aquí."
    >
      <FotoPerfil nombre={nombre} foto={foto} onChange={setFoto} />
      <dl className={styles.datosFijos}>
        <div>
          <dt>Nombre</dt>
          <dd>{nombre}</dd>
        </div>
        <div>
          <dt>Correo</dt>
          <dd>{correo}</dd>
        </div>
      </dl>
      <div className={styles.campos}>
        <TextField
          label="Celular"
          hint="10 dígitos, empieza con 09"
          inputMode="numeric"
          autoComplete="tel"
          required
          {...form.campo('celular')}
        />
        <TextField label="Ciudad" required maxLength={60} {...form.campo('ciudad')} />
        <TextField
          label="Portafolio web"
          hint="Empieza con https://"
          type="url"
          showOptional
          maxLength={200}
          {...form.campo('portafolio')}
        />
      </div>
      <TextArea
        label="Resumen profesional"
        hint={`Quién eres, qué sabes hacer y qué buscas. ${form.valores.resumen.length} de ${RESUMEN_MAX} caracteres.`}
        rows={5}
        {...form.campo('resumen')}
      />
    </Card>
  )

  const formacion = (
    <div className={styles.columna}>
      <Card as="section" title="Formación académica">
        <RadioGroup
          legend="Situación académica"
          name="tipo"
          orientation="horizontal"
          required
          options={[
            { value: 'estudiante', label: 'Estudiante' },
            { value: 'graduado', label: 'Graduado/a' },
          ]}
          value={form.valores.tipo}
          onChange={(tipo) => form.setValor('tipo', tipo)}
        />
        <div className={styles.campos}>
          <TextField label="Carrera" required maxLength={100} {...form.campo('carrera')} />
          <TextField label="Facultad" required maxLength={120} {...form.campo('facultad')} />
          {form.valores.tipo === 'estudiante' ? (
            <TextField
              label="Semestre actual"
              hint="Del 1 al 10"
              inputMode="numeric"
              required
              {...form.campo('semestre')}
            />
          ) : (
            <TextField
              label="Año de graduación"
              hint="4 dígitos, por ejemplo 2025"
              inputMode="numeric"
              required
              {...form.campo('anioGraduacion')}
            />
          )}
        </div>
      </Card>
      <Card
        as="section"
        title="Bachillerato"
        subtitle="Opcional. Si lo agregas, completa los tres datos."
      >
        <div className={styles.campos}>
          <TextField
            label="Título de bachillerato"
            placeholder="Bachillerato en Ciencias"
            maxLength={80}
            {...form.campo('bachTitulo')}
          />
          <TextField label="Colegio" maxLength={100} {...form.campo('bachInstitucion')} />
          <TextField
            label="Años de estudio"
            placeholder="2014 - 2020"
            {...form.campo('bachPeriodo')}
          />
        </div>
      </Card>
      <Idiomas lista={idiomas} onChange={setIdiomas} />
    </div>
  )

  const certificados = (
    <Certificados
      lista={listas.certificados}
      onChange={(nuevos) => setListas({ ...listas, certificados: nuevos })}
    />
  )

  const preferencias = (
    <Card
      as="section"
      title="Preferencias de empleo"
      subtitle="Filtran las vacantes recomendadas de tu inicio. Puedes dejarlas sin marcar."
    >
      <div className={styles.campos}>
        <Select
          label="Tipo de oportunidad"
          placeholder="Cualquiera"
          options={['Empleo', 'Pasantía'].map((x) => ({ value: x, label: x }))}
          {...form.campo('prefTipo')}
        />
        <Select
          label="Modalidad"
          placeholder="Cualquiera"
          options={['Presencial', 'Híbrida', 'Remota'].map((x) => ({ value: x, label: x }))}
          {...form.campo('prefModalidad')}
        />
        <TextField
          label="Salario mínimo mensual (USD)"
          hint="Hasta 2 decimales, por ejemplo 850.00"
          inputMode="decimal"
          showOptional
          {...form.campo('prefSalario')}
        />
      </div>
    </Card>
  )

  const experiencia = (
    <Card
      as="section"
      title="Experiencia y prácticas"
      actions={
        <Button
          variant="secondary"
          size="sm"
          icon={<Plus size={16} />}
          onClick={() => setEnEdicion('nueva')}
        >
          Agregar experiencia
        </Button>
      }
    >
      {listas.experiencia.length === 0 ? (
        <EmptyState
          titleAs="h3"
          title="Aún no tienes experiencia registrada"
          description="También cuentan las pasantías, prácticas, vinculación y proyectos de titulación."
        />
      ) : (
        <ul className={styles.lista}>
          {listas.experiencia
            .toSorted((a, b) => b.inicio.localeCompare(a.inicio))
            .map((e) => (
              <li key={e.id} className={styles.fila}>
                <div className={styles.filaTexto}>
                  <h3 className={styles.filaTitulo}>{e.cargo}</h3>
                  <p>{e.organizacion}</p>
                  <p className={styles.secundario}>
                    {mostrarFecha(e.inicio)} – {e.fin ? mostrarFecha(e.fin) : 'Actualidad'}
                  </p>
                  {e.descripcion && <p className={styles.secundario}>{e.descripcion}</p>}
                </div>
                <button
                  type="button"
                  className={styles.accion}
                  aria-label={`Editar ${e.cargo}`}
                  onClick={() => setEnEdicion(e)}
                >
                  <Pencil size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={styles.accion}
                  aria-label={`Eliminar ${e.cargo}`}
                  onClick={() =>
                    setListas({
                      ...listas,
                      experiencia: listas.experiencia.filter((x) => x.id !== e.id),
                    })
                  }
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
        </ul>
      )}
    </Card>
  )

  return (
    <>
      <Encabezado
        migas={MIGAS}
        title={TITULO}
        description="La información de tu perfil alimenta tu hoja de vida estandarizada."
        actions={
          <Button
            onClick={guardar}
            loading={guardando}
            disabled={!sinGuardar}
            icon={<Check size={18} />}
          >
            Guardar cambios
          </Button>
        }
      />
      <div className={styles.conLateral}>
        <div className={styles.columna}>
          {errorGuardar && (
            <Alert tone="danger" title="No se guardaron los cambios" live>
              {errorGuardar}
            </Alert>
          )}
          <Tabs
            label="Secciones del perfil"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'datos', label: 'Datos personales', content: datosPersonales },
              { id: 'formacion', label: 'Formación', content: formacion },
              {
                id: 'experiencia',
                label: 'Experiencia',
                count: listas.experiencia.length,
                content: experiencia,
              },
              {
                id: 'competencias',
                label: 'Competencias',
                count: listas.competencias.length,
                content: (
                  <div className={styles.columna}>
                    <Competencias
                      lista={listas.competencias}
                      sugerencias={sugerencias}
                      onChange={(competencias) => setListas({ ...listas, competencias })}
                    />
                    {certificados}
                  </div>
                ),
              },
              {
                id: 'certificados',
                label: 'Certificados',
                count: listas.certificados.length,
                content: certificados,
              },
              { id: 'preferencias', label: 'Preferencias', content: preferencias },
            ]}
          />
        </div>
        <div className={styles.columna}>
          <Card>
            <div className={styles.tarjetaPersona}>
              <Avatar name={nombre} size={64} imageUrl={foto} decorative />
              <h2 className={styles.tituloSeccion}>{nombre}</h2>
              <p className={styles.secundario}>
                {borrador.tipo === 'graduado' ? 'Graduado/a' : 'Estudiante'} · {borrador.carrera}
              </p>
            </div>
            <div>
              <p className={styles.progresoTexto}>
                <span>Perfil completo</span>
                <span>{porcentaje} %</span>
              </p>
              <Progreso porcentaje={porcentaje} />
            </div>
            <p className={styles.secundario} role="status">
              {sinGuardar ? 'Tienes cambios sin guardar.' : 'Todo está guardado.'}
            </p>
            <ButtonLink to={PATHS.candidato.hojaDeVida} fullWidth icon={<FileText size={18} />}>
              Generar hoja de vida PDF
            </ButtonLink>
          </Card>
          <Card title="Privacidad del perfil" compact>
            <label className={styles.interruptor}>
              <span>
                Visible para empresas verificadas
                <span className={styles.secundario} id="ayuda-visible">
                  Puedes desactivarlo cuando quieras.
                </span>
              </span>
              <input
                type="checkbox"
                role="switch"
                aria-label="Visible para empresas verificadas"
                aria-describedby="ayuda-visible"
                checked={visible}
                aria-checked={visible}
                onChange={(event) => setVisible(event.target.checked)}
              />
            </label>
            <p className={styles.secundario}>
              Servicio gratuito para estudiantes y graduados ULEAM. No compartimos tu cédula ni
              fecha de nacimiento con las empresas.
            </p>
            <p className={styles.secundario}>
              En este prototipo tu elección se guarda, pero las empresas a las que ya postulaste
              siguen viendo tu postulación.
            </p>
          </Card>
        </div>
      </div>

      {enEdicion && (
        <ModalExperiencia
          experiencia={enEdicion === 'nueva' ? null : enEdicion}
          onClose={() => setEnEdicion(null)}
          onGuardar={(nueva) => {
            setListas({
              ...listas,
              experiencia:
                enEdicion === 'nueva'
                  ? [...listas.experiencia, nueva]
                  : listas.experiencia.map((x) => (x.id === nueva.id ? nueva : x)),
            })
            setEnEdicion(null)
          }}
        />
      )}
      <Modal
        open={salida.state === 'blocked'}
        onClose={() => salida.reset?.()}
        title="¿Salir sin guardar?"
        description="Si sales ahora, perderás los cambios que hiciste en tu perfil."
        footer={
          <>
            <Button variant="danger" onClick={() => salida.proceed?.()}>
              Salir sin guardar
            </Button>
            <Button onClick={() => salida.reset?.()}>Seguir editando</Button>
          </>
        }
      />
    </>
  )
}

/** C2 – Perfil por competencias y certificados. */
export default function PerfilPage() {
  const { user } = useSession()
  const usuarioId = user?.id ?? ''
  const { estado, datos, error, recargar } = useDatos(async () => {
    const [candidato, sugerencias] = await Promise.all([
      candidatoDeUsuario(usuarioId),
      sugerenciasDeCompetencias(),
    ])
    return { candidato, sugerencias }
  }, [usuarioId])

  if (estado === 'listo' && datos && user) {
    return (
      <EditorPerfil
        key={datos.candidato.id}
        inicial={datos.candidato}
        correo={user.correo}
        sugerencias={datos.sugerencias}
      />
    )
  }
  return (
    <>
      <Encabezado migas={MIGAS} title={TITULO} />
      {estado === 'error' ? (
        <ErrorState
          title="No pudimos cargar tu perfil"
          description={error ?? undefined}
          actions={<Button onClick={recargar}>Reintentar</Button>}
        />
      ) : (
        <LoadingState label="Cargando tu perfil…" />
      )}
    </>
  )
}
