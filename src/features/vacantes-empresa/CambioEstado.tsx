import { useState } from 'react'
import { ESTADO_POSTULACION_LABELS, RepositoryError, type EstadoPostulacion } from '@/data'
import { Alert, Button, Select, TextArea, useToast } from '@/ui'
import { useForm } from '@/validation'
import { cambiarEstado, TRANSICIONES, type Postulante } from './ats'
import styles from './vacantesEmpresa.module.css'

interface CambioEstadoProps {
  postulante: Postulante
  /** Estado elegido en el menú "Mover a…" de la tarjeta. */
  estadoInicial?: EstadoPostulacion
  onCancelar: () => void
  onGuardado: () => void
}

/** Confirmación del cambio de estado; al descartar, el motivo es obligatorio. */
export function CambioEstado({
  postulante,
  estadoInicial,
  onCancelar,
  onGuardado,
}: CambioEstadoProps) {
  const { postulacion, nombre } = postulante
  const { showToast } = useToast()
  const [errorEnvio, setErrorEnvio] = useState('')
  const form = useForm<{ estado: EstadoPostulacion | ''; nota: string }>({
    valoresIniciales: { estado: estadoInicial ?? '', nota: '' },
    reglas: {
      estado: (v) => (v ? null : 'Selecciona el nuevo estado.'),
      nota: (v, todos) =>
        todos.estado === 'Descartada' && !v.trim()
          ? 'Escribe el motivo del descarte; la persona candidata podrá leerlo.'
          : null,
    },
  })
  const descartar = form.valores.estado === 'Descartada'

  const guardar = form.handleSubmit(async ({ estado, nota }) => {
    if (!estado) return
    setErrorEnvio('')
    try {
      await cambiarEstado(postulacion.id, estado, nota)
    } catch (causa) {
      setErrorEnvio(
        causa instanceof RepositoryError ? causa.message : 'No pudimos guardar el cambio.',
      )
      return
    }
    showToast({
      title: 'Estado actualizado',
      message: `${nombre} pasó a «${ESTADO_POSTULACION_LABELS[estado]}».`,
    })
    onGuardado()
  })

  return (
    <form onSubmit={(event) => void guardar(event)} noValidate className={styles.columna}>
      <p>
        Estado actual: <strong>{ESTADO_POSTULACION_LABELS[postulacion.estado]}</strong>
      </p>
      <Select
        label="Nuevo estado"
        placeholder="Selecciona un estado"
        options={TRANSICIONES[postulacion.estado].map((estado) => ({
          value: estado,
          label: ESTADO_POSTULACION_LABELS[estado],
        }))}
        required
        {...form.campo('estado')}
        onChange={(event) => {
          form.setValor('estado', event.target.value as EstadoPostulacion | '')
          form.setError('nota', undefined) // La obligación del motivo depende del estado.
        }}
      />
      <TextArea
        label={descartar ? 'Motivo del descarte' : 'Nota'}
        hint={
          descartar
            ? 'Explícalo con respeto y según los requisitos del puesto. La persona podrá leerlo.'
            : 'Por ejemplo, fecha y lugar de la entrevista. La persona podrá leerla.'
        }
        maxLength={300}
        required={descartar}
        showOptional
        {...form.campo('nota')}
      />
      {errorEnvio && (
        <Alert tone="danger" live title="No se cambió el estado">
          {errorEnvio}
        </Alert>
      )}
      <div className={styles.navegacion}>
        <Button variant="secondary" onClick={onCancelar} disabled={form.enviando}>
          Cancelar
        </Button>
        <Button type="submit" variant={descartar ? 'danger' : 'primary'} loading={form.enviando}>
          {descartar ? 'Descartar postulación' : 'Confirmar cambio'}
        </Button>
      </div>
    </form>
  )
}
