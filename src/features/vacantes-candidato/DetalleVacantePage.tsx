import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  Check,
  CircleHelp,
  MapPin,
  Wallet,
} from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { PATHS } from '@/app/paths'
import { CONTACTO_CENTRO } from '@/app/contacto'
import { useSession } from '@/auth'
import { candidatosRepo, empresasRepo, postulacionesRepo, useDatos, vacantesRepo } from '@/data'
import { evaluarAfinidad } from '@/data/afinidad'
import { mostrarSalario, NIVEL_LABELS } from '@/features/vacantes-empresa/vacantesEmpresa'
import { cx } from '@/lib/cx'
import { formatIsoDate } from '@/lib/format'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/ui'
import { REPOS_CATALOGO, vacanteDisponible } from './catalogo'
import { ConfirmarPostulacion } from './ConfirmarPostulacion'
import { GuardarVacante } from './GuardarVacante'
import styles from './vacantesCandidato.module.css'

async function cargarDetalle(id: string, usuarioId: string) {
  const [vacante, candidato] = await Promise.all([
    vacantesRepo.get(id),
    candidatosRepo.find((perfil) => perfil.usuarioId === usuarioId),
  ])
  if (
    !vacante ||
    vacante.marcadaInapropiada ||
    !['Publicada', 'Cerrada'].includes(vacante.estado)
  ) {
    return null
  }
  const [empresa, postulacion] = await Promise.all([
    empresasRepo.get(vacante.empresaId),
    candidato
      ? postulacionesRepo.find((item) => item.candidatoId === candidato.id && item.vacanteId === id)
      : null,
  ])
  return empresa ? { vacante, candidato, empresa, postulacion } : null
}

function Afinidad({ afinidad }: { afinidad: ReturnType<typeof evaluarAfinidad> }) {
  return (
    <Card as="section" compact className={styles.afinidad}>
      <div className={styles.resumenAfinidad}>
        {afinidad.porcentaje !== null && (
          <strong className={styles.porcentaje}>{afinidad.porcentaje} %</strong>
        )}
        <div>
          <h2>Afinidad con tu perfil</h2>
          <p className={styles.secundario}>
            {afinidad.porcentaje === null
              ? 'Esta vacante no especifica competencias para calcular la afinidad.'
              : `Cumples el nivel de ${afinidad.cumple.length} de ${afinidad.cumple.length + afinidad.pendiente.length} competencias.`}
          </p>
        </div>
      </div>
      {afinidad.porcentaje !== null && (
        <>
          <p className={styles.etiquetaAfinidad}>
            <strong>Competencias</strong>
            <span>
              {afinidad.cumple.length} de {afinidad.cumple.length + afinidad.pendiente.length}{' '}
              cumplidas
            </span>
          </p>
          <progress
            className={styles.medidor}
            value={afinidad.porcentaje}
            max={100}
            aria-label="Afinidad con la vacante"
          />
          <details className={styles.explicacion}>
            <summary>¿Cómo se calcula?</summary>
            <div className={styles.desglose}>
              <h3>Competencias que cumples</h3>
              {afinidad.cumple.length ? (
                <ul>
                  {afinidad.cumple.map(({ nombre, nivel }) => (
                    <li key={nombre}>
                      {nombre} · {NIVEL_LABELS[nivel]}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.secundario}>
                  Aún no cumples el nivel de ninguna competencia requerida.
                </p>
              )}
              <h3>Competencias por completar</h3>
              {afinidad.pendiente.length ? (
                <ul>
                  {afinidad.pendiente.map(({ nombre, nivel, puntos }) => (
                    <li key={nombre}>
                      {nombre} · {NIVEL_LABELS[nivel]}{' '}
                      {puntos ? '(subir de nivel)' : '(agregar al perfil)'}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.secundario}>Cumples todas las competencias solicitadas.</p>
              )}
              <p className={styles.secundario}>
                Cada competencia suma un punto si cumples el nivel, medio si tienes uno menor y cero
                si falta. El porcentaje divide los puntos obtenidos entre las competencias
                solicitadas.
              </p>
            </div>
          </details>
        </>
      )}
      <div className={styles.avisoAfinidad}>
        <strong>
          <CircleHelp size={14} aria-hidden="true" /> Uso responsable de la afinidad
        </strong>
        <p>
          Es una ayuda orientativa. La decisión la toma una persona. Comparamos únicamente
          competencias y niveles requeridos.
        </p>
      </div>
      <div className={styles.enlacesAfinidad}>
        <Link to={PATHS.privacidad}>Más información</Link>
        <a href={`mailto:${CONTACTO_CENTRO.correo}?subject=Reporte%20de%20afinidad`}>
          Reportar un error
        </a>
      </div>
    </Card>
  )
}

export default function DetalleVacantePage() {
  const { id = '' } = useParams()
  const { user } = useSession()
  const usuarioId = user?.id ?? ''
  const navigate = useNavigate()
  const [confirmarId, setConfirmarId] = useState<string | null>(null)
  const botonPostularId = useId()
  const { state } = useLocation()
  const busqueda = typeof state?.busqueda === 'string' ? state.busqueda : ''
  const volver = busqueda ? `${PATHS.candidato.vacantes}?${busqueda}` : PATHS.candidato.vacantes
  const { estado, datos, error, recargar } = useDatos(
    () => cargarDetalle(id, usuarioId),
    [id, usuarioId],
    {
      escuchar: [...REPOS_CATALOGO, 'postulaciones'],
    },
  )

  if (estado === 'error')
    return (
      <ErrorState
        title="No pudimos cargar la vacante"
        titleAs="h1"
        description={error ?? undefined}
        actions={<Button onClick={recargar}>Reintentar</Button>}
      />
    )
  if (estado === 'cargando' && datos?.vacante.id !== id)
    return <LoadingState label="Cargando detalle de la vacante…" />
  if (!datos)
    return (
      <EmptyState
        title="Vacante no disponible"
        titleAs="h1"
        description="Explora otras vacantes abiertas en el Centro de Negocios."
        actions={<ButtonLink to={volver}>Volver a las vacantes</ButtonLink>}
      />
    )

  const { vacante, candidato, empresa, postulacion } = datos
  const disponible = vacanteDisponible(vacante)
  const afinidad = evaluarAfinidad(candidato?.competencias ?? [], vacante.competenciasRequeridas)
  const competenciasCumplidas = new Set(afinidad.cumple.map(({ nombre }) => nombre))
  return (
    <div className={cx(styles.pagina, candidato && styles.conAcciones)}>
      <nav className={styles.migasDetalle} aria-label="Ruta de navegación">
        <Link to={PATHS.candidato.inicio}>Portal del candidato</Link>
        <span aria-hidden="true">/</span>
        <Link to={volver}>Vacantes</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{vacante.titulo}</span>
      </nav>
      <ButtonLink
        className={styles.volver}
        to={volver}
        variant="tertiary"
        size="sm"
        icon={<ArrowLeft size={18} />}
      >
        Resultados
      </ButtonLink>
      <Card className={styles.cabeceraDetalle}>
        <Avatar name={empresa.nombreComercial} size={40} decorative />
        <div className={styles.empresaTitulo}>
          <div className={styles.tituloDetalle}>
            <h1>{vacante.titulo}</h1>
            <Badge tone={vacante.tipo === 'Empleo' ? 'brand' : 'info'}>{vacante.tipo}</Badge>
          </div>
          <p className={styles.verificada}>
            {empresa.nombreComercial}
            {empresa.estado === 'Aprobada' && (
              <>
                <BadgeCheck size={17} aria-hidden="true" /> <span>Empresa verificada</span>
              </>
            )}
          </p>
          <ul className={styles.metadatos}>
            <li>
              <MapPin size={16} aria-hidden="true" />
              {vacante.ubicacion}
            </li>
            <li>
              <Briefcase size={16} aria-hidden="true" />
              {vacante.modalidad}
            </li>
            <li>
              <Wallet size={16} aria-hidden="true" />
              {mostrarSalario(vacante)}
            </li>
            <li>
              <CalendarDays size={16} aria-hidden="true" /> Cierra el{' '}
              <time dateTime={vacante.fechaCierre}>{formatIsoDate(vacante.fechaCierre)}</time>
            </li>
          </ul>
        </div>
        {candidato && (
          <div className={styles.accionesPostular}>
            <GuardarVacante
              candidatoId={candidato.id}
              vacanteId={vacante.id}
              titulo={vacante.titulo}
              guardada={candidato.vacantesGuardadas?.includes(vacante.id) ?? false}
              conTexto
            />
            {postulacion ? (
              <ButtonLink to={PATHS.candidato.postulaciones} variant="secondary">
                Ver mi postulación
              </ButtonLink>
            ) : (
              <Button
                id={botonPostularId}
                disabled={!disponible}
                icon={<ArrowRight size={18} />}
                onClick={() => setConfirmarId(id)}
              >
                Postularme
              </Button>
            )}
          </div>
        )}
      </Card>
      {!disponible && (
        <Alert tone="warning" title="Postulaciones cerradas">
          Esta vacante ya no admite postulaciones o aún no abre.
        </Alert>
      )}
      {!candidato && disponible && (
        <Alert
          tone="info"
          title="Completa tu perfil"
          actions={<ButtonLink to={PATHS.candidato.perfil}>Ir a mi perfil</ButtonLink>}
        >
          Necesitas una hoja de vida para postular.
        </Alert>
      )}
      <div className={styles.detalle}>
        <div className={styles.columnaDetalle}>
          <Card as="section" title="Descripción del puesto" className={styles.descripcionPuesto}>
            <p>{vacante.descripcion}</p>
            {vacante.requisitos.length > 0 && (
              <section>
                <h3>Requisitos del puesto</h3>
                <ul>
                  {vacante.requisitos.map((requisito, indice) => (
                    <li key={`${indice}-${requisito}`}>{requisito}</li>
                  ))}
                </ul>
              </section>
            )}
            <section>
              <h3>Competencias requeridas</h3>
              {vacante.competenciasRequeridas.length ? (
                <ul className={styles.etiquetas}>
                  {vacante.competenciasRequeridas.map(({ nombre, nivel }) => (
                    <li key={nombre}>
                      <Badge
                        tone={competenciasCumplidas.has(nombre) ? 'success' : 'neutral'}
                        withDot={false}
                      >
                        {competenciasCumplidas.has(nombre) && (
                          <Check size={13} aria-hidden="true" />
                        )}
                        {nombre} · {NIVEL_LABELS[nivel]}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>La empresa no especificó competencias.</p>
              )}
            </section>
            <section>
              <h3>Condiciones</h3>
              <p>
                {vacante.tipo} · {vacante.modalidad} · {mostrarSalario(vacante)}
              </p>
            </section>
          </Card>
        </div>
        <aside className={styles.columnaDetalle} aria-label="Afinidad y empresa">
          <Afinidad afinidad={afinidad} />
          <Card as="section" title="Sobre la empresa" compact>
            <p>
              <strong>{empresa.razonSocial}</strong>
            </p>
            <p className={styles.secundario}>
              {empresa.sector} · {empresa.ciudad}
            </p>
            {empresa.estado === 'Aprobada' && (
              <p className={styles.verificada}>
                <BadgeCheck size={16} aria-hidden="true" /> Verificada por el Centro de Negocios
              </p>
            )}
          </Card>
        </aside>
      </div>
      {confirmarId === id && candidato && user && (
        <ConfirmarPostulacion
          candidato={candidato}
          correo={user.correo}
          vacante={vacante}
          empresa={empresa}
          onClose={() => {
            setConfirmarId(null)
            requestAnimationFrame(() => document.getElementById(botonPostularId)?.focus())
          }}
          onSuccess={(enviada) =>
            void navigate(PATHS.candidato.postulaciones, { state: { enviada: enviada.id } })
          }
        />
      )}
    </div>
  )
}
