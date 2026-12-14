import styles from './SkipLink.module.css'

/** Primer elemento enfocable: permite saltar el menú con teclado (WCAG 2.4.1). */
export function SkipLink({ targetId }: { targetId: string }) {
  return (
    <a
      className={styles.skipLink}
      href={`#${targetId}`}
      onClick={(event) => {
        // Con HashRouter, un href "#id" cambiaría la ruta: movemos el foco manualmente.
        event.preventDefault()
        const target = document.getElementById(targetId)
        target?.focus()
        target?.scrollIntoView()
      }}
    >
      Saltar al contenido principal
    </a>
  )
}
