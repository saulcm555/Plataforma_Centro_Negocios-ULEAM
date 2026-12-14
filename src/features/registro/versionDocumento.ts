import { CONSENTIMIENTOS_VIGENTES } from '@/data'
import { formatDate } from '@/lib/format'

export const titulos = {
  terminos: 'Términos y condiciones de uso',
  privacidad: 'Política de privacidad',
}

export type Documento = keyof typeof titulos

export function versionDocumento(tipo: Documento) {
  const { version, vigenteDesde } = CONSENTIMIENTOS_VIGENTES[tipo]
  return `Versión ${version} del ${formatDate(new Date(vigenteDesde + 'T00:00:00'))}`
}
