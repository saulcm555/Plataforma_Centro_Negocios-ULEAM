import { BadgeCheck, Clock, MapPin, Pencil, Wallet } from 'lucide-react'
import type { Empresa, Vacante } from '@/data'
import { initialsOf } from '@/lib/format'
import { Badge, Button, TagChip } from '@/ui'
import { mostrarFecha, mostrarSalario, NIVEL_LABELS } from './vacantesEmpresa'
import styles from './vacantesEmpresa.module.css'

type DatosVista = Omit<Vacante, 'id' | 'empresaId' | 'estado' | 'creadaEn'>

/** Tarjeta "Vista previa para candidatos" de B3: así se verá la vacante en C4. */
export function VistaPrevia({ vacante, empresa }: { vacante: DatosVista; empresa: Empresa }) {
  const nombre = empresa.nombreComercial || empresa.razonSocial
  const lugar = [vacante.ubicacion, vacante.modalidad].filter(Boolean).join(' · ')
  return (
    <div className={styles.previa}>
      <div className={styles.persona}>
        <span className={styles.logoEmpresa} aria-hidden="true">
          {initialsOf(empresa.razonSocial)}
        </span>
        <div className={styles.celda}>
          <strong className={styles.previaTitulo}>{vacante.titulo || 'Título del puesto'}</strong>
          <span className={styles.empresaPrevia}>
            {nombre}
            <BadgeCheck
              size={14}
              className={styles.verificada}
              aria-label="Empresa verificada"
              role="img"
            />
          </span>
        </div>
      </div>
      <ul className={styles.datosPrevia}>
        {lugar && (
          <li>
            <MapPin size={16} aria-hidden="true" /> {lugar}
          </li>
        )}
        <li>
          <Wallet size={16} aria-hidden="true" />{' '}
          {vacante.salario === null ? 'Salario por definir' : mostrarSalario(vacante)}
        </li>
      </ul>
      <div className={styles.acciones}>
        <Badge tone="brand">{vacante.tipo}</Badge>
        {vacante.area && <Badge>{vacante.area}</Badge>}
      </div>
      <p className={styles.pie}>
        <Clock size={14} aria-hidden="true" /> Se publicará tras moderación
      </p>
    </div>
  )
}

interface ResumenVacanteProps {
  vacante: DatosVista
  /** Si se indica, cada sección muestra "Editar" y lleva a su paso. */
  onEditar?: (paso: number) => void
  /** Nivel de los títulos de sección, según dónde se muestre. */
  nivel?: 'h2' | 'h3'
}

/** Resumen completo de la vacante: paso 4 de B3 y "Ver vacante" de B4. */
export function ResumenVacante({ vacante, onEditar, nivel: Titulo = 'h3' }: ResumenVacanteProps) {
  const seccion = (titulo: string, paso: number) => (
    <div className={styles.resumenCabecera}>
      <Titulo className={styles.resumenTitulo}>{titulo}</Titulo>
      {onEditar && (
        <Button
          size="sm"
          variant="tertiary"
          icon={<Pencil size={16} />}
          onClick={() => onEditar(paso)}
          aria-label={`Editar ${titulo.toLowerCase()}`}
        >
          Editar
        </Button>
      )}
    </div>
  )

  return (
    <div className={styles.resumen}>
      <section className={styles.seccion}>
        {seccion('Información del puesto', 0)}
        <dl className={styles.definiciones}>
          <dt>Título</dt>
          <dd>{vacante.titulo}</dd>
          <dt>Tipo</dt>
          <dd>{vacante.tipo}</dd>
          <dt>Área</dt>
          <dd>{vacante.area}</dd>
          <dt>Modalidad</dt>
          <dd>{vacante.modalidad}</dd>
          <dt>Ubicación</dt>
          <dd>{vacante.ubicacion}</dd>
        </dl>
      </section>
      <section className={styles.seccion}>
        {seccion('Requisitos y competencias', 1)}
        <ul className={styles.chips} aria-label="Competencias requeridas">
          {vacante.competenciasRequeridas.map((c) => (
            <li key={c.nombre}>
              <TagChip>{`${c.nombre} · ${NIVEL_LABELS[c.nivel]}`}</TagChip>
            </li>
          ))}
        </ul>
        {vacante.requisitos.length > 0 && (
          <ul className={styles.lista}>
            {vacante.requisitos.map((requisito) => (
              <li key={requisito}>{requisito}</li>
            ))}
          </ul>
        )}
        {vacante.descripcion && (
          <>
            <p className={styles.etiqueta}>Funciones del puesto</p>
            <p className={styles.textoLargo}>{vacante.descripcion}</p>
          </>
        )}
      </section>
      <section className={styles.seccion}>
        {seccion('Condiciones', 2)}
        <dl className={styles.definiciones}>
          <dt>Salario</dt>
          <dd>{mostrarSalario(vacante)}</dd>
          <dt>Publicación</dt>
          <dd>{mostrarFecha(vacante.fechaPublicacion)}</dd>
          <dt>Cierre</dt>
          <dd>{mostrarFecha(vacante.fechaCierre)}</dd>
        </dl>
      </section>
    </div>
  )
}
