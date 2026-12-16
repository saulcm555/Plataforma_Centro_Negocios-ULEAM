import { Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { RepositoryError, type Empresa } from '@/data'
import { Alert, Button, FileInput, Modal, TextField, useToast } from '@/ui'
import { TIPOS_ARCHIVO } from '@/validation'
import {
  NOMBRE_DOCUMENTO,
  reemplazarDocumento,
  sinErrores,
  solicitarCambioLegal,
  validarCambioLegal,
  type DocumentoVerificado,
  type ErroresCambioLegal,
} from './perfilEmpresa'
import styles from './perfilEmpresa.module.css'

const AVISO_REVISION =
  'Al enviarlo, tu empresa queda en verificación (máximo 48 horas laborables): no podrás publicar vacantes nuevas, pero las publicadas siguen activas.'

function mensajeDeError(causa: unknown): string {
  return causa instanceof RepositoryError
    ? causa.message
    : 'No pudimos enviar la solicitud. Revisa tu conexión e inténtalo de nuevo.'
}

const ID_FORM_LEGAL = 'form-cambio-legal'
const ID_FORM_DOCUMENTO = 'form-reemplazar-documento'

interface CambioLegalProps {
  empresa: Empresa
  onClose: () => void
}

/** Solicitud para cambiar la razón social o el RUC: exige el certificado y reabre la verificación. */
export function CambioLegalModal({ empresa, onClose }: CambioLegalProps) {
  const { showToast } = useToast()
  const [razonSocial, setRazonSocial] = useState(empresa.razonSocial)
  const [ruc, setRuc] = useState(empresa.ruc)
  const [certificado, setCertificado] = useState<File | null>(null)
  const [errores, setErrores] = useState<Partial<ErroresCambioLegal>>({})
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const nuevos = validarCambioLegal({ razonSocial, ruc, certificadoRuc: certificado })
    setErrores(nuevos)
    if (!sinErrores(nuevos)) return
    setEnviando(true)
    try {
      await solicitarCambioLegal(empresa.id, { razonSocial, ruc, certificadoRuc: certificado })
      showToast({
        tone: 'success',
        title: 'Cambio enviado a verificación',
        message: 'El Centro de Negocios revisará los nuevos datos legales.',
      })
      onClose()
    } catch (causa) {
      setError(mensajeDeError(causa))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Solicitar cambio de datos legales"
      description="Escribe los datos como aparecen en el certificado de RUC actualizado."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={enviando}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM_LEGAL} loading={enviando} icon={<Send size={18} />}>
            Enviar a verificación
          </Button>
        </>
      }
    >
      <form id={ID_FORM_LEGAL} className={styles.columna} onSubmit={enviar} noValidate>
        <TextField
          label="Razón social"
          required
          value={razonSocial}
          onChange={(e) => {
            setRazonSocial(e.target.value)
            setErrores((previos) => ({ ...previos, razonSocial: null }))
          }}
          error={errores.razonSocial ?? undefined}
        />
        <TextField
          label="RUC"
          required
          inputMode="numeric"
          value={ruc}
          onChange={(e) => {
            setRuc(e.target.value)
            setErrores((previos) => ({ ...previos, ruc: null }))
          }}
          error={errores.ruc ?? undefined}
          hint="13 dígitos terminados en 001."
        />
        <FileInput
          label="Certificado de RUC actualizado"
          accept={TIPOS_ARCHIVO.pdf.accept}
          hint="PDF, máximo 5 MB."
          required
          files={certificado ? [certificado] : []}
          onFilesChange={(archivos) => {
            setCertificado(archivos[0] ?? null)
            setErrores((previos) => ({ ...previos, certificadoRuc: null }))
          }}
          error={errores.certificadoRuc ?? undefined}
        />
        <Alert tone="warning">{AVISO_REVISION}</Alert>
        {error && (
          <Alert tone="danger" live title="No se envió la solicitud">
            {error}
          </Alert>
        )}
      </form>
    </Modal>
  )
}

interface ReemplazarDocumentoProps {
  empresaId: string
  tipo: DocumentoVerificado
  onClose: () => void
}

/** Reemplaza el certificado de RUC o el nombramiento; la empresa vuelve a verificación. */
export function ReemplazarDocumentoModal({ empresaId, tipo, onClose }: ReemplazarDocumentoProps) {
  const { showToast } = useToast()
  const [archivo, setArchivo] = useState<File | null>(null)
  const [errorCampo, setErrorCampo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const nombre = NOMBRE_DOCUMENTO[tipo]

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!archivo) {
      setErrorCampo(`Adjunta el nuevo ${nombre.toLowerCase()} en PDF (máx. 5 MB).`)
      return
    }
    setEnviando(true)
    try {
      await reemplazarDocumento(empresaId, tipo, archivo)
      showToast({
        tone: 'success',
        title: 'Documento enviado a verificación',
        message: `${nombre}: ${archivo.name}.`,
      })
      onClose()
    } catch (causa) {
      setError(mensajeDeError(causa))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Reemplazar ${nombre.toLowerCase()}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={enviando}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form={ID_FORM_DOCUMENTO}
            loading={enviando}
            icon={<Send size={18} />}
          >
            Enviar a verificación
          </Button>
        </>
      }
    >
      <form id={ID_FORM_DOCUMENTO} className={styles.columna} onSubmit={enviar} noValidate>
        <FileInput
          label={`Nuevo ${nombre.toLowerCase()}`}
          accept={TIPOS_ARCHIVO.pdf.accept}
          hint="PDF, máximo 5 MB."
          required
          files={archivo ? [archivo] : []}
          onFilesChange={(archivos) => {
            setArchivo(archivos[0] ?? null)
            setErrorCampo(null)
            setError(null)
          }}
          error={errorCampo ?? undefined}
        />
        <Alert tone="warning">{AVISO_REVISION}</Alert>
        {error && (
          <Alert tone="danger" live title="No se reemplazó el documento">
            {error}
          </Alert>
        )}
      </form>
    </Modal>
  )
}
