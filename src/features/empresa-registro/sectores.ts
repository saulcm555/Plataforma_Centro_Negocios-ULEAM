import type { SelectOption } from '@/ui'

/** Sectores económicos que se ofrecen al registrar la empresa y al editar su perfil. */
export const SECTORES: readonly SelectOption[] = [
  { value: 'Tecnología y Software', label: 'Tecnología y Software' },
  { value: 'Comercio y Retail', label: 'Comercio y Retail' },
  { value: 'Agroindustria y Pesca', label: 'Agroindustria y Pesca' },
  { value: 'Turismo y Hotelería', label: 'Turismo y Hotelería' },
  { value: 'Construcción e Ingeniería', label: 'Construcción e Ingeniería' },
  { value: 'Salud y Bienestar', label: 'Salud y Bienestar' },
  { value: 'Servicios Profesionales', label: 'Servicios Profesionales' },
  { value: 'Educación', label: 'Educación' },
]

/**
 * Opciones del selector conservando el sector guardado aunque no esté en la lista
 * (empresas registradas antes o con otra escritura), para no cambiarlo sin que la empresa lo pida.
 */
export function opcionesSector(actual: string): readonly SelectOption[] {
  const limpio = actual.trim()
  if (!limpio || SECTORES.some((sector) => sector.value === limpio)) return SECTORES
  return [{ value: limpio, label: limpio }, ...SECTORES]
}
