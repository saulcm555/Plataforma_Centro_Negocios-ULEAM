import { Check, FileText } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import {
  CONSENTIMIENTOS_VIGENTES,
  RepositoryError,
  type Candidato,
  type Empresa,
  type Postulacion,
  type Vacante,
} from '@/data'
import { HojaDeVida } from '@/features/perfil/HojaDeVida'
import { nombreArchivoCv } from '@/features/perfil/perfil'
import { Alert, Avatar, Button, Checkbox, Modal, TextArea } from '@/ui'
import { validar } from '@/validation'
import { enviarPostulacion, LIMITE_MENSAJE, prepararHojaDeVida } from './postular'
import styles from './vacantesCandidato.module.css'

interface Props {
  candidato: Candidato
  correo: string
  vacante: Vacante
  empresa: Empresa
  onClose: () => void
  onSuccess: (postulacion: Postulacion) => void
}

export function ConfirmarPostulacion({
  candidato,
  correo,
  vacante,
  empresa,
  onClose,
  onSuccess,
}: Props) {
  const [aceptado, setAceptado] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [errorConsentimiento, setErrorConsentimiento] = useState<string | null>(null)
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [mostrarCv, setMostrarCv] = useState(false)
  const [hojaDeVida] = useState(() => prepararHojaDeVida(candidato, correo))
  const formId = useId()
  const cvId = useId()

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando) return

    const error = validar.consentimiento(aceptado)
    setErrorConsentimiento(error)
    if (error) {
      evento.currentTarget.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus()
      return
    }

    setEnviando(true)
    setErrorEnvio(null)
    try {
      const postulacion = await enviarPostulacion({
        usuarioId: candidato.usuarioId,
        candidatoId: candidato.id,
        vacanteId: vacante.id,
        aceptado,
        mensaje,
        hojaDeVida,
      })
      onSuccess(postulacion)
    } catch (causa) {
      setErrorEnvio(
        causa instanceof RepositoryError
          ? causa.message
          : 'No pudimos enviar la postulación. Inténtalo de nuevo.',
      )
      setEnviando(false)
    }
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!enviando) onClose()
      }}
      title="Confirmar postulación"
      className={styles.confirmacion}
      footer={
        <>
          <Button variant="secondary" disabled={enviando} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={enviando} icon={<Check size={16} />}>
            Enviar postulación
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className={styles.formPostulacion}
        onSubmit={(evento) => void enviar(evento)}
        noValidate
      >
        <div className={styles.resumenEnvio}>
          <Avatar name={empresa.nombreComercial} size={40} decorative />
          <div>
            <p>
              <strong>{vacante.titulo}</strong>
            </p>
            <p className={styles.secundario}>
              {empresa.nombreComercial} · {vacante.ubicacion} · {vacante.modalidad}
            </p>
          </div>
        </div>
        <div className={styles.archivoEnvio}>
          <FileText size={22} aria-hidden="true" />
          <div>
            <p>
              <strong>{nombreArchivoCv(candidato)}</strong>
            </p>
            <p className={styles.secundario}>Hoja de vida estandarizada ULEAM</p>
          </div>
          <Button
            variant="tertiary"
            size="sm"
            aria-expanded={mostrarCv}
            aria-controls={cvId}
            aria-label={mostrarCv ? 'Ocultar CV' : 'Ver CV'}
            onClick={() => setMostrarCv(!mostrarCv)}
          >
            {mostrarCv ? 'Ocultar' : 'Ver'}
          </Button>
        </div>
        <div id={cvId} hidden={!mostrarCv}>
          {mostrarCv && <HojaDeVida candidato={hojaDeVida.perfil} correo={hojaDeVida.correo} />}
        </div>
        <TextArea
          label="Mensaje para la empresa"
          showOptional
          rows={3}
          placeholder="Cuéntale a la empresa por qué te interesa esta vacante…"
          maxLength={LIMITE_MENSAJE}
          hint={`${mensaje.length}/${LIMITE_MENSAJE} caracteres`}
          value={mensaje}
          disabled={enviando}
          onChange={(e) => setMensaje(e.target.value)}
        />
        <Checkbox
          label={CONSENTIMIENTOS_VIGENTES.compartirDatos.texto}
          hint={`Destinatario: ${empresa.nombreComercial}.`}
          checked={aceptado}
          disabled={enviando}
          onChange={(evento) => {
            setAceptado(evento.target.checked)
            setErrorConsentimiento(null)
          }}
          {...(errorConsentimiento ? { error: errorConsentimiento } : {})}
        />
        {errorEnvio && (
          <Alert tone="danger" live>
            {errorEnvio}
          </Alert>
        )}
      </form>
    </Modal>
  )
}
