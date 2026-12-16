import { BriefcaseBusiness, Check, FileText, ShieldCheck, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Logo } from '@/ui'
import styles from './AuthSplit.module.css'

export interface Beneficio {
  icon: LucideIcon
  text: string
}

interface AuthSplitProps {
  /** Antetítulo corto sobre el título del panel. */
  eyebrow?: string
  /** Título del panel institucional (rojo). No es el <h1>: ese va en el formulario. */
  panelTitle: string
  panelText: string
  /** Ventajas que acompañan al título; por defecto, las del candidato. */
  benefits?: readonly Beneficio[]
  children: ReactNode
}

const BENEFICIOS_CANDIDATO: readonly Beneficio[] = [
  { icon: BriefcaseBusiness, text: 'Vacantes y pasantías de empresas verificadas' },
  { icon: FileText, text: 'Hoja de vida estandarizada en PDF' },
  { icon: ShieldCheck, text: 'Tus datos protegidos conforme a la LOPDP' },
]

/**
 * Estructura de A2–A6 (Figma «02 · Prototipo Desktop»): pantalla completa con el panel institucional
 * rojo a la izquierda y el formulario a la derecha. El logo va centrado y junto al mensaje, sin un
 * hueco entre ambos. En móvil el panel se reduce a una franja con el logo. Se usa dentro de
 * `AuthLayout` (sin barra ni pie públicos).
 */
export function AuthSplit({
  eyebrow = 'Conectamos talento y oportunidades',
  panelTitle,
  panelText,
  benefits = BENEFICIOS_CANDIDATO,
  children,
}: AuthSplitProps) {
  return (
    <div className={styles.split}>
      <aside className={styles.panel} aria-label="Plataforma de Empleo ULEAM">
        <div className={styles.panelMain}>
          <div className={styles.brand}>
            <Logo variant="white" height={104} className={styles.panelLogo} />
            <p className={styles.brandCaption}>Centro de Negocios</p>
          </div>

          <div className={styles.panelBody}>
            <div className={styles.panelIntro}>
              <p className={styles.eyebrow}>{eyebrow}</p>
              <p className={styles.panelTitle}>
                {panelTitle}
                <span className={styles.titleDot} aria-hidden="true">
                  .
                </span>
              </p>
              <p className={styles.panelText}>{panelText}</p>
            </div>
            <ul className={styles.benefits}>
              {benefits.map(({ icon: Icon, text }) => (
                <li key={text}>
                  <span className={styles.benefitIcon} aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <span className={styles.benefitText}>{text}</span>
                  <Check size={16} className={styles.benefitCheck} aria-hidden="true" />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={styles.panelFooter}>
          <p className={styles.footerTitle}>Centro de Negocios</p>
          <p>Universidad Laica Eloy Alfaro de Manabí</p>
        </div>
      </aside>
      <div className={styles.content}>
        <div className={styles.contentInner}>{children}</div>
      </div>
    </div>
  )
}
