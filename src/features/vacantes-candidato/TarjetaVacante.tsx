import { BadgeCheck, Briefcase, Clock, DollarSign, MapPin, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { PATHS } from '@/app/paths'
import type { Candidato } from '@/data'
import { evaluarAfinidad } from '@/data/afinidad'
import { haceDias } from '@/features/perfil/perfil'
import { mostrarSalario } from '@/features/vacantes-empresa/vacantesEmpresa'
import { Avatar, Badge, Card } from '@/ui'
import type { ResultadoVacante } from './catalogo'
import { GuardarVacante } from './GuardarVacante'
import styles from './vacantesCandidato.module.css'

interface Props extends ResultadoVacante {
  candidato: Candidato | null
  busqueda?: string
}

export function TarjetaVacante({ vacante, empresa, candidato, busqueda }: Props) {
  const afinidad = candidato
    ? evaluarAfinidad(candidato.competencias, vacante.competenciasRequeridas).porcentaje
    : null

  return (
    <Card as="article" compact className={styles.tarjeta}>
      <div className={styles.encabezadoTarjeta}>
        <Avatar name={empresa.nombreComercial} size={40} decorative />
        <div className={styles.empresaTitulo}>
          <h3>
            <Link to={PATHS.candidato.vacante(vacante.id)} state={{ busqueda }}>
              {vacante.titulo}
            </Link>
          </h3>
          <p className={styles.verificada}>
            {empresa.nombreComercial}
            {empresa.estado === 'Aprobada' && (
              <BadgeCheck size={16} aria-label="Empresa verificada" />
            )}
          </p>
        </div>
        {candidato && (
          <GuardarVacante
            candidatoId={candidato.id}
            vacanteId={vacante.id}
            titulo={vacante.titulo}
            guardada={candidato.vacantesGuardadas?.includes(vacante.id) ?? false}
          />
        )}
      </div>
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
          <DollarSign size={16} aria-hidden="true" />
          {mostrarSalario(vacante)}
        </li>
      </ul>
      <div className={styles.etiquetas}>
        <Badge tone={vacante.tipo === 'Empleo' ? 'brand' : 'info'}>{vacante.tipo}</Badge>
        <Badge tone="neutral" withDot={false}>
          {vacante.area}
        </Badge>
      </div>
      <div className={styles.pieTarjeta}>
        <span>
          <Clock size={15} aria-hidden="true" /> Publicada{' '}
          <time dateTime={vacante.fechaPublicacion}>{haceDias(vacante.fechaPublicacion)}</time>
        </span>
        {afinidad !== null && (
          <Badge tone={afinidad >= 70 ? 'success' : 'neutral'} withDot={false}>
            <Sparkles size={13} aria-hidden="true" /> {afinidad} % afín a tu perfil
          </Badge>
        )}
      </div>
    </Card>
  )
}
