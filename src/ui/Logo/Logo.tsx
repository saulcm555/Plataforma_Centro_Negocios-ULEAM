import { cx } from '@/lib/cx'

const LOGO_SOURCES = {
  color: `${import.meta.env.BASE_URL}brand/logo-uleam.png`,
  /** Versión blanca con fondo transparente para fondos rojos u oscuros. */
  white: `${import.meta.env.BASE_URL}brand/logo-uleam-blanco.png`,
} as const

// Proporción real de cada archivo (ancho / alto), para reservar espacio y evitar saltos de diseño.
const ASPECT_RATIO = { color: 1832 / 612, white: 1520 / 452 } as const

interface LogoProps {
  variant?: keyof typeof LOGO_SOURCES
  /** Alto en píxeles; el ancho se calcula con la proporción del logo. */
  height?: number
  className?: string
}

export function Logo({ variant = 'color', height = 44, className }: LogoProps) {
  return (
    <img
      src={LOGO_SOURCES[variant]}
      alt="ULEAM – Universidad Laica Eloy Alfaro de Manabí"
      height={height}
      width={Math.round(height * ASPECT_RATIO[variant])}
      className={cx(className)}
      decoding="async"
    />
  )
}
