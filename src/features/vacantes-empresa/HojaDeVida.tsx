import { HojaDeVida as HojaEstandarizada } from '@/features/perfil/HojaDeVida'
import { Card } from '@/ui'
import type { Postulante } from './ats'
import styles from './vacantesEmpresa.module.css'

/** Muestra la misma versión de la hoja de vida que la persona confirmó en C6. */
export function HojaDeVida({ postulante }: { postulante: Postulante }) {
  const { postulacion, candidato, correo } = postulante
  return (
    <div className={styles.columna}>
      {postulacion.mensaje && (
        <Card title="Mensaje de la persona candidata" titleAs="h3" compact>
          {postulacion.mensaje}
        </Card>
      )}
      <HojaEstandarizada
        candidato={postulacion.hojaDeVida?.perfil ?? candidato}
        correo={postulacion.hojaDeVida?.correo ?? correo}
      />
    </div>
  )
}
