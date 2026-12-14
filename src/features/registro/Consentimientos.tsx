import { useState } from 'react'
import { Link } from 'react-router'
import { PATHS } from '@/app/paths'
import { CONSENTIMIENTOS_VIGENTES } from '@/data'
import { Button, Checkbox, Modal } from '@/ui'
import type { useForm } from '@/validation'
import { ContenidoLegal } from './Documentos'
import { titulos, versionDocumento, type Documento } from './versionDocumento'
import type { DatosRegistro } from './registroCandidato'
import styles from './Candidato.module.css'

type Formulario = ReturnType<typeof useForm<DatosRegistro>>

export function Consentimientos({ form }: { form: Formulario }) {
  const [documento, setDocumento] = useState<Documento | null>(null)
  const cerrar = () => setDocumento(null)
  return (
    <div className={styles.consentimientos}>
      {(['terminos', 'privacidad'] as const).map((tipo) => (
        <div key={tipo}>
          <Checkbox
            label={CONSENTIMIENTOS_VIGENTES[tipo].texto + ' *'}
            required
            onBlur={() => form.validarCampo(tipo)}
            {...form.casilla(tipo)}
          />
          <p>
            <Link
              to={PATHS[tipo]}
              onClick={(event) => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
                event.preventDefault()
                setDocumento(tipo)
              }}
            >
              Leer {titulos[tipo]}
            </Link>
            {' · '}
            {versionDocumento(tipo)}
          </p>
          <Modal
            open={documento === tipo}
            size="lg"
            onClose={cerrar}
            title={titulos[tipo]}
            description={versionDocumento(tipo)}
            footer={<Button onClick={cerrar}>Volver al registro</Button>}
          >
            <ContenidoLegal tipo={tipo} />
          </Modal>
        </div>
      ))}
      <Checkbox
        label={CONSENTIMIENTOS_VIGENTES.alertasVacantes.texto + ' (opcional)'}
        {...form.casilla('alertasVacantes')}
      />
    </div>
  )
}
