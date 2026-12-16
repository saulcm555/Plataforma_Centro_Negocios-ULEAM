import { HojaDeVida as HojaEstandarizada } from '@/features/perfil/HojaDeVida'
import { formatDate } from '@/lib/format'
import { Card, TagChip } from '@/ui'
import type { Postulante } from './ats'
import { mostrarFecha, NIVEL_LABELS } from './vacantesEmpresa'
import styles from './vacantesEmpresa.module.css'

/**
 * Resumen de la hoja de vida para la empresa. Omite cédula y fecha de nacimiento: no hacen falta
 * para decidir. Se conserva para los registros anteriores sin una copia del CV.
 */
function HojaDeVidaHistorica({ postulante }: { postulante: Postulante }) {
  const { candidato, correo } = postulante
  const situacion =
    candidato.tipo === 'graduado'
      ? `Graduado/a${candidato.anioGraduacion ? ` en ${candidato.anioGraduacion}` : ''}`
      : `Estudiante${candidato.semestre ? `, semestre ${candidato.semestre}` : ''}`

  return (
    <div className={styles.columna}>
      <section className={styles.seccion}>
        <h3>Formación y contacto</h3>
        <p>
          {candidato.carrera} · {situacion}
        </p>
        <p className={styles.secundario}>{candidato.facultad}</p>
        <p>{[candidato.ciudad, candidato.celular, correo].filter(Boolean).join(' · ')}</p>
      </section>
      {candidato.resumen && (
        <section className={styles.seccion}>
          <h3>Resumen</h3>
          <p>{candidato.resumen}</p>
        </section>
      )}
      <section className={styles.seccion}>
        <h3>Competencias</h3>
        {candidato.competencias.length > 0 ? (
          <ul className={styles.chips}>
            {candidato.competencias.map((c) => (
              <li key={c.nombre}>
                <TagChip>{`${c.nombre} · ${NIVEL_LABELS[c.nivel]}`}</TagChip>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.secundario}>No registró competencias.</p>
        )}
      </section>
      <section className={styles.seccion}>
        <h3>Experiencia</h3>
        {candidato.experiencia.map((e) => (
          <div key={e.id}>
            <p>
              <strong>{e.cargo}</strong> · {e.organizacion}
            </p>
            <p className={styles.secundario}>
              {mostrarFecha(e.inicio)} – {e.fin ? mostrarFecha(e.fin) : 'Actualidad'}
            </p>
            {e.descripcion && <p>{e.descripcion}</p>}
          </div>
        ))}
        {candidato.experiencia.length === 0 && (
          <p className={styles.secundario}>No registró experiencia.</p>
        )}
      </section>
      {candidato.certificados.length > 0 && (
        <section className={styles.seccion}>
          <h3>Certificados</h3>
          <ul>
            {candidato.certificados.map((c) => (
              <li key={c.id}>
                {c.nombre} ({formatDate(new Date(c.subidoEn))})
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export function HojaDeVida({ postulante }: { postulante: Postulante }) {
  const { hojaDeVida, mensaje } = postulante.postulacion
  if (!hojaDeVida) return <HojaDeVidaHistorica postulante={postulante} />

  return (
    <div className={styles.columna}>
      {mensaje && (
        <Card title="Mensaje de la persona candidata" titleAs="h3" compact>
          {mensaje}
        </Card>
      )}
      <HojaEstandarizada candidato={hojaDeVida.perfil} correo={hojaDeVida.correo} />
    </div>
  )
}
