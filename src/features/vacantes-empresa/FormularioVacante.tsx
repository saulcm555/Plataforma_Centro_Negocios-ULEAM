import { ArrowLeft, ArrowRight, Check, Plus, Save, Send } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { PATHS } from '@/app/paths'
import { RepositoryError, type Empresa, type Vacante } from '@/data'
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  Select,
  Stepper,
  TextArea,
  TextField,
  ToggleChip,
  useToast,
  type SelectOption,
} from '@/ui'
import { useForm } from '@/validation'
import { Encabezado } from './Encabezado'
import {
  admiteBorrador,
  aFormulario,
  agregarCompetencia,
  alternarCompetencia,
  aVacante,
  enviarAModeracion,
  guardarBorrador,
  MAX_COMPETENCIAS,
  MAX_FUNCIONES,
  MIN_COMPETENCIAS,
  NIVEL_POR_DEFECTO,
  reglasVacante,
  type DatosVacante,
} from './vacantesEmpresa'
import styles from './vacantesEmpresa.module.css'
import { ResumenVacante, VistaPrevia } from './VistaVacante'

/** Opciones de una lista; si el valor guardado ya no está entre ellas, se agrega al final. */
function opciones(valores: readonly string[], actual = ''): SelectOption[] {
  const todas = actual && !valores.includes(actual) ? [...valores, actual] : valores
  return todas.map((valor) => ({ value: valor, label: valor }))
}

const AREAS = [
  'Administración',
  'Comercio exterior',
  'Diseño',
  'Educación',
  'Finanzas',
  'Logística',
  'Marketing',
  'Producción',
  'Salud',
  'Tecnología',
  'Turismo',
]
const TIPOS = opciones(['Empleo', 'Pasantía'])
const MODALIDADES = opciones(['Presencial', 'Híbrida', 'Remota'])
const FORMACION = [
  'Estudiante (desde 5.º semestre)',
  'Tercer nivel en curso (desde 7.º semestre)',
  'Tercer nivel (graduado)',
  'Cuarto nivel',
]
const CARRERAS = [
  'Ing. de Software, Tecnologías de la Información',
  'Administración de Empresas, Contabilidad y Auditoría',
  'Comercio Exterior, Economía',
  'Mercadotecnia, Comunicación',
  'Diseño Gráfico',
  'Ingeniería Industrial, Alimentos',
  'Turismo, Hotelería',
  'Educación',
  'Ciencias de la Salud',
  'Cualquier carrera',
]
const EXPERIENCIA = ['Sin experiencia', '0 – 1 año', '1 – 3 años', 'Más de 3 años']
const IDIOMAS = [
  'No requerido',
  'Inglés A2 (básico)',
  'Inglés B1 (lectura técnica)',
  'Inglés B2 (conversacional)',
  'Inglés C1 (avanzado)',
]

const BUENAS_PRACTICAS = [
  'Indica el rango salarial: aumenta las postulaciones.',
  'Describe funciones concretas y medibles.',
  'Pasantías: incluye estipendio y horario.',
]

const PASOS: readonly { titulo: string; campos: readonly (keyof DatosVacante)[] }[] = [
  { titulo: 'Información del puesto', campos: ['titulo', 'area', 'modalidad', 'ubicacion'] },
  {
    titulo: 'Requisitos y competencias',
    campos: ['formacion', 'carreras', 'experiencia', 'idiomas', 'competencias', 'funciones'],
  },
  {
    titulo: 'Condiciones',
    campos: ['salario', 'salarioMaximo', 'fechaPublicacion', 'fechaCierre'],
  },
  { titulo: 'Revisión y envío', campos: [] },
]
const ULTIMO_PASO = PASOS.length - 1

const MIGAS = [
  { label: 'Portal empresarial', to: PATHS.empresa.inicio },
  { label: 'Mis vacantes', to: PATHS.empresa.vacantes },
]

/** Encabezado de B3; también lo usan los estados de carga y bloqueo de la página. */
export function EncabezadoPublicar({
  editando,
  empresa,
  actions,
}: {
  editando: boolean
  empresa?: Empresa | null
  actions?: ReactNode
}) {
  return (
    <Encabezado
      migas={[...MIGAS, { label: editando ? 'Editar' : 'Nueva' }]}
      title={editando ? 'Editar vacante' : 'Publicar vacante'}
      badge={empresa?.estado === 'Aprobada' && <Badge tone="success">Empresa Aprobada</Badge>}
      description={`Completa la información en ${PASOS.length} pasos. Antes de publicarse, la vacante pasa por moderación del Centro de Negocios.`}
      actions={actions}
    />
  )
}

interface FormularioVacanteProps {
  empresa: Empresa
  /** `null` al crear una nueva. */
  vacante: Vacante | null
  sugerencias: readonly string[]
}

export function FormularioVacante({ empresa, vacante, sugerencias }: FormularioVacanteProps) {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const sugerenciasId = useId()
  const ayudaCompetenciasId = useId()
  const form = useForm({ valoresIniciales: aFormulario(vacante), reglas: reglasVacante(vacante) })
  const [paso, setPaso] = useState(0)
  const [otra, setOtra] = useState('')
  const [errorEnvio, setErrorEnvio] = useState('')
  const [guardando, setGuardando] = useState(false)

  // Al cambiar de paso, el foco va al primer campo con error o, si no hay, al inicio del paso.
  const formulario = useRef<HTMLFormElement>(null)
  const contenedor = useRef<HTMLDivElement>(null)
  const focoPendiente = useRef<string | null>(null)
  const pasoAnterior = useRef(paso)
  useEffect(() => {
    if (pasoAnterior.current === paso) return
    pasoAnterior.current = paso
    const nombre = focoPendiente.current
    focoPendiente.current = null
    const campo = nombre && formulario.current?.elements.namedItem(nombre)
    if (campo instanceof HTMLElement) campo.focus()
    else contenedor.current?.focus()
  }, [paso])

  const { valores } = form
  const elegidas = valores.competencias
  const libres = sugerencias.filter(
    (nombre) => !elegidas.some((c) => c.nombre.toLowerCase() === nombre.toLowerCase()),
  )

  function agregarOtra() {
    if (!otra.trim()) return
    form.setValor(
      'competencias',
      agregarCompetencia(elegidas, { nombre: otra, nivel: NIVEL_POR_DEFECTO }, sugerencias),
    )
    setOtra('')
  }

  /** Valida los campos de un paso; si falla, enfoca el primero inválido. Devuelve si es válido. */
  function validarPaso(indice: number): boolean {
    const invalido = (PASOS[indice]?.campos ?? []).filter((campo) => !form.validarCampo(campo))[0]
    if (!invalido) return true
    if (indice === paso) {
      const control = formulario.current?.elements.namedItem(invalido)
      if (control instanceof HTMLElement) control.focus()
    } else {
      focoPendiente.current = invalido
      setPaso(indice)
    }
    return false
  }

  function avisarError(causa: unknown) {
    setErrorEnvio(
      causa instanceof RepositoryError
        ? causa.message
        : 'No pudimos guardar la vacante. Inténtalo de nuevo; tus datos siguen aquí.',
    )
  }

  const enviar = form.handleSubmit(async (datos) => {
    setErrorEnvio('')
    try {
      await enviarAModeracion(datos, empresa.id, vacante)
    } catch (causa) {
      avisarError(causa)
      return
    }
    showToast({
      title: 'Vacante enviada a moderación',
      message: 'Se publicará cuando el Centro de Negocios la apruebe.',
    })
    navigate(PATHS.empresa.vacantes)
  })

  async function borrador() {
    if (!validarPaso(0)) return
    setErrorEnvio('')
    setGuardando(true)
    try {
      await guardarBorrador(form.valores, empresa.id, vacante)
    } catch (causa) {
      avisarError(causa)
      return
    } finally {
      setGuardando(false)
    }
    showToast({
      title: 'Borrador guardado',
      message: 'Lo encontrarás en Mis vacantes para terminarlo cuando quieras.',
    })
    navigate(PATHS.empresa.vacantes)
  }

  function alEnviar(event: FormEvent<HTMLFormElement>) {
    if (paso === ULTIMO_PASO) {
      // Revisa de nuevo todo: si algo cambió (p. ej. la fecha ya pasó), lleva a ese paso.
      const pasoInvalido = PASOS.findIndex((p) =>
        p.campos.some((campo) => form.validarCampo(campo) === false),
      )
      if (pasoInvalido >= 0) {
        event.preventDefault()
        validarPaso(pasoInvalido)
        return
      }
      void enviar(event)
      return
    }
    event.preventDefault()
    agregarOtra() // No perder una competencia escrita sin pulsar "Agregar".
    if (validarPaso(paso)) setPaso(paso + 1)
  }

  const esPasantia = valores.tipo === 'Pasantía'
  const ocupado = form.enviando || guardando
  const vista = aVacante(valores)

  const acciones = (
    <>
      {admiteBorrador(vacante) && (
        <Button
          variant="tertiary"
          icon={<Save size={18} />}
          loading={guardando}
          disabled={form.enviando}
          onClick={() => void borrador()}
        >
          Guardar borrador
        </Button>
      )}
      <ButtonLink to={PATHS.empresa.vacantes} variant="secondary">
        Cancelar
      </ButtonLink>
    </>
  )

  return (
    <>
      <EncabezadoPublicar editando={vacante !== null} empresa={empresa} actions={acciones} />
      <div className={styles.columna}>
        {vacante?.estado === 'Rechazada' && vacante.motivoRechazo && (
          <Alert tone="danger" title="Corrige lo que indicó el Centro de Negocios">
            {vacante.motivoRechazo}
          </Alert>
        )}
        {vacante?.estado === 'Publicada' && (
          <Alert tone="warning" title="Esta vacante está publicada">
            Si guardas cambios, volverá a moderación y dejará de mostrarse hasta que se apruebe.
          </Alert>
        )}
        <div className={styles.pasos}>
          <Stepper steps={PASOS.map((p) => p.titulo)} current={paso} />
        </div>

        <div className={styles.dosColumnas}>
          <form ref={formulario} onSubmit={alEnviar} noValidate className={styles.columna}>
            <div ref={contenedor} tabIndex={-1} className={styles.columna}>
              {paso === 0 && (
                <Card as="section" title="Información del puesto">
                  <div className={styles.campos}>
                    <div className={styles.ancho}>
                      <TextField
                        label="Título del puesto"
                        placeholder="Desarrollador/a Frontend Junior"
                        maxLength={80}
                        required
                        {...form.campo('titulo')}
                      />
                    </div>
                    <Select
                      label="Tipo de vacante"
                      options={TIPOS}
                      required
                      {...form.campo('tipo')}
                    />
                    <Select
                      label="Área"
                      placeholder="Selecciona un área"
                      options={opciones(AREAS, valores.area)}
                      required
                      {...form.campo('area')}
                    />
                    <Select
                      label="Modalidad"
                      placeholder="Selecciona una modalidad"
                      options={MODALIDADES}
                      required
                      {...form.campo('modalidad')}
                    />
                    <TextField
                      label="Ubicación"
                      placeholder="Manta, Manabí"
                      hint="Ciudad y provincia."
                      maxLength={80}
                      required
                      {...form.campo('ubicacion')}
                    />
                  </div>
                </Card>
              )}

              {paso === 1 && (
                <Card as="section" title="Requisitos y competencias">
                  <div className={styles.columna}>
                    <div className={styles.campos}>
                      <Select
                        label="Formación mínima"
                        placeholder="Selecciona"
                        options={opciones(FORMACION, valores.formacion)}
                        required
                        {...form.campo('formacion')}
                      />
                      <Select
                        label="Carreras afines"
                        placeholder="Selecciona"
                        options={opciones(CARRERAS, valores.carreras)}
                        required
                        {...form.campo('carreras')}
                      />
                      <Select
                        label="Experiencia requerida"
                        placeholder="Selecciona"
                        options={opciones(EXPERIENCIA, valores.experiencia)}
                        required
                        {...form.campo('experiencia')}
                      />
                      <Select
                        label="Idiomas"
                        placeholder="Selecciona"
                        options={opciones(IDIOMAS, valores.idiomas)}
                        required
                        {...form.campo('idiomas')}
                      />
                    </div>

                    <fieldset
                      className={styles.grupo}
                      aria-describedby={ayudaCompetenciasId}
                      aria-invalid={form.errores.competencias ? true : undefined}
                    >
                      <legend className={styles.leyenda}>
                        Competencias requeridas
                        <span className={styles.obligatorio} aria-hidden="true">
                          *
                        </span>
                      </legend>
                      <ul className={styles.chips}>
                        {elegidas.map((c) => (
                          <li key={c.nombre}>
                            <ToggleChip
                              selected
                              onToggle={() =>
                                form.setValor(
                                  'competencias',
                                  alternarCompetencia(elegidas, c.nombre),
                                )
                              }
                            >
                              {c.nombre}
                            </ToggleChip>
                          </li>
                        ))}
                        {libres.map((nombre) => (
                          <li key={nombre}>
                            <ToggleChip
                              selected={false}
                              onToggle={() =>
                                form.setValor('competencias', alternarCompetencia(elegidas, nombre))
                              }
                            >
                              <Plus size={16} aria-hidden="true" />
                              {nombre}
                            </ToggleChip>
                          </li>
                        ))}
                      </ul>
                      <div id={ayudaCompetenciasId} className={styles.ayudaGrupo}>
                        <p className={styles.secundario}>
                          Selecciona entre {MIN_COMPETENCIAS} y {MAX_COMPETENCIAS} competencias (
                          {elegidas.length} elegidas). Se usan para el emparejamiento orientativo
                          con candidatos.
                        </p>
                        {form.errores.competencias && (
                          <p className={styles.errorGrupo}>{form.errores.competencias}</p>
                        )}
                      </div>
                      <div className={styles.agregar}>
                        <TextField
                          label="¿Falta alguna? Escríbela"
                          name="competencias"
                          list={sugerenciasId}
                          autoComplete="off"
                          maxLength={60}
                          showOptional
                          value={otra}
                          onChange={(event) => setOtra(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key !== 'Enter' || !otra.trim()) return
                            event.preventDefault()
                            agregarOtra()
                          }}
                        />
                        <datalist id={sugerenciasId}>
                          {sugerencias.map((nombre) => (
                            <option key={nombre}>{nombre}</option>
                          ))}
                        </datalist>
                        <Button variant="secondary" icon={<Plus size={18} />} onClick={agregarOtra}>
                          Agregar
                        </Button>
                      </div>
                    </fieldset>

                    <TextArea
                      label="Funciones del puesto"
                      hint={`Una función por línea. ${valores.funciones.length.toLocaleString('es-EC')} / ${MAX_FUNCIONES.toLocaleString('es-EC')} caracteres.`}
                      rows={4}
                      maxLength={MAX_FUNCIONES}
                      required
                      {...form.campo('funciones')}
                    />
                    <TextArea
                      label="Otros requisitos"
                      hint="Uno por línea: disponibilidad, licencias, horarios…"
                      rows={2}
                      maxLength={1000}
                      showOptional
                      {...form.campo('otrosRequisitos')}
                    />
                  </div>
                </Card>
              )}

              {paso === 2 && (
                <Card as="section" title="Condiciones">
                  <div className={styles.campos}>
                    <TextField
                      label="Salario mínimo (USD)"
                      inputMode="decimal"
                      placeholder="750.00"
                      hint={
                        esPasantia
                          ? 'Déjalo vacío si la pasantía no es remunerada.'
                          : 'Monto positivo con hasta 2 decimales.'
                      }
                      required={!esPasantia}
                      showOptional
                      {...form.campo('salario')}
                      onBlur={() => {
                        form.validarCampo('salario')
                        if (valores.salarioMaximo) form.validarCampo('salarioMaximo')
                      }}
                    />
                    <TextField
                      label="Salario máximo (USD)"
                      inputMode="decimal"
                      placeholder="900.00"
                      hint="Igual o mayor que el mínimo."
                      required={!esPasantia}
                      showOptional
                      {...form.campo('salarioMaximo')}
                    />
                    <TextField
                      label="Fecha de publicación"
                      placeholder="dd/mm/aaaa"
                      hint="Formato dd/mm/aaaa."
                      required
                      {...form.campo('fechaPublicacion')}
                      onBlur={() => {
                        form.validarCampo('fechaPublicacion')
                        // El cierre depende de esta fecha: se revisa de nuevo si ya está escrito.
                        if (valores.fechaCierre) form.validarCampo('fechaCierre')
                      }}
                    />
                    <TextField
                      label="Fecha de cierre"
                      placeholder="dd/mm/aaaa"
                      hint="Último día para postular."
                      required
                      {...form.campo('fechaCierre')}
                    />
                  </div>
                </Card>
              )}

              {paso === 3 && (
                <Card as="section" title="Revisión y envío">
                  <div className={styles.columna}>
                    <p className={styles.secundario}>
                      Revisa los datos antes de enviarlos. Puedes volver a cualquier paso con
                      «Editar».
                    </p>
                    <ResumenVacante vacante={vista} onEditar={setPaso} />
                  </div>
                </Card>
              )}
            </div>

            {errorEnvio && (
              <Alert tone="danger" live title="No se guardó la vacante">
                {errorEnvio}
              </Alert>
            )}
            <div className={styles.navegacion}>
              {paso > 0 ? (
                <Button
                  variant="secondary"
                  icon={<ArrowLeft size={18} />}
                  disabled={ocupado}
                  onClick={() => setPaso(paso - 1)}
                >
                  Anterior
                </Button>
              ) : (
                <span />
              )}
              {paso < ULTIMO_PASO ? (
                <Button
                  key="siguiente"
                  type="submit"
                  disabled={guardando}
                  icon={<ArrowRight size={18} />}
                >
                  Siguiente: {PASOS[paso + 1]?.titulo}
                </Button>
              ) : (
                <Button
                  key="enviar"
                  type="submit"
                  loading={form.enviando}
                  disabled={guardando}
                  icon={<Send size={18} />}
                >
                  Enviar a moderación
                </Button>
              )}
            </div>
          </form>

          <aside className={styles.columna} aria-label="Ayuda para publicar">
            <Card as="section" title="Vista previa para candidatos" titleAs="h2">
              <VistaPrevia vacante={vista} empresa={empresa} />
            </Card>
            <Alert tone="info" title="Moderación antes de publicar">
              El Centro de Negocios revisa que la vacante cumpla la normativa (sin requisitos
              discriminatorios por edad, género, etnia u otros atributos protegidos).
            </Alert>
            <Card as="section" title="Buenas prácticas" titleAs="h2" compact>
              <ul className={styles.practicas}>
                {BUENAS_PRACTICAS.map((texto) => (
                  <li key={texto}>
                    <Check size={16} aria-hidden="true" />
                    {texto}
                  </li>
                ))}
              </ul>
            </Card>
          </aside>
        </div>
      </div>
    </>
  )
}
