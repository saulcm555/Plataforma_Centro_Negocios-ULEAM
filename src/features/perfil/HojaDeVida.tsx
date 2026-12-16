import type { PerfilHojaDeVida } from '@/data'
import { initialsOf } from '@/lib/format'
import styles from './HojaDeVida.module.css'
import { contenidoCv, type BloqueCv, type OpcionesCv } from './perfil'

interface HojaDeVidaProps extends OpcionesCv {
  candidato: PerfilHojaDeVida
  correo: string
}

/**
 * Hoja de vida estandarizada ULEAM (C3). Reutilizable: la Parte 6 puede mostrarla a la empresa (B4)
 * y la Parte 7 antes de postular (C6). No incluye cédula ni fecha de nacimiento.
 * El PDF (pdf.ts) replica este mismo diseño; si cambias uno, cambia el otro.
 *
 *   <HojaDeVida candidato={candidato} correo={user.correo} />
 */
export function HojaDeVida({
  candidato,
  correo,
  secciones,
  idioma = 'es',
  conFoto,
}: HojaDeVidaProps) {
  const cv = contenidoCv(candidato, correo, { secciones, idioma, conFoto })
  return (
    <article className={styles.hoja} lang={idioma} aria-label={`${cv.encabezado}: ${cv.nombre}`}>
      <header className={styles.encabezado}>
        <span className={styles.foto} aria-hidden="true">
          {cv.foto ? <img src={cv.foto} alt="" /> : initialsOf(cv.nombre)}
        </span>
        <div className={styles.identificacion}>
          <h2 className={styles.nombre}>{cv.nombre}</h2>
          <p className={styles.profesion}>{cv.profesion}</p>
          {cv.ubicacion && <p className={styles.secundario}>{cv.ubicacion}</p>}
          <ul className={styles.contacto}>
            {cv.contacto.map((dato) => (
              <li key={dato}>{dato}</li>
            ))}
          </ul>
        </div>
      </header>
      <div className={styles.cuerpo}>
        {cv.secciones.map((seccion) => (
          <section key={seccion.id} className={styles.seccion}>
            <h3 className={styles.tituloSeccion}>{seccion.titulo}</h3>
            {seccion.bloques.map((bloque, index) => (
              <Bloque key={`${seccion.id}-${index}`} bloque={bloque} />
            ))}
          </section>
        ))}
      </div>
      <p className={styles.pie}>
        <span>{cv.pie}</span>
        <span>{cv.aviso}</span>
      </p>
    </article>
  )
}

function Bloque({ bloque }: { bloque: BloqueCv }) {
  return (
    <div className={styles.bloque}>
      {(bloque.titulo || bloque.fecha) && (
        <p className={styles.filaTitulo}>
          <span className={styles.tituloBloque}>{bloque.titulo}</span>
          {bloque.fecha && <span className={styles.fecha}>{bloque.fecha}</span>}
        </p>
      )}
      {bloque.detalle && <p className={styles.secundario}>{bloque.detalle}</p>}
      {bloque.texto && (
        <p className={styles.texto}>
          {bloque.etiqueta && <strong>{bloque.etiqueta}: </strong>}
          {bloque.texto}
        </p>
      )}
      {bloque.puntos && bloque.puntos.length > 0 && (
        <ul className={styles.puntos}>
          {bloque.puntos.map((punto) => (
            <li key={punto}>{punto}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
