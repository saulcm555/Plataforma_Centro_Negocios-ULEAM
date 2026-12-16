import { ChevronLeft, ChevronRight, MapPin, Search, SlidersHorizontal } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import { useDatos } from '@/data'
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  TagChip,
} from '@/ui'
import {
  buscarVacantes,
  cargarCatalogo,
  FILTROS_VACIOS,
  OPCIONES_FECHA,
  OPCIONES_MULTIPLES,
  REPOS_CATALOGO,
  type Filtros,
} from './catalogo'
import { FiltrosVacantes } from './FiltrosVacantes'
import { TarjetaVacante } from './TarjetaVacante'
import styles from './vacantesCandidato.module.css'

const CLAVES = Object.keys(FILTROS_VACIOS) as Array<keyof Filtros>
const POR_PAGINA = 4
const MIGAS = [{ label: 'Portal del candidato', to: PATHS.candidato.inicio }, { label: 'Vacantes' }]

function paginasVisibles(pagina: number, total: number) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1)
  if (pagina <= 3) return [1, 2, 3, 'fin', total]
  if (pagina >= total - 2) return [1, 'inicio', total - 2, total - 1, total]
  return [1, 'inicio', pagina - 1, pagina, pagina + 1, 'fin', total]
}

export default function BuscarVacantesPage() {
  const { user } = useSession()
  const usuarioId = user?.id ?? ''
  const [params, setParams] = useSearchParams()
  const [hoja, setHoja] = useState(false)
  const { estado, datos, error, recargar } = useDatos(
    () => cargarCatalogo(usuarioId),
    [usuarioId],
    {
      escuchar: REPOS_CATALOGO,
    },
  )
  const consulta = params.get('q') ?? ''
  const orden = params.get('orden') ?? 'recientes'
  const filtros = { ...FILTROS_VACIOS }
  for (const clave of CLAVES) filtros[clave] = params.get(clave) ?? ''
  const resultados = buscarVacantes(datos?.resultados ?? [], consulta, filtros, orden)
  const totalPaginas = Math.max(1, Math.ceil(resultados.length / POR_PAGINA))
  const pagina = Math.min(
    totalPaginas,
    Math.max(1, Number.parseInt(params.get('pagina') ?? '1', 10) || 1),
  )
  const inicio = (pagina - 1) * POR_PAGINA
  const areas = [
    ...new Set(
      (datos?.resultados ?? []).map(({ vacante }) => vacante.area).concat(filtros.area || []),
    ),
  ].sort()
  const ubicaciones = new Map([
    ['manabi', 'Manabí (toda la provincia)'],
    ['remoto', 'Remoto'],
    ['chone', 'Chone, Manabí'],
  ])
  for (const { vacante } of datos?.resultados ?? []) {
    const ciudad = vacante.ubicacion.split(',')[0]?.trim().toLowerCase()
    if (ciudad && !ubicaciones.has(ciudad)) ubicaciones.set(ciudad, vacante.ubicacion)
  }
  if (filtros.ubicacion && !ubicaciones.has(filtros.ubicacion))
    ubicaciones.set(filtros.ubicacion, filtros.ubicacion)

  const activos = [
    ...(['tipo', 'modalidad'] as const).flatMap((clave) =>
      filtros[clave]
        .split(',')
        .filter(Boolean)
        .map((valor) => ({
          id: `${clave}-${valor}`,
          etiqueta: OPCIONES_MULTIPLES[clave][valor] ?? valor,
          quitar: () =>
            actualizar({
              [clave]: filtros[clave]
                .split(',')
                .filter((item) => item !== valor)
                .join(','),
            }),
        })),
    ),
    ...(['fecha', 'area', 'minimo', 'maximo', 'verificadas'] as const)
      .filter((clave) => filtros[clave])
      .map((clave) => ({
        id: clave,
        etiqueta: {
          fecha:
            OPCIONES_FECHA.find(({ value }) => value === filtros.fecha)?.label ?? filtros.fecha,
          area: filtros.area,
          minimo: `Salario mín. ${filtros.minimo}`,
          maximo: `Salario máx. ${filtros.maximo}`,
          verificadas: 'Empresas verificadas',
        }[clave],
        quitar: () => actualizar({ [clave]: '' }),
      })),
  ]

  function actualizar(cambios: Record<string, string>) {
    const siguientes = new URLSearchParams(params)
    for (const [clave, valor] of Object.entries({ pagina: '', ...cambios })) {
      if (valor) siguientes.set(clave, valor)
      else siguientes.delete(clave)
    }
    setParams(siguientes, { preventScrollReset: true })
  }

  function buscar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const campos = new FormData(evento.currentTarget)
    actualizar({
      q: String(campos.get('q') ?? '').trim(),
      ubicacion: String(campos.get('ubicacion') ?? ''),
    })
  }

  function irPagina(numero: number) {
    actualizar({ pagina: numero === 1 ? '' : String(numero) })
  }

  const filtrosSinUbicacion = { ...FILTROS_VACIOS, ubicacion: filtros.ubicacion }
  return (
    <div className={styles.pagina}>
      <div className={styles.cabeceraPantalla}>
        <PageHeader
          breadcrumbs={MIGAS}
          title="Buscar vacantes"
          description="Empleos y pasantías publicados por empresas verificadas por el Centro de Negocios."
        />
      </div>
      <form
        key={`${consulta}:${filtros.ubicacion}`}
        className={styles.buscador}
        role="search"
        aria-label="Buscar en el catálogo de vacantes"
        onSubmit={buscar}
      >
        <label className={styles.entradaBusqueda}>
          <Search size={18} aria-hidden="true" />
          <span className="visually-hidden">Cargo o palabra clave</span>
          <input
            name="q"
            type="search"
            enterKeyHint="search"
            placeholder="Cargo o palabra clave"
            defaultValue={consulta}
            maxLength={80}
          />
        </label>
        <label className={styles.ubicacionBusqueda}>
          <MapPin size={18} aria-hidden="true" />
          <span className="visually-hidden">Ubicación</span>
          <select name="ubicacion" defaultValue={filtros.ubicacion}>
            <option value="">Todas las ubicaciones</option>
            {[...ubicaciones].map(([valor, etiqueta]) => (
              <option key={valor} value={valor}>
                {etiqueta}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" icon={<Search size={16} />}>
          Buscar
        </Button>
      </form>
      <div className={styles.catalogo}>
        <aside className={styles.filtrosEscritorio} aria-label="Refinar resultados">
          <Card compact className={styles.panelFiltros}>
            <FiltrosVacantes
              iniciales={filtros}
              areas={areas}
              aplicar={actualizar}
              limpiar={() => actualizar(filtrosSinUbicacion)}
            />
          </Card>
        </aside>
        <section className={styles.resultados} aria-label="Resultados de vacantes">
          {activos.length > 0 && (
            <div className={styles.filtrosActivos}>
              <div className={styles.etiquetas} aria-label="Filtros activos">
                <span>Filtros activos:</span>
                {activos.map(({ id, etiqueta, quitar }) => (
                  <TagChip key={id} onRemove={quitar}>
                    {etiqueta}
                  </TagChip>
                ))}
              </div>
              <Button variant="tertiary" size="sm" onClick={() => actualizar(FILTROS_VACIOS)}>
                Limpiar todo
              </Button>
            </div>
          )}
          <div className={styles.barraResultados}>
            <Button
              className={styles.filtrosMoviles}
              variant="secondary"
              icon={<SlidersHorizontal size={18} />}
              onClick={() => setHoja(true)}
            >
              Filtros{activos.length ? ` (${activos.length})` : ''}
            </Button>
            {datos && estado !== 'error' && (
              <p className={styles.conteoResultados} role="status">
                <strong>{resultados.length}</strong>{' '}
                {resultados.length === 1 ? 'vacante encontrada' : 'vacantes encontradas'}
                {consulta ? ` para “${consulta}”` : ''}
              </p>
            )}
            <label className={styles.ordenResultados}>
              <span>Ordenar por:</span>
              <select value={orden} onChange={(e) => actualizar({ orden: e.target.value })}>
                <option value="recientes">Más recientes</option>
                <option value="salario">Mayor salario</option>
                <option value="cierre">Próximas a cerrar</option>
              </select>
            </label>
          </div>
          {estado === 'cargando' && !datos && <LoadingState label="Cargando vacantes…" />}
          {estado === 'error' && (
            <ErrorState
              title="No pudimos cargar las vacantes"
              description={error ?? undefined}
              actions={<Button onClick={recargar}>Reintentar</Button>}
            />
          )}
          {datos && estado !== 'error' && (
            <>
              {resultados.length === 0 ? (
                <EmptyState
                  title="No encontramos vacantes"
                  description="Prueba otra palabra clave o quita algunos filtros."
                  actions={
                    <Button variant="secondary" onClick={() => setParams({})}>
                      Limpiar filtros
                    </Button>
                  }
                />
              ) : (
                <div className={styles.tarjetas}>
                  {resultados.slice(inicio, inicio + POR_PAGINA).map(({ vacante, empresa }) => (
                    <TarjetaVacante
                      key={vacante.id}
                      vacante={vacante}
                      empresa={empresa}
                      candidato={datos.candidato}
                      busqueda={params.toString()}
                    />
                  ))}
                </div>
              )}
              {totalPaginas > 1 && (
                <nav className={styles.paginacion} aria-label="Páginas de resultados">
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label="Página anterior"
                    disabled={pagina === 1}
                    onClick={() => irPagina(pagina - 1)}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </Button>
                  {paginasVisibles(pagina, totalPaginas).map((numero) =>
                    typeof numero === 'number' ? (
                      <Button
                        key={numero}
                        size="sm"
                        variant={numero === pagina ? 'primary' : 'secondary'}
                        aria-current={numero === pagina ? 'page' : undefined}
                        aria-label={`Página ${numero}`}
                        onClick={() => irPagina(numero)}
                      >
                        {numero}
                      </Button>
                    ) : (
                      <span key={numero} aria-hidden="true">
                        …
                      </span>
                    ),
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label="Página siguiente"
                    disabled={pagina === totalPaginas}
                    onClick={() => irPagina(pagina + 1)}
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </Button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
      <Modal
        open={hoja}
        onClose={() => setHoja(false)}
        title="Filtros"
        size="sheet"
        className={styles.hojaFiltros}
      >
        <FiltrosVacantes
          movil
          ubicaciones={ubicaciones}
          key={JSON.stringify(filtros)}
          iniciales={filtros}
          areas={areas}
          aplicar={(valores) => {
            actualizar(valores)
            setHoja(false)
          }}
          limpiar={() => actualizar(FILTROS_VACIOS)}
          contar={(valores) =>
            buscarVacantes(datos?.resultados ?? [], consulta, valores, orden).length
          }
        />
      </Modal>
    </div>
  )
}
