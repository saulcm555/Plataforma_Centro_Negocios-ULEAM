import { Plus, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import type { Competencia } from '@/data'
import { NIVEL_LABELS } from '@/features/vacantes-empresa/vacantesEmpresa'
import { Button, Card, EmptyState, TextField, ToggleChip } from '@/ui'
import { agregarCompetencia, esTransversal, NIVELES, TRANSVERSALES } from './perfil'
import styles from './perfil.module.css'

interface CompetenciasProps {
  lista: readonly Competencia[]
  sugerencias: readonly string[]
  onChange: (lista: Competencia[]) => void
}

/** Pestaña "Competencias" de C2: técnicas con nivel y evidencia, y habilidades transversales. */
export function Competencias({ lista, sugerencias, onChange }: CompetenciasProps) {
  const baseId = useId()
  const [nueva, setNueva] = useState('')
  const [error, setError] = useState<string>()
  const tecnicas = lista.filter((c) => !esTransversal(c.nombre))

  function agregar() {
    const resultado = agregarCompetencia(lista, nueva, sugerencias)
    if ('error' in resultado) {
      setError(resultado.error)
      return
    }
    onChange(resultado.lista)
    setNueva('')
    setError(undefined)
  }

  function cambiar(nombre: string, cambios: Partial<Competencia>) {
    onChange(lista.map((c) => (c.nombre === nombre ? { ...c, ...cambios } : c)))
  }

  const quitar = (nombre: string) => onChange(lista.filter((c) => c.nombre !== nombre))

  return (
    <div className={styles.columna}>
      <Card
        as="section"
        title="Competencias técnicas"
        subtitle="Indica tu nivel y una evidencia. Las empresas verán tus competencias, no tus datos sensibles."
      >
        <form
          noValidate
          className={styles.agregar}
          onSubmit={(event) => {
            event.preventDefault()
            agregar()
          }}
        >
          <div className={styles.agregarCampo}>
            <TextField
              label="Agregar competencia"
              hint="Escribe y elige una sugerencia, o agrega la tuya."
              list={`${baseId}-sugerencias`}
              autoComplete="off"
              maxLength={60}
              value={nueva}
              error={error}
              onChange={(event) => {
                setNueva(event.target.value)
                setError(undefined)
              }}
            />
            <datalist id={`${baseId}-sugerencias`}>
              {sugerencias
                .filter((s) => !lista.some((c) => c.nombre === s))
                .map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
            </datalist>
          </div>
          <Button type="submit" variant="secondary" icon={<Plus size={18} />}>
            Agregar
          </Button>
        </form>
        {tecnicas.length === 0 ? (
          <EmptyState
            titleAs="h3"
            title="Aún no tienes competencias técnicas"
            description="Agrega las que dominas: sirven para sugerirte vacantes afines."
          />
        ) : (
          <div className={styles.competenciasTabla}>
            <div className={styles.competenciasCabecera} aria-hidden="true">
              <span>Competencia</span>
              <span>Nivel</span>
              <span>Evidencia</span>
            </div>
            <ul className={styles.lista}>
              {tecnicas.map((c) => (
                <li key={c.nombre} className={styles.competencia}>
                  <h3 className={styles.filaTitulo}>{c.nombre}</h3>
                  <fieldset className={styles.niveles}>
                    <legend className="visually-hidden">Nivel de {c.nombre}</legend>
                    {NIVELES.map((nivel) => (
                      <label key={nivel} className={styles.nivel}>
                        <input
                          type="radio"
                          name={`${baseId}-${c.nombre}`}
                          className="visually-hidden"
                          checked={c.nivel === nivel}
                          onChange={() => cambiar(c.nombre, { nivel })}
                        />
                        {NIVEL_LABELS[nivel]}
                      </label>
                    ))}
                  </fieldset>
                  <div className={styles.evidencia}>
                    <TextField
                      label={`Evidencia de ${c.nombre}`}
                      showOptional
                      placeholder="Proyecto, práctica o asignatura"
                      maxLength={120}
                      value={c.evidencia ?? ''}
                      onChange={(event) =>
                        cambiar(c.nombre, { evidencia: event.target.value || undefined })
                      }
                    />
                  </div>
                  <button
                    type="button"
                    className={styles.accion}
                    aria-label={`Quitar ${c.nombre}`}
                    onClick={() => quitar(c.nombre)}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
      <Card
        as="section"
        title="Habilidades transversales"
        subtitle="Marca las que mejor te describen."
      >
        <div className={styles.chips}>
          {TRANSVERSALES.map((nombre) => {
            const actual = lista.find((c) => c.nombre.toLowerCase() === nombre.toLowerCase())
            return (
              <ToggleChip
                key={nombre}
                selected={Boolean(actual)}
                onToggle={() =>
                  actual
                    ? quitar(actual.nombre)
                    : onChange([...lista, { nombre, nivel: 'intermedio' }])
                }
              >
                {!actual && <Plus size={16} aria-hidden="true" />}
                {nombre}
              </ToggleChip>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
