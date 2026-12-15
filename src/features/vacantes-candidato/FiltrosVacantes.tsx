import { useId, useState, type FormEvent } from 'react'
import { Button, Checkbox, Select, TextField } from '@/ui'
import { validar } from '@/validation'
import { FILTROS_VACIOS, type Filtros } from './catalogo'
import styles from './vacantesCandidato.module.css'

const opciones = (valores: string[]) => valores.map((valor) => ({ label: valor, value: valor }))

interface Props {
  iniciales: Filtros
  areas: string[]
  ubicaciones: string[]
  aplicar: (filtros: Filtros) => void
  limpiar: () => void
}

export function FiltrosVacantes({ iniciales, areas, ubicaciones, aplicar, limpiar }: Props) {
  const [filtros, setFiltros] = useState(iniciales)
  const [validacionActiva, setValidar] = useState(false)
  const id = useId()
  const error = validacionActiva ? validar.rangoMontos(filtros.minimo, filtros.maximo) : null
  const errorMinimo = error?.startsWith('Salario mínimo:') ? error : undefined

  function campo(nombre: keyof Filtros, valor: string) {
    setFiltros((actuales) => ({ ...actuales, [nombre]: valor }))
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setValidar(true)
    const errorRango = validar.rangoMontos(filtros.minimo, filtros.maximo)
    if (!errorRango) {
      aplicar(filtros)
    } else {
      const invalido = errorRango.startsWith('Salario mínimo:') ? 'minimo' : 'maximo'
      evento.currentTarget.querySelector<HTMLInputElement>(`[name="${invalido}"]`)?.focus()
    }
  }

  return (
    <form className={styles.filtros} aria-label="Filtros de vacantes" onSubmit={enviar} noValidate>
      <Select
        label="Tipo de oportunidad"
        placeholder="Todos los tipos"
        options={opciones(['Empleo', 'Pasantía'])}
        value={filtros.tipo}
        onChange={(e) => campo('tipo', e.target.value)}
      />
      <Select
        label="Modalidad"
        placeholder="Todas las modalidades"
        options={opciones(['Presencial', 'Híbrida', 'Remota'])}
        value={filtros.modalidad}
        onChange={(e) => campo('modalidad', e.target.value)}
      />
      <Select
        label="Fecha de publicación"
        placeholder="Cualquier fecha"
        options={[
          { label: 'Hoy', value: 'hoy' },
          { label: 'Últimos 7 días', value: 'semana' },
        ]}
        value={filtros.fecha}
        onChange={(e) => campo('fecha', e.target.value)}
      />
      <Select
        label="Área profesional"
        placeholder="Todas las áreas"
        options={opciones(areas)}
        value={filtros.area}
        onChange={(e) => campo('area', e.target.value)}
      />
      <Select
        label="Ubicación"
        placeholder="Todas las ubicaciones"
        options={ubicaciones.map((lugar) => ({ label: lugar, value: lugar.toLowerCase() }))}
        value={filtros.ubicacion}
        onChange={(e) => campo('ubicacion', e.target.value)}
      />
      <fieldset className={styles.rango}>
        <legend>Salario mensual (USD)</legend>
        <TextField
          id={`${id}-min`}
          name="minimo"
          label="Mínimo"
          inputMode="decimal"
          maxLength={12}
          value={filtros.minimo}
          onChange={(e) => campo('minimo', e.target.value)}
          {...(errorMinimo ? { error: errorMinimo } : {})}
        />
        <TextField
          id={`${id}-max`}
          name="maximo"
          label="Máximo"
          inputMode="decimal"
          maxLength={12}
          value={filtros.maximo}
          onChange={(e) => campo('maximo', e.target.value)}
          {...(error && !errorMinimo ? { error } : {})}
        />
      </fieldset>
      <Checkbox
        label="Solo empresas verificadas"
        checked={Boolean(filtros.verificadas)}
        onChange={(e) => campo('verificadas', e.target.checked ? '1' : '')}
      />
      <div className={styles.acciones}>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setFiltros(FILTROS_VACIOS)
            setValidar(false)
            limpiar()
          }}
        >
          Limpiar
        </Button>
        <Button type="submit" size="sm">
          Aplicar filtros
        </Button>
      </div>
    </form>
  )
}
