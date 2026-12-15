import { useId } from 'react'
import { generarId, type Experiencia } from '@/data'
import { mostrarFecha } from '@/features/vacantes-empresa/vacantesEmpresa'
import { Button, Checkbox, Modal, TextArea, TextField } from '@/ui'
import { aFechaIso, parseFecha, useForm, validar } from '@/validation'
import styles from './perfil.module.css'

interface ModalExperienciaProps {
  /** `null` para agregar una nueva. */
  experiencia: Experiencia | null
  onClose: () => void
  onGuardar: (experiencia: Experiencia) => void
}

const aIso = (valor: string) => {
  const fecha = parseFecha(valor)
  return fecha ? aFechaIso(fecha) : ''
}

/** Agrega o edita una experiencia. Valida que la fecha de fin no sea anterior a la de inicio. */
export function ModalExperiencia({ experiencia, onClose, onGuardar }: ModalExperienciaProps) {
  const formId = useId()
  const form = useForm({
    valoresIniciales: {
      cargo: experiencia?.cargo ?? '',
      organizacion: experiencia?.organizacion ?? '',
      inicio: mostrarFecha(experiencia?.inicio ?? ''),
      fin: mostrarFecha(experiencia?.fin ?? ''),
      actual: experiencia?.fin === null,
      descripcion: experiencia?.descripcion ?? '',
    },
    reglas: {
      cargo: (v) => validar.requerido(v, 'el cargo o rol'),
      organizacion: (v) => validar.requerido(v, 'la empresa u organización'),
      inicio: (v) => validar.fecha(v, { noFutura: true }),
      fin: (v, datos) => {
        if (datos.actual) return null
        const error = validar.fecha(v, { noFutura: true })
        if (error) return error
        // Si el inicio está mal, su propio campo ya muestra el error.
        return parseFecha(datos.inicio) ? validar.rangoFechas(datos.inicio, v) : null
      },
    },
  })

  return (
    <Modal
      open
      onClose={onClose}
      title={experiencia ? 'Editar experiencia' : 'Agregar experiencia'}
      description="Incluye empleos, pasantías, prácticas o proyectos de titulación."
      footer={
        <>
          <Button variant="tertiary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={formId}>
            {experiencia ? 'Aplicar cambios' : 'Agregar'}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        className={styles.formulario}
        onSubmit={form.handleSubmit((v) =>
          onGuardar({
            id: experiencia?.id ?? generarId('exp'),
            cargo: v.cargo.trim(),
            organizacion: v.organizacion.trim(),
            inicio: aIso(v.inicio),
            fin: v.actual ? null : aIso(v.fin),
            descripcion: v.descripcion.trim() || undefined,
          }),
        )}
      >
        <TextField label="Cargo o rol" required maxLength={80} {...form.campo('cargo')} />
        <TextField
          label="Empresa u organización"
          required
          maxLength={100}
          {...form.campo('organizacion')}
        />
        <div className={styles.campos}>
          <TextField
            label="Fecha de inicio"
            placeholder="dd/mm/aaaa"
            required
            {...form.campo('inicio')}
            onBlur={() => {
              form.validarCampo('inicio')
              // Cambiar el inicio puede corregir (o romper) el rango.
              if (form.valores.fin) form.validarCampo('fin')
            }}
          />
          <TextField
            label="Fecha de fin"
            placeholder="dd/mm/aaaa"
            required={!form.valores.actual}
            disabled={form.valores.actual}
            {...form.campo('fin')}
            value={form.valores.actual ? '' : form.valores.fin}
          />
        </div>
        <Checkbox
          label="Trabajo aquí actualmente"
          {...form.casilla('actual')}
          onChange={(event) => {
            form.setValor('actual', event.target.checked)
            form.setError('fin', undefined)
          }}
        />
        <TextArea
          label="Descripción"
          hint="Cuenta qué hiciste y qué lograste."
          showOptional
          rows={3}
          maxLength={400}
          {...form.campo('descripcion')}
        />
      </form>
    </Modal>
  )
}
