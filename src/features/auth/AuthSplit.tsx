import { BriefcaseBusiness, FileText, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Logo } from '@/ui'
import styles from './AuthSplit.module.css'

interface AuthSplitProps {
  /** Título del panel institucional (rojo). No es el <h1>: ese va en el formulario. */
  panelTitle: string
  panelText: string
  children: ReactNode
}

const BENEFICIOS = [
  { icon: BriefcaseBusiness, text: 'Vacantes y pasantías de empresas verificadas' },
  { icon: FileText, text: 'Hoja de vida estandarizada en PDF' },
  { icon: ShieldCheck, text: 'Tus datos protegidos conforme a la LOPDP' },
] as const

/**
 * Estructura de A4 y A5 (Figma «02 · Prototipo Desktop»): panel institucional a la izquierda y
 * formulario a la derecha. En móvil el panel se reduce a una franja con el logo.
 */
export function AuthSplit({ panelTitle, panelText, children }: AuthSplitProps) {
  return (
    <div className={`container ${styles.wrapper}`}>
      <div className={styles.split}>
        <aside className={styles.panel} aria-label="Plataforma de Empleo ULEAM">
          <Logo variant="white" height={80} className={styles.panelLogo} />
          <div className={styles.panelBody}>
            <p className={styles.panelTitle}>{panelTitle}</p>
            <p className={styles.panelText}>{panelText}</p>
            <ul className={styles.benefits}>
              {BENEFICIOS.map(({ icon: Icon, text }) => (
                <li key={text}>
                  <span className={styles.benefitIcon} aria-hidden="true">
                    <Icon size={16} />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <p className={styles.panelFooter}>
            Centro de Negocios · Universidad Laica Eloy Alfaro de Manabí
          </p>
        </aside>
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  )
}
