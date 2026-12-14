import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PATHS } from '@/app/paths'
import { Button, Modal } from '@/ui'
import styles from './registro.module.css'

export function BarraRegistro() {
  const [ayuda, setAyuda] = useState(false)
  return (
    <div className={styles.fila}>
      <Link to={PATHS.home} className={styles.volver}>
        <ArrowLeft size={16} aria-hidden="true" /> Volver al inicio
      </Link>
      <div>
        <span className={styles.pregunta}>¿Necesitas ayuda?</span>
        <Button variant="tertiary" size="sm" onClick={() => setAyuda(true)}>
          Mesa de ayuda
        </Button>
      </div>
      <Modal open={ayuda} onClose={() => setAyuda(false)} title="Ayuda para crear tu cuenta">
        <p>
          Elige tu condición actual en la ULEAM. Si vas a publicar vacantes, selecciona Empresa.
        </p>
        <p>
          Usa solo datos ficticios. Para probar el registro, usa una cédula válida y un correo en
          minúsculas que no estén registrados. La pantalla de verificación te mostrará el código de
          prueba.
        </p>
        <p>
          Si ya tienes una cuenta pendiente de verificación,{' '}
          <Link to={PATHS.ingresar}>inicia sesión</Link> para retomarla.
        </p>
      </Modal>
    </div>
  )
}
