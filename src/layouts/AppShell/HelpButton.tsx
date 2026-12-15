import { CircleHelp } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { CONTACTO_CENTRO } from '@/app/contacto'
import { PATHS } from '@/app/paths'
import { cx } from '@/lib/cx'
import { Modal } from '@/ui'
import styles from './AppShell.module.css'

/** Botón «Ayuda» de la barra superior: abre la mesa de ayuda del Centro de Negocios. */
export function HelpButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={cx(styles.iconButton, styles.ghostButton)}
        onClick={() => setOpen(true)}
        aria-label="Ayuda"
        aria-haspopup="dialog"
      >
        <CircleHelp size={20} aria-hidden="true" />
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Mesa de ayuda del Centro de Negocios"
      >
        <p>Atendemos de lunes a viernes. Escríbenos o llámanos si algo no funciona como esperas.</p>
        <ul className={styles.helpList}>
          <li>
            Correo: <strong>{CONTACTO_CENTRO.correo}</strong>
          </li>
          <li>
            Teléfono: <strong>{CONTACTO_CENTRO.telefono}</strong> ({CONTACTO_CENTRO.horario})
          </li>
          <li>Dirección: {CONTACTO_CENTRO.direccion}</li>
        </ul>
        <p>
          ¿Dudas sobre los estados de una solicitud? Revisa la{' '}
          <Link to={PATHS.guiaEstados} onClick={() => setOpen(false)}>
            guía de estados de interfaz
          </Link>
          .
        </p>
      </Modal>
    </>
  )
}
