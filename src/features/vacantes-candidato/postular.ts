import {
  candidatosRepo,
  consentimientosRepo,
  empresasRepo,
  postulacionesRepo,
  registrarConsentimiento,
  RepositoryError,
  vacantesRepo,
  type Candidato,
  type Postulacion,
} from '@/data'
import { validar } from '@/validation'
import { vacanteDisponible } from './catalogo'

export const LIMITE_MENSAJE = 500

export function prepararHojaDeVida(
  candidato: Candidato,
  correo: string,
): NonNullable<Postulacion['hojaDeVida']> {
  const {
    id,
    nombres,
    apellidos,
    celular,
    tipo,
    carrera,
    facultad,
    semestre,
    anioGraduacion,
    ciudad,
    resumen,
    competencias,
    experiencia,
    certificados,
    bachillerato,
    idiomas,
    portafolio,
  } = candidato
  return {
    correo,
    perfil: {
      id,
      nombres,
      apellidos,
      celular,
      tipo,
      carrera,
      facultad,
      semestre,
      anioGraduacion,
      ciudad,
      resumen,
      competencias,
      experiencia,
      bachillerato,
      idiomas,
      portafolio,
      certificados: certificados.map(({ nombre }) => ({ nombre })),
    },
  }
}

interface Solicitud {
  usuarioId: string
  candidatoId: string
  vacanteId: string
  aceptado: boolean
  mensaje: string
  hojaDeVida: NonNullable<Postulacion['hojaDeVida']>
}

export async function enviarPostulacion(solicitud: Solicitud): Promise<Postulacion> {
  const { usuarioId, candidatoId, vacanteId, aceptado, hojaDeVida } = solicitud
  const errorConsentimiento = validar.consentimiento(aceptado)
  if (errorConsentimiento) throw new RepositoryError(errorConsentimiento)
  const mensaje = solicitud.mensaje.trim()
  if (mensaje.length > LIMITE_MENSAJE) {
    throw new RepositoryError(`El mensaje admite hasta ${LIMITE_MENSAJE} caracteres.`)
  }

  const id = `pos-${candidatoId}-${vacanteId}`
  async function crear() {
    const [candidato, vacante, existente] = await Promise.all([
      candidatosRepo.get(candidatoId),
      vacantesRepo.get(vacanteId),
      postulacionesRepo.find((p) => p.candidatoId === candidatoId && p.vacanteId === vacanteId),
    ])
    if (candidato?.usuarioId !== usuarioId) {
      throw new RepositoryError('No encontramos tu perfil de candidato. Vuelve a iniciar sesión.')
    }
    if (existente) throw new RepositoryError('Ya existe una postulación tuya para esta vacante.')
    if (!vacante || !vacanteDisponible(vacante)) {
      throw new RepositoryError('La vacante ya no recibe postulaciones. Vuelve a los resultados.')
    }
    const empresa = await empresasRepo.get(vacante.empresaId)
    if (!empresa) throw new RepositoryError('La empresa de esta vacante ya no está disponible.')

    const consentimiento = await registrarConsentimiento(usuarioId, 'compartirDatos', vacanteId)
    try {
      const fecha = consentimiento.aceptadoEn
      return await postulacionesRepo.create({
        id,
        candidatoId,
        vacanteId,
        estado: 'Recibida',
        fechaPostulacion: fecha,
        historial: [{ estado: 'Recibida', fecha }],
        consentimientoId: consentimiento.id,
        hojaDeVida,
        ...(mensaje ? { mensaje } : {}),
      })
    } catch (error) {
      await consentimientosRepo.remove(consentimiento.id)
      throw error
    }
  }

  return navigator.locks ? navigator.locks.request(id, crear) : crear()
}
