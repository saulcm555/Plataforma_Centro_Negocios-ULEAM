import {
  Download,
  Eye,
  Info,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useSearchParams } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import {
  ESTADO_POSTULACION_LABELS,
  ESTADO_VACANTE_LABELS,
  ESTADOS_POSTULACION,
  RepositoryError,
  useDatos,
  type EstadoPostulacion,
} from '@/data'
import { formatDate } from '@/lib/format'
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  Select,
  TextField,
  useToast,
  type Column,
} from '@/ui'
import { cx } from '@/lib/cx'
import {
  cambiarEstado,
  cargarPostulantes,
  descargarCsv,
  fechaCorta,
  perfilCorto,
  tonoAfinidad,
  TONO_POSTULACION,
  TRANSICIONES,
  type Postulante,
} from './ats'
import { CambioEstado } from './CambioEstado'
import { Encabezado } from './Encabezado'
import { HojaDeVida } from './HojaDeVida'
import { MenuAcciones, type OpcionMenu } from './MenuAcciones'
import { mostrarFecha, TONO_VACANTE } from './vacantesEmpresa'
import styles from './vacantesEmpresa.module.css'
import { ResumenVacante } from './VistaVacante'

type FiltroAfinidad = '' | 'alta' | 'media' | 'baja'
type FiltroFecha = '' | '7' | '30'
type Vista = 'tablero' | 'lista'
type Dialogo =
  | { tipo: 'cv'; postulante: Postulante }
  | { tipo: 'estado'; postulante: Postulante; estado: EstadoPostulacion }
  | { tipo: 'vacante' }

const AFINIDADES = [
  { value: 'alta', label: 'Alta (70 % o más)' },
  { value: 'media', label: 'Media (40 – 69 %)' },
  { value: 'baja', label: 'Baja (menos de 40 %)' },
]
const FECHAS = [
  { value: '7', label: 'Últimos 7 días' },
  { value: '30', label: 'Últimos 30 días' },
]

function cumpleAfinidad(afinidad: number | null, filtro: FiltroAfinidad): boolean {
  if (!filtro) return true
  const valor = afinidad ?? 0
  if (filtro === 'alta') return valor >= 70
  if (filtro === 'media') return valor >= 40 && valor < 70
  return valor < 40
}

function AfinidadBadge({ afinidad }: { afinidad: number | null }) {
  if (afinidad === null) return null
  return (
    <span title="Afinidad orientativa por competencias">
      <Badge tone={tonoAfinidad(afinidad)} withDot={false}>
        <Sparkles size={14} aria-hidden="true" />
        <span className="visually-hidden">Afinidad </span>
        {afinidad} %
      </Badge>
    </span>
  )
}

/** PARTE 6 – Marcos · B4 Postulantes (ATS): tablero por estado. `?vacante=<id>` filtra. */
export default function PostulantesPage() {
  const { user } = useSession()
  const usuarioId = user?.id ?? ''
  const [parametros, setParametros] = useSearchParams()
  const { estado, datos, error, recargar } = useDatos(
    () => cargarPostulantes(usuarioId),
    [usuarioId],
    { escuchar: ['postulaciones', 'vacantes', 'candidatos'] },
  )
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [carrera, setCarrera] = useState('')
  const [afinidad, setAfinidad] = useState<FiltroAfinidad>('')
  const [dias, setDias] = useState<FiltroFecha>('')
  const [vista, setVista] = useState<Vista>('tablero')
  // Referencia fija para el filtro de fecha (no cambia en cada render).
  const [ahora] = useState(() => Date.now())
  const { showToast } = useToast()
  // Arrastrar y soltar en el tablero: la tarjeta que se arrastra y la columna bajo el cursor.
  const [arrastrada, setArrastrada] = useState<Postulante | null>(null)
  const [columnaSobre, setColumnaSobre] = useState<EstadoPostulacion | null>(null)
  const [guardando, setGuardando] = useState<string | null>(null)

  // Al cambiar de estado la tarjeta cambia de columna: el foco la sigue cuando llegan los datos.
  const movida = useRef<string | null>(null)
  useEffect(() => {
    if (!movida.current) return
    document.getElementById(movida.current)?.focus()
    movida.current = null
    // `datos` no se lee: marca el momento en que la tarjeta ya está en su columna nueva.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [datos])

  const vacantes = datos?.vacantes ?? []
  const pedida = parametros.get('vacante')
  const vacante = vacantes.find((v) => v.id === pedida) ?? null
  const deLaVacante = (datos?.postulantes ?? []).filter(
    (p) => !vacante || p.vacante.id === vacante.id,
  )
  const carreras = [...new Set(deLaVacante.map((p) => p.candidato.carrera))].toSorted()
  const texto = busqueda.trim().toLowerCase()
  const desde = dias ? ahora - Number(dias) * 86_400_000 : 0
  const visibles = deLaVacante.filter(
    (p) =>
      (!texto || p.nombre.toLowerCase().includes(texto)) &&
      (!carrera || p.candidato.carrera === carrera) &&
      cumpleAfinidad(p.afinidad, afinidad) &&
      new Date(p.postulacion.fechaPostulacion).getTime() >= desde,
  )
  const hayFiltros = Boolean(texto || carrera || afinidad || dias)

  function limpiarFiltros() {
    setBusqueda('')
    setCarrera('')
    setAfinidad('')
    setDias('')
  }

  function opcionesDe(postulante: Postulante): OpcionMenu[] {
    const { postulacion } = postulante
    // Al retirarse, la persona deja de compartir su hoja de vida con la empresa.
    if (postulacion.estado === 'Retirada') return []
    return [
      { label: 'Ver hoja de vida', onSelect: () => setDialogo({ tipo: 'cv', postulante }) },
      ...TRANSICIONES[postulacion.estado].map((destino, index) => ({
        label: ESTADO_POSTULACION_LABELS[destino],
        grupo: index === 0 ? 'Mover a…' : undefined,
        onSelect: () => setDialogo({ tipo: 'estado', postulante, estado: destino }),
      })),
    ]
  }

  const puedeSoltarEn = (columna: EstadoPostulacion) =>
    arrastrada !== null && TRANSICIONES[arrastrada.postulacion.estado].includes(columna)

  function terminarArrastre() {
    setArrastrada(null)
    setColumnaSobre(null)
  }

  /**
   * Cambio de estado al soltar una tarjeta. Descartar exige un motivo que la persona leerá,
   * así que abre la misma confirmación que el menú; los demás cambios se guardan al instante.
   */
  async function soltarEn(postulante: Postulante, destino: EstadoPostulacion) {
    if (destino === 'Descartada') {
      setDialogo({ tipo: 'estado', postulante, estado: destino })
      return
    }
    const { postulacion, nombre } = postulante
    setGuardando(postulacion.id)
    try {
      await cambiarEstado(postulacion.id, destino, '')
      movida.current = `postulante-${postulacion.id}`
      showToast({
        title: 'Estado actualizado',
        message: `${nombre} pasó a «${ESTADO_POSTULACION_LABELS[destino]}».`,
      })
    } catch (causa) {
      showToast({
        tone: 'danger',
        title: 'No se cambió el estado',
        message: causa instanceof RepositoryError ? causa.message : 'No pudimos guardar el cambio.',
      })
    } finally {
      setGuardando(null)
    }
  }

  function zonaDeSoltar(columna: EstadoPostulacion) {
    return {
      onDragOver: (event: DragEvent<HTMLElement>) => {
        if (!puedeSoltarEn(columna)) return
        event.preventDefault() // Sin esto el navegador no permite soltar aquí.
        event.dataTransfer.dropEffect = 'move'
        if (columnaSobre !== columna) setColumnaSobre(columna)
      },
      onDragLeave: (event: DragEvent<HTMLElement>) => {
        // Solo al salir de la columna, no al pasar entre sus tarjetas.
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setColumnaSobre((actual) => (actual === columna ? null : actual))
        }
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        event.preventDefault()
        const postulante = arrastrada
        terminarArrastre()
        if (postulante && TRANSICIONES[postulante.postulacion.estado].includes(columna)) {
          void soltarEn(postulante, columna)
        }
      },
    }
  }

  function menu(postulante: Postulante) {
    const opciones = opcionesDe(postulante)
    if (opciones.length === 0) return null
    return (
      <MenuAcciones
        label={`Acciones de ${postulante.nombre} en ${postulante.vacante.titulo}`}
        opciones={opciones}
      />
    )
  }

  function tarjeta(postulante: Postulante) {
    const { postulacion, candidato, nombre } = postulante
    const nota = postulacion.historial.at(-1)?.nota
    const arrastrable = TRANSICIONES[postulacion.estado].length > 0 && guardando !== postulacion.id
    return (
      // Arrastrar es un atajo de mouse: con teclado o lector de pantalla el mismo cambio se hace
      // desde el menú «⋯ → Mover a…» (alternativa sin arrastre, WCAG 2.5.7).
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
      <li
        key={postulacion.id}
        id={`postulante-${postulacion.id}`}
        tabIndex={-1}
        className={cx(
          styles.tarjeta,
          arrastrable && styles.tarjetaArrastrable,
          arrastrada?.postulacion.id === postulacion.id && styles.tarjetaArrastrada,
        )}
        draggable={arrastrable}
        aria-busy={guardando === postulacion.id || undefined}
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('text/plain', postulacion.id)
          setArrastrada(postulante)
        }}
        onDragEnd={terminarArrastre}
      >
        <div className={styles.tarjetaCabecera}>
          <Avatar name={nombre} size={32} decorative />
          {menu(postulante)}
        </div>
        <div className={styles.celda}>
          <strong>{nombre}</strong>
          <span className={styles.secundario}>{perfilCorto(candidato)}</span>
        </div>
        {!vacante && <p className={styles.vacanteTarjeta}>{postulante.vacante.titulo}</p>}
        {nota && <p className={styles.nota}>{nota}</p>}
        <div className={styles.tarjetaPie}>
          <AfinidadBadge afinidad={postulante.afinidad} />
          <span className={styles.secundario}>
            <span className="visually-hidden">Postuló: </span>
            {fechaCorta(postulacion.fechaPostulacion)}
          </span>
        </div>
      </li>
    )
  }

  const columnas: Column<Postulante>[] = [
    {
      key: 'postulante',
      header: 'Postulante',
      render: ({ nombre, candidato }) => (
        <div className={styles.persona}>
          <Avatar name={nombre} size={32} decorative />
          <div className={styles.celda}>
            <strong>{nombre}</strong>
            <span className={styles.secundario}>{perfilCorto(candidato)}</span>
          </div>
        </div>
      ),
    },
    ...(vacante
      ? []
      : [{ key: 'vacante', header: 'Vacante', render: (p: Postulante) => p.vacante.titulo }]),
    {
      key: 'afinidad',
      header: 'Afinidad',
      render: (p) => <AfinidadBadge afinidad={p.afinidad} />,
    },
    {
      key: 'fecha',
      header: 'Postulación',
      render: (p) => formatDate(new Date(p.postulacion.fechaPostulacion)),
    },
    {
      key: 'estado',
      header: 'Estado',
      render: ({ postulacion }) => (
        <Badge tone={TONO_POSTULACION[postulacion.estado]}>
          {ESTADO_POSTULACION_LABELS[postulacion.estado]}
        </Badge>
      ),
    },
    { key: 'acciones', header: 'Acciones', render: (p) => menu(p) },
  ]

  function resultados() {
    if (visibles.length === 0) {
      return (
        <EmptyState
          title={
            hayFiltros ? 'Ningún postulante coincide' : 'Esta vacante aún no tiene postulantes'
          }
          description={
            hayFiltros
              ? 'Prueba con otros filtros o límpialos para ver a todos.'
              : 'Elige otra vacante o revisa todas.'
          }
          actions={
            hayFiltros ? (
              <Button variant="secondary" onClick={limpiarFiltros}>
                Limpiar filtros
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => setParametros({}, { replace: true })}>
                Ver todas las vacantes
              </Button>
            )
          }
        />
      )
    }
    if (vista === 'lista') {
      return (
        <DataTable
          caption="Postulantes"
          hideCaption
          columns={columnas}
          rows={visibles}
          getRowKey={(p) => p.postulacion.id}
        />
      )
    }
    return (
      // Región desplazable: con foco se recorre con las flechas (WCAG 2.1.1).
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      <div className={styles.tablero} role="region" aria-label="Tablero por etapa" tabIndex={0}>
        {ESTADOS_POSTULACION.map((columna) => {
          const tarjetas = visibles.filter((p) => p.postulacion.estado === columna)
          const tituloId = `columna-${columna}`
          return (
            <section
              key={columna}
              className={cx(
                styles.estado,
                puedeSoltarEn(columna) && styles.estadoDestino,
                columnaSobre === columna && styles.estadoSobre,
              )}
              aria-labelledby={tituloId}
              {...zonaDeSoltar(columna)}
            >
              <h2 id={tituloId} className={styles.tituloEstado}>
                <Badge tone={TONO_POSTULACION[columna]}>{ESTADO_POSTULACION_LABELS[columna]}</Badge>
                <span>
                  {tarjetas.length}
                  <span className="visually-hidden"> postulaciones</span>
                </span>
              </h2>
              {tarjetas.length > 0 ? (
                <ul className={styles.tarjetas}>{tarjetas.map(tarjeta)}</ul>
              ) : (
                <p className={styles.columnaVacia}>
                  <Users size={20} aria-hidden="true" />
                  Sin postulantes en esta etapa.
                </p>
              )}
            </section>
          )
        })}
      </div>
    )
  }

  function contenido() {
    if (estado === 'error') {
      return (
        <ErrorState
          title="No pudimos cargar los postulantes"
          description={error ?? undefined}
          actions={
            <Button icon={<RotateCcw size={18} />} onClick={recargar}>
              Reintentar
            </Button>
          }
        />
      )
    }
    if (!datos) return <LoadingState label="Cargando postulantes…" />
    if (datos.postulantes.length === 0) {
      return (
        <EmptyState
          title="Aún no tienes postulantes"
          description="Cuando alguien postule a una de tus vacantes publicadas, aparecerá aquí."
          actions={
            <ButtonLink to={PATHS.empresa.vacantes} variant="secondary">
              Ver mis vacantes
            </ButtonLink>
          }
        />
      )
    }
    return (
      <div className={styles.columna}>
        <div className={styles.filtros}>
          <Select
            label="Vacante"
            placeholder="Todas las vacantes"
            options={vacantes.map((v) => ({ value: v.id, label: v.titulo }))}
            value={vacante?.id ?? ''}
            onChange={(event) => {
              setCarrera('')
              setParametros(event.target.value ? { vacante: event.target.value } : {}, {
                replace: true,
              })
            }}
          />
          <div className={styles.buscador}>
            <Search size={18} aria-hidden="true" className={styles.lupa} />
            <TextField
              label="Buscar postulante"
              type="search"
              placeholder="Nombre o apellido"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
            />
          </div>
          <Select
            label="Carrera"
            placeholder="Todas"
            options={carreras.map((c) => ({ value: c, label: c }))}
            value={carrera}
            onChange={(event) => setCarrera(event.target.value)}
          />
          <Select
            label="Afinidad"
            placeholder="Todas"
            options={AFINIDADES}
            value={afinidad}
            onChange={(event) => setAfinidad(event.target.value as FiltroAfinidad)}
          />
          <Select
            label="Fecha"
            placeholder="Todas"
            options={FECHAS}
            value={dias}
            onChange={(event) => setDias(event.target.value as FiltroFecha)}
          />
          <div className={styles.vistas} role="group" aria-label="Vista de postulantes">
            {(
              [
                ['tablero', 'Tablero', LayoutGrid],
                ['lista', 'Lista', List],
              ] as const
            ).map(([id, label, Icono]) => (
              <button
                key={id}
                type="button"
                className={styles.vistaBoton}
                aria-pressed={vista === id}
                onClick={() => setVista(id)}
              >
                <Icono size={16} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className={styles.avisoIa}>
          <Info size={16} aria-hidden="true" />
          La afinidad es orientativa: solo compara competencias con los requisitos. La decisión la
          toma una persona.
        </p>
        {vista === 'tablero' && (
          <p className={styles.ayudaTablero}>
            Arrastra una tarjeta a otra etapa para cambiar su estado, o usa el menú «⋯» de la
            tarjeta. Desplaza el tablero a los lados para ver todas las etapas.
          </p>
        )}
        <p className="visually-hidden" role="status">
          {visibles.length} postulantes con los filtros actuales.
        </p>
        {resultados()}
      </div>
    )
  }

  const cerrar = () => setDialogo(null)
  const total = deLaVacante.length

  return (
    <>
      <Encabezado
        migas={[
          { label: 'Portal empresarial', to: PATHS.empresa.inicio },
          { label: 'Postulantes' },
        ]}
        title={vacante ? vacante.titulo : 'Postulantes (ATS)'}
        badge={
          vacante && (
            <Badge tone={TONO_VACANTE[vacante.estado]}>
              {ESTADO_VACANTE_LABELS[vacante.estado]}
            </Badge>
          )
        }
        description={
          vacante
            ? `Publicada el ${mostrarFecha(vacante.fechaPublicacion)} · Cierra el ${mostrarFecha(vacante.fechaCierre)} · ${total} ${total === 1 ? 'postulante' : 'postulantes'}`
            : 'Revisa las hojas de vida y mueve cada postulación según avance el proceso.'
        }
        actions={
          <>
            {visibles.length > 0 && (
              <Button
                variant="secondary"
                icon={<Download size={18} />}
                onClick={() => descargarCsv(visibles)}
              >
                Exportar lista
              </Button>
            )}
            {vacante && (
              <Button icon={<Eye size={18} />} onClick={() => setDialogo({ tipo: 'vacante' })}>
                Ver vacante
              </Button>
            )}
          </>
        }
      />
      {contenido()}
      <Modal
        open={dialogo !== null}
        onClose={cerrar}
        size={dialogo?.tipo === 'estado' ? 'md' : 'lg'}
        title={
          dialogo?.tipo === 'cv'
            ? dialogo.postulante.nombre
            : dialogo?.tipo === 'estado'
              ? 'Cambiar estado'
              : (vacante?.titulo ?? '')
        }
        description={
          dialogo?.tipo === 'cv'
            ? `Hoja de vida para «${dialogo.postulante.vacante.titulo}»`
            : dialogo?.tipo === 'estado'
              ? `${dialogo.postulante.nombre} · ${dialogo.postulante.vacante.titulo}`
              : 'Así la ven los candidatos.'
        }
      >
        {dialogo?.tipo === 'cv' && <HojaDeVida postulante={dialogo.postulante} />}
        {dialogo?.tipo === 'estado' && (
          <CambioEstado
            postulante={dialogo.postulante}
            estadoInicial={dialogo.estado}
            onCancelar={cerrar}
            onGuardado={() => {
              movida.current = `postulante-${dialogo.postulante.postulacion.id}`
              cerrar()
            }}
          />
        )}
        {dialogo?.tipo === 'vacante' && vacante && <ResumenVacante vacante={vacante} />}
      </Modal>
    </>
  )
}
