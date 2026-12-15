import { PATHS } from '@/app/paths'
import type { Empresa } from '@/data'
import { Alert, ButtonLink } from '@/ui'

function explicacion(empresa: Empresa | null): string {
  if (!empresa) return 'Completa el registro de tu empresa y envíalo a verificación.'
  if (empresa.estado === 'Rechazada') {
    return `La verificación fue rechazada. Motivo: ${empresa.motivoRechazo ?? 'sin detalle'}`
  }
  return 'El Centro de Negocios está verificando tu empresa. La revisión toma máximo 48 horas laborables; cuando la apruebe, podrás publicar.'
}

/** Bloqueo de publicación mientras la empresa no esté Aprobada. */
export function AvisoBloqueo({ empresa }: { empresa: Empresa | null }) {
  return (
    <Alert
      tone={empresa?.estado === 'Rechazada' ? 'danger' : 'warning'}
      title="Todavía no puedes publicar vacantes"
      actions={
        <ButtonLink to={PATHS.empresa.inicio} variant="secondary" size="sm">
          Ver estado de verificación
        </ButtonLink>
      }
    >
      {explicacion(empresa)}
    </Alert>
  )
}
