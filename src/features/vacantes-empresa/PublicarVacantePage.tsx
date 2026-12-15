import { RotateCcw } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/auth'
import { useDatos, vacantesRepo } from '@/data'
import { Button, ButtonLink, EmptyState, ErrorState, LoadingState } from '@/ui'
import { AvisoBloqueo } from './AvisoBloqueo'
import { EncabezadoPublicar, FormularioVacante } from './FormularioVacante'
import {
  empresaDeUsuario,
  esEditable,
  puedePublicar,
  sugerenciasDeCompetencias,
} from './vacantesEmpresa'

async function cargar(usuarioId: string, vacanteId: string | null) {
  const [empresa, vacante, sugerencias] = await Promise.all([
    empresaDeUsuario(usuarioId),
    vacanteId ? vacantesRepo.get(vacanteId) : null,
    sugerenciasDeCompetencias(),
  ])
  // Una empresa solo abre sus propias vacantes.
  return { empresa, vacante: vacante?.empresaId === empresa?.id ? vacante : null, sugerencias }
}

/** PARTE 6 – Marcos · B3 Publicar vacante. Con `?editar=<id>` corrige una existente. */
export default function PublicarVacantePage() {
  const { user } = useSession()
  const usuarioId = user?.id ?? ''
  const editarId = useSearchParams()[0].get('editar')
  const { estado, datos, error, recargar } = useDatos(
    () => cargar(usuarioId, editarId),
    [usuarioId, editarId],
  )
  const editando = editarId !== null

  if (estado === 'error') {
    return (
      <>
        <EncabezadoPublicar editando={editando} />
        <ErrorState
          title="No pudimos abrir el formulario"
          description={error ?? undefined}
          actions={
            <Button icon={<RotateCcw size={18} />} onClick={recargar}>
              Reintentar
            </Button>
          }
        />
      </>
    )
  }
  if (estado === 'cargando' || !datos) {
    return (
      <>
        <EncabezadoPublicar editando={editando} />
        <LoadingState label="Cargando el formulario…" />
      </>
    )
  }

  const { empresa, vacante, sugerencias } = datos
  if (!puedePublicar(empresa)) {
    return (
      <>
        <EncabezadoPublicar editando={editando} empresa={empresa} />
        <AvisoBloqueo empresa={empresa} />
      </>
    )
  }
  if (editando && (!vacante || !esEditable(vacante))) {
    return (
      <>
        <EncabezadoPublicar editando={editando} empresa={empresa} />
        <EmptyState
          title={vacante ? 'Esta vacante está cerrada' : 'No encontramos esa vacante'}
          description={
            vacante
              ? 'Una vacante cerrada no se puede editar. Publica una nueva si necesitas reabrir el proceso.'
              : 'Puede que se haya eliminado o que no pertenezca a tu empresa.'
          }
          actions={
            <ButtonLink to={PATHS.empresa.vacantes} variant="secondary">
              Volver a Mis vacantes
            </ButtonLink>
          }
        />
      </>
    )
  }
  return (
    <FormularioVacante
      key={vacante?.id ?? 'nueva'}
      empresa={empresa}
      vacante={vacante}
      sugerencias={sugerencias}
    />
  )
}
