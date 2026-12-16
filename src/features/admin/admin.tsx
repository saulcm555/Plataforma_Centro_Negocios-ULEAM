import type { ResultadoDatos } from '@/data'
import { Badge, Button, ErrorState, LoadingState } from '@/ui'
import { calcularFechaLimite, horasHabiles } from '../empresa-registro/plazo'

export function Plazo({ envio, ahora }: { envio: string; ahora: Date }) {
  const limite = calcularFechaLimite(envio)
  if (!limite) return <Badge>Sin fecha</Badge>
  if (ahora >= limite) return <Badge tone="danger">Vencida</Badge>
  const horas = horasHabiles(ahora, limite)
  return (
    <Badge tone={horas <= 6 ? 'danger' : horas <= 12 ? 'warning' : 'neutral'}>
      {horas < 1 ? 'Vence en menos de 1 h' : 'Vence en ' + Math.ceil(horas) + ' h'}
    </Badge>
  )
}

export function EstadoConsulta({ consulta }: { consulta: ResultadoDatos<unknown> }) {
  if (consulta.estado === 'error')
    return (
      <ErrorState
        title="No se pudieron cargar los datos"
        description={consulta.error ?? undefined}
        actions={<Button onClick={consulta.recargar}>Reintentar</Button>}
      />
    )
  return <LoadingState />
}
