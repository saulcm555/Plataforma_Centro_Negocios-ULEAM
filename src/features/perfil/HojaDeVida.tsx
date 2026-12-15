import type { PerfilHojaDeVida } from '@/data'
import { Avatar, Logo } from '@/ui'
import styles from './HojaDeVida.module.css'
import { contenidoCv, type OpcionesCv } from './perfil'

interface HojaDeVidaProps extends OpcionesCv {
  candidato: PerfilHojaDeVida
  correo: string
}

/**
 * Hoja de vida estandarizada ULEAM (C3). Reutilizable: la Parte 6 puede mostrarla a la empresa (B4)
 * y la Parte 7 antes de postular (C6). No incluye cédula ni fecha de nacimiento.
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
      <div className={styles.membrete}>
        <Logo height={40} />
        <div className={styles.membreteTexto}>
          <p className={styles.tipo}>{cv.encabezado}</p>
          <p className={styles.secundario}>{cv.origen}</p>
        </div>
      </div>
      <div className={styles.cuerpo}>
        <div className={styles.persona}>
          <Avatar name={cv.nombre} size={64} imageUrl={cv.foto} decorative />
          <div>
            <h2 className={styles.nombre}>{cv.nombre}</h2>
            <p className={styles.profesion}>{cv.profesion}</p>
          </div>
        </div>
        <ul className={styles.contacto}>
          {cv.contacto.map((dato) => (
            <li key={dato}>{dato}</li>
          ))}
        </ul>
        {cv.secciones.map((seccion) => (
          <section key={seccion.id} className={styles.seccion}>
            <h3 className={styles.tituloSeccion}>{seccion.titulo}</h3>
            {seccion.bloques.map((bloque, index) => (
              <div key={`${seccion.id}-${index}`}>
                {bloque.titulo && <p className={styles.tituloBloque}>{bloque.titulo}</p>}
                {bloque.detalle && <p className={styles.secundario}>{bloque.detalle}</p>}
                {bloque.texto && <p className={styles.texto}>{bloque.texto}</p>}
              </div>
            ))}
          </section>
        ))}
        <p className={styles.pie}>
          <span>{cv.pie}</span>
          <span>{cv.aviso}</span>
        </p>
      </div>
    </article>
  )
}
