import { Check, X } from 'lucide-react'
import { fortalezaContrasena, requisitosContrasena } from '@/validation'
import styles from './Candidato.module.css'

const niveles = { vacia: 'sin evaluar', debil: 'débil', media: 'media', fuerte: 'fuerte' }

export function Fortaleza({ valor }: { valor: string }) {
  const requisitos = requisitosContrasena(valor)
  const { nivel, cumplidos } = fortalezaContrasena(valor)
  const espacios = /\s/.test(valor)
  const estado = espacios ? 'debil' : nivel

  return (
    <div className={styles.fortaleza} data-nivel={estado}>
      <div className={styles.barras} aria-hidden="true">
        {requisitos.map(({ id }, i) => (
          <span key={id} data-activo={i < cumplidos} />
        ))}
      </div>
      <strong role="status">Seguridad de la contraseña · {niveles[estado]}</strong>
      <ul>
        {requisitos.map(({ id, texto, cumple }) => {
          const Icono = cumple ? Check : X
          return (
            <li key={id} data-cumple={valor ? cumple : undefined}>
              <Icono aria-hidden="true" size={16} />
              <span className="visually-hidden">{cumple ? 'Cumple' : 'Falta'}</span>
              {texto}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
