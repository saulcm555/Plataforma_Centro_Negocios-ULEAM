import { Search } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { PATHS } from '@/app/paths'
import styles from './AppShell.module.css'

/**
 * Buscador de la barra superior (Figma). Solo se muestra al candidato, porque es el único rol con
 * una pantalla de búsqueda que lo atiende (C4); en los demás roles sería un control sin efecto.
 */
export function TopbarSearch() {
  const navigate = useNavigate()
  const inputId = useId()
  const [query, setQuery] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = query.trim()
    navigate(
      trimmed
        ? `${PATHS.candidato.vacantes}?${new URLSearchParams({ q: trimmed }).toString()}`
        : PATHS.candidato.vacantes,
    )
  }

  return (
    <form
      className={styles.search}
      role="search"
      aria-label="Buscar vacantes"
      onSubmit={handleSubmit}
    >
      <label htmlFor={inputId} className="visually-hidden">
        Buscar vacantes
      </label>
      <Search size={18} className={styles.searchIcon} aria-hidden="true" />
      <input
        id={inputId}
        type="search"
        className={styles.searchInput}
        placeholder="Buscar vacantes por cargo o palabra clave…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        maxLength={80}
        autoComplete="off"
      />
    </form>
  )
}
