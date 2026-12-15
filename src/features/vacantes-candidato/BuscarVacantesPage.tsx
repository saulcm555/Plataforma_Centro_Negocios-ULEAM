import { Search, SlidersHorizontal } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import { useDatos } from '@/data'
import { Encabezado } from '@/features/vacantes-empresa/Encabezado'
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  Select,
  TagChip,
  TextField,
} from '@/ui'
import {
  buscarVacantes,
  cargarCatalogo,
  FILTROS_VACIOS,
  REPOS_CATALOGO,
  type Filtros,
} from './catalogo'
import { FiltrosVacantes } from './FiltrosVacantes'
import { TarjetaVacante } from './TarjetaVacante'
import styles from './vacantesCandidato.module.css'

const CLAVES = Object.keys(FILTROS_VACIOS) as Array<keyof Filtros>
const TITULOS_FILTRO: Record<keyof Filtros, string> = {
  area: 'Área',
  modalidad: 'Modalidad',
  ubicacion: 'Ubicación',
  tipo: 'Tipo',
  minimo: 'Salario mínimo',
  maximo: 'Salario máximo',
  fecha: 'Publicación',
  verificadas: 'Empresas verificadas',
}
const POR_PAGINA = 6
const MIGAS = [{ label: 'Portal del candidato', to: PATHS.candidato.inicio }, { label: 'Vacantes' }]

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
  const activos = CLAVES.filter((clave) => filtros[clave])
  const claveFiltros = JSON.stringify(filtros)
  const resultados = buscarVacantes(datos?.resultados ?? [], consulta, filtros, orden)
  const totalPaginas = Math.max(1, Math.ceil(resultados.length / POR_PAGINA))
  const pagina = Math.min(
    totalPaginas,
    Math.max(1, Number.parseInt(params.get('pagina') ?? '1', 10) || 1),
  )
  const inicio = (pagina - 1) * POR_PAGINA
  const visibles = resultados.slice(inicio, inicio + POR_PAGINA)
  const areas = [
    ...new Set(
      (datos?.resultados ?? []).map(({ vacante }) => vacante.area).concat(filtros.area || []),
    ),
  ].sort()
  const ubicaciones = [
    ...new Set(
      (datos?.resultados ?? [])
        .map(({ vacante }) => vacante.ubicacion.split(',')[0]?.trim() ?? '')
        .concat(
          'Remoto',
          filtros.ubicacion
            ? [filtros.ubicacion.charAt(0).toUpperCase() + filtros.ubicacion.slice(1)]
            : [],
        ),
    ),
  ]
    .filter(Boolean)
    .sort()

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
    actualizar({ q: String(new FormData(evento.currentTarget).get('q') ?? '').trim() })
  }

  const controles = {
    iniciales: filtros,
    areas,
    ubicaciones,
    aplicar: (valores: Filtros) => {
      actualizar(valores)
      setHoja(false)
    },
    limpiar: () => actualizar(FILTROS_VACIOS),
  }

  return (
    <div className={styles.pagina}>
      <Encabezado
        migas={MIGAS}
        title="Buscar vacantes"
        description="Empleos y pasantías publicados en el Centro de Negocios."
      />
      <form
        className={styles.buscador}
        role="search"
        aria-label="Buscar vacantes"
        onSubmit={buscar}
      >
        <TextField
          key={consulta}
          name="q"
          label="¿Qué buscas?"
          placeholder="Cargo, empresa o palabra clave"
          defaultValue={consulta}
          maxLength={80}
          icon={<Search size={18} />}
        />
        <Button type="submit" icon={<Search size={17} />}>
          Buscar
        </Button>
      </form>
      <div className={styles.catalogo}>
        <aside className={styles.filtrosEscritorio} aria-label="Refinar resultados">
          <Card title="Filtros" compact>
            <FiltrosVacantes key={claveFiltros} {...controles} />
          </Card>
        </aside>
        <section className={styles.resultados} aria-label="Resultados de vacantes">
          <div className={styles.barraResultados}>
            <Button
              className={styles.filtrosMoviles}
              variant="secondary"
              icon={<SlidersHorizontal size={18} />}
              onClick={() => setHoja(true)}
            >
              Filtros{activos.length ? ` (${activos.length})` : ''}
            </Button>
            <Select
              label="Ordenar por"
              options={[
                { label: 'Más recientes', value: 'recientes' },
                { label: 'Mayor salario', value: 'salario' },
                { label: 'Próximas a cerrar', value: 'cierre' },
              ]}
              value={orden}
              onChange={(e) => actualizar({ orden: e.target.value })}
            />
          </div>
          {activos.length > 0 && (
            <div className={styles.etiquetas} aria-label="Filtros activos">
              {activos.map((clave) => {
                const valor =
                  clave === 'verificadas'
                    ? ''
                    : clave === 'fecha'
                      ? filtros.fecha === 'hoy'
                        ? 'Hoy'
                        : 'Últimos 7 días'
                      : filtros[clave]
                return (
                  <TagChip key={clave} onRemove={() => actualizar({ [clave]: '' })}>
                    {`${TITULOS_FILTRO[clave]}${valor ? ` · ${valor}` : ''}`}
                  </TagChip>
                )
              })}
            </div>
          )}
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
              <p className={styles.secundario} role="status">
                {resultados.length}{' '}
                {resultados.length === 1 ? 'vacante encontrada' : 'vacantes encontradas'}
                {consulta ? ` para «${consulta}»` : ''}
              </p>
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
                  {visibles.map(({ vacante, empresa }) => (
                    <TarjetaVacante
                      key={vacante.id}
                      vacante={vacante}
                      empresa={empresa}
                      candidato={datos.candidato}
                      guardada={datos.guardadas.get(vacante.id)}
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
                    disabled={pagina === 1}
                    onClick={() => actualizar({ pagina: String(pagina - 1) })}
                  >
                    Anterior
                  </Button>
                  <span aria-live="polite">
                    {pagina} de {totalPaginas}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagina === totalPaginas}
                    onClick={() => actualizar({ pagina: String(pagina + 1) })}
                  >
                    Siguiente
                  </Button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
      <Modal open={hoja} onClose={() => setHoja(false)} title="Filtros" size="sheet">
        <FiltrosVacantes key={claveFiltros} {...controles} />
      </Modal>
    </div>
  )
}
