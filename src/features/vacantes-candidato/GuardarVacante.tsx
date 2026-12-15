import { Heart } from 'lucide-react'
import { useState } from 'react'
import { RepositoryError, vacantesGuardadasRepo, type VacanteGuardada } from '@/data'
import { Button, useToast } from '@/ui'
import styles from './vacantesCandidato.module.css'

interface Props {
  candidatoId: string
  vacanteId: string
  titulo: string
  guardada: VacanteGuardada | undefined
  conTexto?: boolean
}

export function GuardarVacante({ candidatoId, vacanteId, titulo, guardada, conTexto }: Props) {
  const [ocupado, setOcupado] = useState(false)
  const { showToast } = useToast()
  const texto = guardada ? 'Quitar de guardadas' : 'Guardar'

  async function alternar() {
    setOcupado(true)
    try {
      if (guardada) {
        await vacantesGuardadasRepo.remove(guardada.id)
      } else {
        await vacantesGuardadasRepo.create({
          id: `guardada-${candidatoId}-${vacanteId}`,
          candidatoId,
          vacanteId,
        })
      }
    } catch (error) {
      showToast({
        tone: 'danger',
        title: 'No pudimos actualizar tus guardadas',
        message: error instanceof RepositoryError ? error.message : 'Inténtalo de nuevo.',
      })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Button
      variant={conTexto ? 'secondary' : 'tertiary'}
      size={conTexto ? 'md' : 'sm'}
      aria-label={`${texto} ${titulo}`}
      aria-pressed={Boolean(guardada)}
      loading={ocupado}
      onClick={() => void alternar()}
      icon={<Heart size={18} fill={guardada ? 'currentColor' : 'none'} />}
    >
      {conTexto && <span className={styles.textoGuardada}>{texto}</span>}
    </Button>
  )
}
