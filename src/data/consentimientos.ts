/**
 * Textos de consentimiento VIGENTES con su versión (criterio 9 y LOPDP).
 * Si cambia un texto, sube la versión: los consentimientos guardados conservan la que se aceptó.
 */
import { consentimientosRepo } from './repositories'
import type { Consentimiento, TipoConsentimiento } from './types'

export interface TextoConsentimiento {
  version: string
  /** Fecha de publicación de esta versión (ISO `aaaa-mm-dd`). */
  vigenteDesde: string
  texto: string
}

export const CONSENTIMIENTOS_VIGENTES: Record<TipoConsentimiento, TextoConsentimiento> = {
  terminos: {
    version: '1.0',
    vigenteDesde: '2026-08-01',
    texto:
      'Acepto los Términos y condiciones de uso de la Plataforma Integral de Empleo y Centro de Negocios ULEAM.',
  },
  privacidad: {
    version: '1.0',
    vigenteDesde: '2026-08-01',
    texto:
      'Autorizo el tratamiento de mis datos personales según la Política de privacidad (LOPDP).',
  },
  alertasVacantes: {
    version: '1.0',
    vigenteDesde: '2026-12-01',
    texto: 'Deseo recibir alertas de vacantes por correo electrónico.',
  },
  compartirDatos: {
    version: '1.0',
    vigenteDesde: '2026-08-01',
    texto: 'Autorizo compartir mi hoja de vida y datos de contacto con la empresa de esta vacante.',
  },
  registroEmpresa: {
    version: '1.0',
    vigenteDesde: '2026-08-01',
    texto:
      'Declaro que la información y los documentos de la empresa son verídicos y autorizo su verificación por la ULEAM.',
  },
}

/**
 * Guarda que la persona aceptó un consentimiento, con el texto y la versión vigentes.
 * Llámala SOLO después de que marcó la casilla de forma activa (validación `consentimiento`).
 */
export function registrarConsentimiento(
  usuarioId: string,
  tipo: TipoConsentimiento,
  referenciaId?: string,
): Promise<Consentimiento> {
  const vigente = CONSENTIMIENTOS_VIGENTES[tipo]
  return consentimientosRepo.create({
    usuarioId,
    tipo,
    version: vigente.version,
    texto: vigente.texto,
    aceptadoEn: new Date().toISOString(),
    ...(referenciaId ? { referenciaId } : {}),
  })
}
