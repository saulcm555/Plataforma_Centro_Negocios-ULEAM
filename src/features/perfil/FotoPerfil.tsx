import { useState } from 'react'
import { Avatar, Button, FileInput } from '@/ui'
import { TIPOS_ARCHIVO, validar } from '@/validation'
import styles from './perfil.module.css'

const LADO = 320

/** Recorta la imagen al centro y la reduce: así cabe en el almacenamiento del navegador. */
async function reducirFoto(archivo: File): Promise<string> {
  const imagen = await createImageBitmap(archivo)
  const lado = Math.min(imagen.width, imagen.height)
  const lienzo = document.createElement('canvas')
  lienzo.width = LADO
  lienzo.height = LADO
  const contexto = lienzo.getContext('2d')
  if (!contexto) throw new Error('El navegador no permite procesar la imagen.')
  // JPEG no tiene transparencia: sin este fondo, un PNG transparente saldría negro.
  contexto.fillStyle = 'white'
  contexto.fillRect(0, 0, LADO, LADO)
  const x = (imagen.width - lado) / 2
  const y = (imagen.height - lado) / 2
  contexto.drawImage(imagen, x, y, lado, lado, 0, 0, LADO, LADO)
  return lienzo.toDataURL('image/jpeg', 0.85)
}

interface FotoPerfilProps {
  nombre: string
  foto: string | undefined
  onChange: (foto: string | undefined) => void
}

/** Fotografía opcional del candidato: JPG o PNG de hasta 2 MB. */
export function FotoPerfil({ nombre, foto, onChange }: FotoPerfilProps) {
  const [error, setError] = useState<string>()

  async function elegir([archivo]: File[]) {
    const problema = validar.archivo(archivo, 'imagen')
    setError(problema ?? undefined)
    if (problema || !archivo) return
    try {
      onChange(await reducirFoto(archivo))
    } catch {
      setError('No pudimos leer la imagen. Elige otro archivo JPG o PNG.')
    }
  }

  return (
    <div className={styles.foto}>
      <div className={styles.fotoActual}>
        <Avatar name={nombre} size={64} imageUrl={foto} decorative />
        {foto && (
          <Button variant="tertiary" size="sm" onClick={() => onChange(undefined)}>
            Quitar foto
          </Button>
        )}
      </div>
      <div className={styles.agregarCampo}>
        <FileInput
          label="Fotografía (opcional)"
          accept={TIPOS_ARCHIVO.imagen.accept}
          hint="JPG o PNG, máximo 2 MB. Solo aparece en tu hoja de vida si tú eliges incluirla."
          files={[]}
          error={error}
          onFilesChange={elegir}
        />
      </div>
    </div>
  )
}
