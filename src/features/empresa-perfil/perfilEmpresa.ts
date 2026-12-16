/**
 * Perfil de empresa (B6): qué datos edita la empresa por su cuenta y cuáles vuelven a verificación.
 *
 * - Datos públicos, contacto y logo: se guardan al instante; no cambian la verificación.
 * - Razón social, RUC y documentos habilitantes: son lo que el Centro de Negocios verificó, así
 *   que cambiarlos deja la empresa en «Pendiente» hasta una nueva revisión (máx. 48 h laborables).
 *   Mientras tanto no puede publicar vacantes nuevas; las ya publicadas siguen activas.
 */
import {
  empresasRepo,
  RepositoryError,
  type DocumentoEmpresa,
  type Empresa,
  type TipoDocumentoEmpresa,
} from '@/data'
import { validar, type ArchivoLike, type ResultadoValidacion } from '@/validation'

export interface DatosPerfil {
  nombreComercial: string
  sector: string
  ciudad: string
  sitioWeb: string
  contactoNombre: string
  contactoCorreo: string
  contactoCelular: string
}

export type CampoPerfil = keyof DatosPerfil
export type ErroresPerfil = Record<CampoPerfil, ResultadoValidacion>

export const CAMPOS_PERFIL: readonly CampoPerfil[] = [
  'nombreComercial',
  'sector',
  'ciudad',
  'sitioWeb',
  'contactoNombre',
  'contactoCorreo',
  'contactoCelular',
]

/** Documentos que respaldan la verificación (el logo no, se cambia libremente). */
export type DocumentoVerificado = Exclude<TipoDocumentoEmpresa, 'logo'>

export const NOMBRE_DOCUMENTO: Record<TipoDocumentoEmpresa, string> = {
  ruc: 'Certificado de RUC',
  nombramiento: 'Nombramiento del representante',
  logo: 'Logotipo',
}

export const AVISO_VERIFICACION_EN_CURSO =
  'Ya hay una verificación en curso. Espera la respuesta del Centro de Negocios para enviar otro cambio.'

export function datosDePerfil(empresa: Empresa): DatosPerfil {
  return {
    nombreComercial: empresa.nombreComercial,
    sector: empresa.sector,
    ciudad: empresa.ciudad,
    sitioWeb: empresa.sitioWeb,
    contactoNombre: empresa.contactoNombre,
    contactoCorreo: empresa.contactoCorreo,
    contactoCelular: empresa.contactoCelular,
  }
}

/** Valores tal como se guardan: sin espacios sobrantes y el correo en minúsculas. */
export function normalizarPerfil(datos: DatosPerfil): DatosPerfil {
  return {
    nombreComercial: datos.nombreComercial.trim(),
    sector: datos.sector.trim(),
    ciudad: datos.ciudad.trim(),
    sitioWeb: datos.sitioWeb.trim(),
    contactoNombre: datos.contactoNombre.trim(),
    contactoCorreo: datos.contactoCorreo.trim().toLowerCase(),
    contactoCelular: datos.contactoCelular.trim(),
  }
}

export function validarPerfil(datos: DatosPerfil): ErroresPerfil {
  return {
    nombreComercial: validar.requerido(datos.nombreComercial, 'El nombre comercial'),
    sector: validar.requerido(datos.sector, 'El sector'),
    ciudad: validar.requerido(datos.ciudad, 'La ciudad'),
    sitioWeb: validar.url(datos.sitioWeb),
    contactoNombre: validar.requerido(datos.contactoNombre, 'El nombre del contacto'),
    contactoCorreo: validar.correo(datos.contactoCorreo.trim().toLowerCase()),
    contactoCelular: validar.celular(datos.contactoCelular),
  }
}

export function sinErrores(errores: Record<string, ResultadoValidacion>): boolean {
  return Object.values(errores).every((error) => error === null)
}

export function hayCambios(original: DatosPerfil, editado: DatosPerfil): boolean {
  const a = normalizarPerfil(original)
  const b = normalizarPerfil(editado)
  return CAMPOS_PERFIL.some((campo) => a[campo] !== b[campo])
}

function comoDocumento(tipo: TipoDocumentoEmpresa, archivo: ArchivoLike): DocumentoEmpresa {
  return { tipo, archivoNombre: archivo.name, tamanoBytes: archivo.size }
}

/** Reemplaza el documento de ese tipo en su misma posición, o lo agrega si faltaba. */
function conDocumento(
  actuales: readonly DocumentoEmpresa[],
  nuevo: DocumentoEmpresa,
): DocumentoEmpresa[] {
  return actuales.some((doc) => doc.tipo === nuevo.tipo)
    ? actuales.map((doc) => (doc.tipo === nuevo.tipo ? nuevo : doc))
    : [...actuales, nuevo]
}

/**
 * Guarda los datos públicos y de contacto, y el logo si se eligió uno nuevo.
 * No toca el estado de verificación.
 */
export async function guardarPerfil(
  empresaId: string,
  datos: DatosPerfil,
  logo: ArchivoLike | null = null,
): Promise<Empresa> {
  const errores = validarPerfil(datos)
  const primerError = Object.values(errores).find((error) => error !== null)
  if (primerError) throw new RepositoryError(primerError)
  if (logo) {
    const errorLogo = validar.archivo(logo, 'imagen')
    if (errorLogo) throw new RepositoryError(errorLogo)
  }
  const limpio = normalizarPerfil(datos)
  return empresasRepo.update(empresaId, (actual) => ({
    ...limpio,
    ...(logo ? { documentos: conDocumento(actual.documentos, comoDocumento('logo', logo)) } : {}),
  }))
}

export interface CambioLegal {
  razonSocial: string
  ruc: string
  certificadoRuc: ArchivoLike | null
}

export type ErroresCambioLegal = Record<keyof CambioLegal, ResultadoValidacion>

export function validarCambioLegal(cambio: CambioLegal): ErroresCambioLegal {
  return {
    razonSocial: validar.requerido(cambio.razonSocial, 'La razón social'),
    ruc: validar.ruc(cambio.ruc),
    certificadoRuc: validar.archivo(cambio.certificadoRuc, 'pdf'),
  }
}

/** Cambios que obligan a verificar de nuevo: la empresa queda en «Pendiente». */
function reabrirVerificacion(): Partial<Empresa> {
  return {
    estado: 'Pendiente',
    fechaEnvio: new Date().toISOString(),
    fechaRevision: undefined,
    motivoRechazo: undefined,
    devueltaParaCambios: undefined,
  }
}

async function exigirSinVerificacionEnCurso(empresaId: string): Promise<Empresa> {
  const empresa = await empresasRepo.get(empresaId)
  if (!empresa) throw new RepositoryError('No encontramos tu empresa. Vuelve a iniciar sesión.')
  if (empresa.estado === 'Pendiente') throw new RepositoryError(AVISO_VERIFICACION_EN_CURSO)
  return empresa
}

/**
 * Solicita cambiar la razón social o el RUC con el certificado actualizado.
 * Comprueba con datos vigentes que el RUC no lo use otra empresa.
 */
export async function solicitarCambioLegal(
  empresaId: string,
  cambio: CambioLegal,
): Promise<Empresa> {
  const errores = validarCambioLegal(cambio)
  const primerError = Object.values(errores).find((error) => error !== null)
  if (primerError || !cambio.certificadoRuc) {
    throw new RepositoryError(primerError ?? 'Adjunta el certificado de RUC.')
  }
  const empresa = await exigirSinVerificacionEnCurso(empresaId)
  const ruc = cambio.ruc.trim()
  const razonSocial = cambio.razonSocial.trim()
  if (ruc === empresa.ruc && razonSocial === empresa.razonSocial) {
    throw new RepositoryError(
      'La razón social y el RUC son los mismos que ya están verificados. Cambia al menos uno.',
    )
  }
  const duplicada = await empresasRepo.find((otra) => otra.id !== empresaId && otra.ruc === ruc)
  if (duplicada) throw new RepositoryError('Ya existe otra empresa registrada con este RUC.')
  const certificado = comoDocumento('ruc', cambio.certificadoRuc)
  return empresasRepo.update(empresaId, (actual) => ({
    razonSocial,
    ruc,
    documentos: conDocumento(actual.documentos, certificado),
    ...reabrirVerificacion(),
  }))
}

/** Reemplaza un documento habilitante; la empresa vuelve a verificación. */
export async function reemplazarDocumento(
  empresaId: string,
  tipo: DocumentoVerificado,
  archivo: ArchivoLike | null,
): Promise<Empresa> {
  const error = validar.archivo(archivo, 'pdf')
  if (error || !archivo) throw new RepositoryError(error ?? 'Adjunta un archivo PDF.')
  await exigirSinVerificacionEnCurso(empresaId)
  const documento = comoDocumento(tipo, archivo)
  return empresasRepo.update(empresaId, (actual) => ({
    documentos: conDocumento(actual.documentos, documento),
    ...reabrirVerificacion(),
  }))
}
