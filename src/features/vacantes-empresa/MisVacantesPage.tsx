import { FilePlus2, Lock, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import {
  ESTADO_VACANTE_LABELS,
  postulacionesRepo,
  RepositoryError,
  useDatos,
  vacantesRepo,
  type Vacante,
} from '@/data'
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  useToast,
  type Column,
} from '@/ui'
import { AvisoBloqueo } from './AvisoBloqueo'
import { Encabezado } from './Encabezado'
import {
  eliminarVacante,
  empresaDeUsuario,
  esEditable,
  mostrarFecha,
  puedeEliminar,
  puedePublicar,
  TONO_VACANTE,
} from './vacantesEmpresa'
import styles from './vacantesEmpresa.module.css'

async function cargar(usuarioId: string) {
  const empresa = await empresaDeUsuario(usuarioId)
  if (!empresa) return { empresa, filas: [] }
  const [vacantes, postulaciones] = await Promise.all([
    vacantesRepo.list((v) => v.empresaId === empresa.id),
    postulacionesRepo.list(),
  ])
  const filas = vacantes
    .toSorted((a, b) => b.creadaEn.localeCompare(a.creadaEn))
    .map((vacante) => ({
      vacante,
      postulantes: postulaciones.filter((p) => p.vacanteId === vacante.id).length,
    }))
  return { empresa, filas }
}

type Fila = Awaited<ReturnType<typeof cargar>>['filas'][number]

/** PARTE 6 – Marcos · Mis vacantes: estado de cada vacante, editar y cerrar. */
export default function MisVacantesPage() {
  const { user } = useSession()
  const usuarioId = user?.id ?? ''
  const { showToast } = useToast()
  const { estado, datos, error, recargar } = useDatos(() => cargar(usuarioId), [usuarioId], {
    escuchar: ['empresas', 'vacantes', 'postulaciones'],
  })
  const [porCerrar, setPorCerrar] = useState<Vacante | null>(null)
  const [cerrando, setCerrando] = useState(false)
  const [errorCierre, setErrorCierre] = useState('')
  const [porEliminar, setPorEliminar] = useState<Vacante | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState('')

  function pedirCierre(vacante: Vacante | null) {
    setErrorCierre('')
    setPorCerrar(vacante)
  }

  function pedirEliminacion(vacante: Vacante | null) {
    setErrorEliminar('')
    setPorEliminar(vacante)
  }

  async function eliminar(vacante: Vacante) {
    setEliminando(true)
    setErrorEliminar('')
    try {
      await eliminarVacante(vacante.id)
      setPorEliminar(null)
      showToast({ title: 'Vacante eliminada', message: `«${vacante.titulo}» se eliminó.` })
    } catch (causa) {
      setErrorEliminar(
        causa instanceof RepositoryError ? causa.message : 'No pudimos eliminar la vacante.',
      )
    } finally {
      setEliminando(false)
    }
  }

  async function cerrar(vacante: Vacante) {
    setCerrando(true)
    setErrorCierre('')
    try {
      await vacantesRepo.update(vacante.id, { estado: 'Cerrada' })
      setPorCerrar(null)
      showToast({
        title: 'Vacante cerrada',
        message: `«${vacante.titulo}» ya no recibe postulaciones.`,
      })
    } catch (causa) {
      setErrorCierre(
        causa instanceof RepositoryError ? causa.message : 'No pudimos cerrar la vacante.',
      )
    } finally {
      setCerrando(false)
    }
  }

  const columnas: Column<Fila>[] = [
    {
      key: 'vacante',
      header: 'Vacante',
      render: ({ vacante }) => (
        <div className={styles.celda}>
          <strong>{vacante.titulo}</strong>
          <span className={styles.secundario}>
            {vacante.tipo} · {vacante.area} · {vacante.modalidad}
          </span>
          {vacante.estado === 'Borrador' && (
            <span className={styles.secundario}>
              Sin enviar: complétalo y envíalo a moderación.
            </span>
          )}
          {vacante.estado === 'Rechazada' && vacante.motivoRechazo && (
            <span className={styles.motivo}>
              {vacante.devueltaParaCambios ? 'Cambios solicitados' : 'Motivo del rechazo'}:{' '}
              {vacante.motivoRechazo}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      render: ({ vacante }) => (
        <Badge tone={TONO_VACANTE[vacante.estado]}>
          {vacante.devueltaParaCambios
            ? 'Devuelta para cambios'
            : ESTADO_VACANTE_LABELS[vacante.estado]}
        </Badge>
      ),
    },
    {
      key: 'publicacion',
      header: 'Publicación',
      render: ({ vacante }) => mostrarFecha(vacante.fechaPublicacion) || '—',
    },
    {
      key: 'cierre',
      header: 'Cierre',
      render: ({ vacante }) => mostrarFecha(vacante.fechaCierre) || '—',
    },
    {
      key: 'postulantes',
      header: 'Postulantes',
      render: ({ vacante, postulantes }) =>
        postulantes > 0 ? (
          <Link
            className={styles.enlace}
            to={`${PATHS.empresa.postulantes}?vacante=${encodeURIComponent(vacante.id)}`}
            aria-label={`Ver ${postulantes} de ${vacante.titulo}`}
          >
            Ver {postulantes}
          </Link>
        ) : (
          '0'
        ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: ({ vacante, postulantes }) => {
        const editable = esEditable(vacante)
        const cerrable = vacante.estado === 'Publicada'
        const eliminable = puedeEliminar(postulantes)
        return (
          <div className={styles.acciones}>
            {editable && (
              <ButtonLink
                size="sm"
                variant="secondary"
                icon={<Pencil size={14} />}
                to={`${PATHS.empresa.nuevaVacante}?editar=${encodeURIComponent(vacante.id)}`}
                aria-label={`Editar ${vacante.titulo}`}
              >
                Editar
              </ButtonLink>
            )}
            {cerrable && (
              <Button
                size="sm"
                variant="secondary"
                icon={<Lock size={14} />}
                className={styles.botonCerrar}
                onClick={() => pedirCierre(vacante)}
                aria-label={`Cerrar ${vacante.titulo}`}
              >
                Cerrar
              </Button>
            )}
            {eliminable && (
              <Button
                size="sm"
                variant="secondary"
                icon={<Trash2 size={14} />}
                className={styles.botonEliminar}
                onClick={() => pedirEliminacion(vacante)}
                aria-label={`Eliminar ${vacante.titulo}`}
              >
                Eliminar
              </Button>
            )}
            {!editable && !cerrable && !eliminable && (
              <span className={styles.secundario}>Sin acciones</span>
            )}
          </div>
        )
      },
    },
  ]

  const habilitada = puedePublicar(datos?.empresa ?? null)
  const botonPublicar = (
    <ButtonLink to={PATHS.empresa.nuevaVacante} icon={<FilePlus2 size={18} />}>
      Publicar vacante
    </ButtonLink>
  )

  return (
    <>
      <Encabezado
        migas={[
          { label: 'Portal empresarial', to: PATHS.empresa.inicio },
          { label: 'Mis vacantes' },
        ]}
        title="Mis vacantes"
        description="Revisa el estado de tus vacantes, corrígelas o ciérralas cuando termines el proceso."
        actions={habilitada && datos?.filas.length ? botonPublicar : undefined}
      />
      {estado === 'error' ? (
        <ErrorState
          title="No pudimos cargar tus vacantes"
          description={error ?? undefined}
          actions={
            <Button icon={<RotateCcw size={18} />} onClick={recargar}>
              Reintentar
            </Button>
          }
        />
      ) : !datos ? (
        <LoadingState label="Cargando tus vacantes…" />
      ) : (
        <div className={styles.columna}>
          {!habilitada && <AvisoBloqueo empresa={datos.empresa} />}
          {datos.filas.length > 0 ? (
            <DataTable
              caption="Mis vacantes"
              hideCaption
              columns={columnas}
              rows={datos.filas}
              getRowKey={({ vacante }) => vacante.id}
            />
          ) : (
            <EmptyState
              title="Aún no tienes vacantes"
              description={
                habilitada
                  ? 'Publica la primera: el Centro de Negocios la revisará antes de mostrarla a los candidatos.'
                  : 'Podrás crear la primera cuando tu empresa esté aprobada.'
              }
              actions={habilitada ? botonPublicar : undefined}
            />
          )}
        </div>
      )}

      <Modal
        open={porCerrar !== null}
        onClose={() => pedirCierre(null)}
        title="¿Cerrar esta vacante?"
        description={porCerrar?.titulo ?? ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => pedirCierre(null)} disabled={cerrando}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={cerrando}
              onClick={() => porCerrar && void cerrar(porCerrar)}
            >
              Cerrar vacante
            </Button>
          </>
        }
      >
        <div className={styles.columna}>
          <p>
            Dejará de recibir postulaciones y no podrás reabrirla. Conservarás los postulantes
            actuales y podrás seguir gestionándolos.
          </p>
          {errorCierre && (
            <Alert tone="danger" live title="No se cerró la vacante">
              {errorCierre}
            </Alert>
          )}
        </div>
      </Modal>

      <Modal
        open={porEliminar !== null}
        onClose={() => pedirEliminacion(null)}
        title="¿Eliminar esta vacante?"
        description={porEliminar?.titulo ?? ''}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => pedirEliminacion(null)}
              disabled={eliminando}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={eliminando}
              onClick={() => porEliminar && void eliminar(porEliminar)}
            >
              Eliminar vacante
            </Button>
          </>
        }
      >
        <div className={styles.columna}>
          <p>
            Nadie ha postulado a esta vacante. Se borrará por completo y no podrás recuperarla; si
            solo quieres dejar de recibir postulaciones, ciérrala.
          </p>
          {errorEliminar && (
            <Alert tone="danger" live title="No se eliminó la vacante">
              {errorEliminar}
            </Alert>
          )}
        </div>
      </Modal>
    </>
  )
}
