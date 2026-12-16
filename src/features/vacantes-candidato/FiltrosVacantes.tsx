import { SlidersHorizontal } from 'lucide-react'
import { useId, useState, type FocusEvent, type FormEvent, type ReactNode } from 'react'
import { Button, Checkbox, RadioGroup, Select, TextField, ToggleChip } from '@/ui'
import { validar } from '@/validation'
import { FILTROS_VACIOS, OPCIONES_MULTIPLES, OPCIONES_FECHA, type Filtros } from './catalogo'
import styles from './vacantesCandidato.module.css'

interface Props {
  iniciales: Filtros
  areas: string[]
  aplicar: (filtros: Partial<Filtros>) => void
  limpiar: () => void
  movil?: boolean
  ubicaciones?: ReadonlyMap<string, string>
  contar?: (filtros: Filtros) => number
}

export function FiltrosVacantes({
  iniciales,
  areas,
  aplicar,
  limpiar,
  movil,
  contar,
  ubicaciones,
}: Props) {
  const [borrador, setBorrador] = useState(iniciales)
  const [salario, setSalario] = useState({
    inicialMinimo: iniciales.minimo,
    inicialMaximo: iniciales.maximo,
    minimo: iniciales.minimo,
    maximo: iniciales.maximo,
  })
  const [validacionActiva, setValidar] = useState(false)
  if (salario.inicialMinimo !== iniciales.minimo || salario.inicialMaximo !== iniciales.maximo) {
    setSalario({
      inicialMinimo: iniciales.minimo,
      inicialMaximo: iniciales.maximo,
      minimo: iniciales.minimo,
      maximo: iniciales.maximo,
    })
    setValidar(false)
  }
  const id = useId()
  const montos = { minimo: salario.minimo, maximo: salario.maximo }
  const filtros = { ...(movil ? borrador : iniciales), ...montos }
  const errorRango = validar.rangoMontos(montos.minimo, montos.maximo)
  const error = validacionActiva ? errorRango : null
  const errorMinimo = error?.startsWith('Salario mínimo:') ? error : undefined

  function cambiar<K extends keyof Filtros>(nombre: K, valor: Filtros[K]) {
    if (movil) setBorrador((actual) => ({ ...actual, [nombre]: valor }))
    else aplicar({ [nombre]: valor })
  }

  function aplicarMontos() {
    setValidar(true)
    if (!errorRango && (montos.minimo !== iniciales.minimo || montos.maximo !== iniciales.maximo)) {
      aplicar(montos)
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setValidar(true)
    if (errorRango) {
      const campo = errorRango.startsWith('Salario mínimo:') ? 'minimo' : 'maximo'
      evento.currentTarget.querySelector<HTMLInputElement>(`[name="${campo}"]`)?.focus()
    } else if (movil) aplicar(filtros)
    else aplicarMontos()
  }

  function borrar() {
    setSalario({ ...salario, minimo: '', maximo: '' })
    if (movil) setBorrador({ ...FILTROS_VACIOS, ubicacion: iniciales.ubicacion })
    setValidar(false)
    limpiar()
  }

  function salirDelSalario(evento: FocusEvent<HTMLInputElement>) {
    if (!movil && !evento.currentTarget.closest('fieldset')?.contains(evento.relatedTarget))
      aplicarMontos()
  }

  function opciones(nombre: 'tipo' | 'modalidad', titulo: string): ReactNode {
    const elegidas = filtros[nombre].split(',')
    return (
      <fieldset className={styles.opcionesFiltro}>
        <legend>{titulo}</legend>
        <div className={styles.listaOpciones}>
          {Object.entries(OPCIONES_MULTIPLES[nombre]).map(([valor, etiqueta]) => {
            const marcada = elegidas.includes(valor)
            const alternar = () =>
              cambiar(
                nombre,
                marcada
                  ? elegidas.filter((item) => item !== valor).join(',')
                  : [...elegidas.filter(Boolean), valor].join(','),
              )
            return movil ? (
              <ToggleChip key={valor} selected={marcada} onToggle={alternar}>
                {etiqueta}
              </ToggleChip>
            ) : (
              <Checkbox key={valor} label={etiqueta} checked={marcada} onChange={alternar} />
            )
          })}
        </div>
      </fieldset>
    )
  }

  const fecha = (
    <div className={styles.grupoFiltro}>
      <RadioGroup
        legend="Fecha de publicación"
        name={`${id}-fecha`}
        options={OPCIONES_FECHA}
        value={filtros.fecha}
        onChange={(valor) => cambiar('fecha', valor)}
      />
    </div>
  )

  return (
    <form className={styles.filtros} aria-label="Filtros de vacantes" onSubmit={enviar} noValidate>
      {!movil && (
        <div className={styles.cabeceraFiltros}>
          <h2>
            <SlidersHorizontal size={16} aria-hidden="true" /> Filtros
          </h2>
          <Button variant="tertiary" size="sm" onClick={borrar}>
            Limpiar
          </Button>
        </div>
      )}
      <div className={styles.grupoFiltro}>
        {movil ? opciones('modalidad', 'Modalidad') : opciones('tipo', 'Tipo de oportunidad')}
      </div>
      <div className={styles.grupoFiltro}>
        {movil ? opciones('tipo', 'Tipo') : opciones('modalidad', 'Modalidad')}
      </div>
      {!movil && fecha}
      <Select
        label="Área profesional"
        placeholder="Todas las áreas"
        options={areas.map((area) => ({ label: area, value: area }))}
        value={filtros.area}
        onChange={(e) => cambiar('area', e.target.value)}
      />
      {movil && (
        <>
          <Select
            label="Ubicación"
            placeholder="Todas las ubicaciones"
            options={[...(ubicaciones ?? [])].map(([value, label]) => ({ value, label }))}
            value={filtros.ubicacion}
            onChange={(e) => cambiar('ubicacion', e.target.value)}
          />
          {fecha}
        </>
      )}
      <fieldset className={styles.rango} aria-label="Salario mensual en dólares">
        <TextField
          name="minimo"
          label="Salario mín."
          inputMode="decimal"
          maxLength={12}
          value={montos.minimo}
          onChange={(e) => setSalario({ ...salario, minimo: e.target.value })}
          onBlur={salirDelSalario}
          {...(errorMinimo ? { error: errorMinimo } : {})}
        />
        <TextField
          name="maximo"
          label="Salario máx."
          inputMode="decimal"
          maxLength={12}
          value={montos.maximo}
          onChange={(e) => setSalario({ ...salario, maximo: e.target.value })}
          onBlur={salirDelSalario}
          {...(error && !errorMinimo ? { error } : {})}
        />
      </fieldset>
      <label className={styles.interruptor}>
        <span>Solo empresas verificadas</span>
        <input
          type="checkbox"
          role="switch"
          aria-checked={Boolean(filtros.verificadas)}
          checked={Boolean(filtros.verificadas)}
          onChange={(e) => cambiar('verificadas', e.target.checked ? '1' : '')}
        />
      </label>
      {movil && (
        <div className={styles.accionesFiltros}>
          <Button variant="secondary" size="sm" onClick={borrar}>
            Limpiar
          </Button>
          <Button type="submit" size="sm">
            Ver {contar?.(filtros) ?? 0}
          </Button>
        </div>
      )}
      {!movil && (
        <button type="submit" hidden>
          Aplicar salario
        </button>
      )}
    </form>
  )
}
