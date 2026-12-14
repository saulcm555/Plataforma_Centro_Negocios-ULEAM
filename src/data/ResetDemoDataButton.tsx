import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Button, Modal, useToast, type ButtonVariant } from '@/ui'
import { restablecerDatosDemo } from './repositories'

interface ResetDemoDataButtonProps {
  variant?: ButtonVariant
  /** Se ejecuta después de restablecer (p. ej. para recargar la pantalla actual). */
  onReset?: () => void
}

/**
 * Botón "Restablecer datos de demostración" con confirmación, pensado para la sustentación:
 * deshace todo lo creado durante la prueba y vuelve a los datos semilla.
 */
export function ResetDemoDataButton({ variant = 'tertiary', onReset }: ResetDemoDataButtonProps) {
  const [open, setOpen] = useState(false)
  const { showToast } = useToast()

  function confirmar() {
    restablecerDatosDemo()
    setOpen(false)
    showToast({
      tone: 'success',
      title: 'Datos restablecidos',
      message: 'Se cargaron de nuevo los datos ficticios de demostración.',
    })
    onReset?.()
  }

  return (
    <>
      <Button
        variant={variant}
        size="sm"
        icon={<RotateCcw size={16} />}
        onClick={() => setOpen(true)}
      >
        Restablecer datos de demostración
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="¿Restablecer los datos de demostración?"
        description="Se borrarán las cuentas, vacantes, postulaciones e inscripciones creadas en este navegador y se cargarán de nuevo los datos ficticios originales. Esta acción no se puede deshacer."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={confirmar}>
              Sí, restablecer
            </Button>
          </>
        }
      />
    </>
  )
}
