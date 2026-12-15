import { Plus } from 'lucide-react'
import { useState } from 'react'
import { NIVELES_IDIOMA, type Idioma, type NivelIdioma } from '@/data'
import { Button, Card, Select, TagChip } from '@/ui'
import styles from './perfil.module.css'

const OPCIONES = ['Español', 'Inglés', 'Francés', 'Italiano', 'Portugués', 'Alemán', 'Kichwa']

interface IdiomasProps {
  lista: readonly Idioma[]
  onChange: (lista: Idioma[]) => void
}

/** Idiomas con su nivel; salen en la hoja de vida junto con los certificados. */
export function Idiomas({ lista, onChange }: IdiomasProps) {
  const [nombre, setNombre] = useState('')
  const [nivel, setNivel] = useState<NivelIdioma>('B1')
  const [error, setError] = useState<string>()

  return (
    <Card
      as="section"
      title="Idiomas"
      subtitle="Opcional. A1 es el nivel inicial y C2 el más alto."
    >
      <form
        noValidate
        className={styles.agregar}
        onSubmit={(event) => {
          event.preventDefault()
          if (!nombre) {
            setError('Selecciona un idioma para agregarlo.')
            return
          }
          // Si ya estaba, se actualiza su nivel.
          onChange([...lista.filter((i) => i.nombre !== nombre), { nombre, nivel }])
          setNombre('')
        }}
      >
        <div className={styles.agregarCampo}>
          <Select
            label="Idioma"
            placeholder="Selecciona un idioma"
            options={OPCIONES.map((x) => ({ value: x, label: x }))}
            value={nombre}
            error={error}
            onChange={(event) => {
              setNombre(event.target.value)
              setError(undefined)
            }}
          />
        </div>
        <div className={styles.agregarCampo}>
          <Select
            label="Nivel del idioma"
            options={NIVELES_IDIOMA.map((x) => ({ value: x, label: x }))}
            value={nivel}
            onChange={(event) => setNivel(event.target.value as NivelIdioma)}
          />
        </div>
        <Button type="submit" variant="secondary" icon={<Plus size={18} />}>
          Agregar idioma
        </Button>
      </form>
      {lista.length > 0 && (
        <ul className={styles.chips} aria-label="Tus idiomas">
          {lista.map((i) => (
            <li key={i.nombre}>
              <TagChip onRemove={() => onChange(lista.filter((x) => x.nombre !== i.nombre))}>
                {`${i.nombre} · ${i.nivel}`}
              </TagChip>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
