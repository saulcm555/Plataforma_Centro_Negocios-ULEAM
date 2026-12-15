import { cancelarVerificacion, existeCorreo, registrarUsuario } from '@/auth'
import {
  candidatosRepo,
  consentimientosRepo,
  registrarConsentimiento,
  RepositoryError,
  SEMILLAS,
  usuariosRepo,
  type TipoCandidato,
} from '@/data'
import { aFechaIso, parseFecha, validar, type ReglasFormulario } from '@/validation'

const facultades = new Map(SEMILLAS.candidatos.map((c) => [c.carrera, c.facultad]))
export const carreras = [
  ...Array.from(facultades.keys(), (carrera) => ({ value: carrera, label: carrera })),
  { value: 'otra', label: 'Otra carrera' },
]

export function datosIniciales(tipo: TipoCandidato) {
  return {
    nombres: '',
    apellidos: '',
    cedula: '',
    fechaNacimiento: '',
    celular: '',
    tipo,
    carrera: '',
    otraCarrera: '',
    correo: '',
    contrasena: '',
    confirmacion: '',
    terminos: false,
    privacidad: false,
    alertasVacantes: false,
  }
}

export type DatosRegistro = ReturnType<typeof datosIniciales>

export const reglasPorPaso = [
  {
    nombres: (valor) => validar.requerido(valor, 'tus nombres'),
    apellidos: (valor) => validar.requerido(valor, 'tus apellidos'),
    cedula: validar.cedula,
    fechaNacimiento: (valor) => validar.fecha(valor, { noFutura: true }),
    celular: validar.celular,
    carrera: (valor) => validar.requerido(valor, 'tu carrera'),
    otraCarrera: (valor, datos) =>
      datos.carrera === 'otra' ? validar.requerido(valor, 'el nombre de tu carrera') : null,
  },
  {
    correo: validar.correo,
    contrasena: validar.contrasena,
    confirmacion: (valor, datos) => validar.confirmarContrasena(valor, datos.contrasena),
  },
  {
    terminos: (valor) =>
      validar.consentimiento(valor, 'Lee y acepta los términos para crear tu cuenta.'),
    privacidad: (valor) =>
      validar.consentimiento(
        valor,
        'Autoriza el tratamiento de los datos de prueba para continuar.',
      ),
  },
] as const satisfies readonly ReglasFormulario<DatosRegistro>[]

export async function existeCedula(cedula: string) {
  return (await candidatosRepo.find((c) => c.cedula === cedula.trim())) !== null
}

export const erroresDuplicado = {
  cedula: 'Ya existe un perfil con esta cédula. Inicia sesión o revisa los 10 dígitos.',
  correo: 'Ya existe una cuenta con este correo. Inicia sesión o usa otro correo.',
}

async function guardar(datos: DatosRegistro): Promise<keyof typeof erroresDuplicado | null> {
  const fecha = parseFecha(datos.fechaNacimiento)
  if (!fecha || !datos.terminos || !datos.privacidad) {
    throw new RepositoryError('Revisa la fecha de nacimiento y los consentimientos obligatorios.')
  }

  // Los datos pudieron cambiar en otra pestaña desde que se completó el primer paso.
  if (await existeCedula(datos.cedula)) return 'cedula'
  const nombres = datos.nombres.trim()
  const apellidos = datos.apellidos.trim()
  const carrera = datos.carrera === 'otra' ? datos.otraCarrera.trim() : datos.carrera
  const usuario = await registrarUsuario({
    nombre: `${nombres} ${apellidos}`,
    correo: datos.correo,
    contrasena: datos.contrasena,
    rol: 'candidato',
  }).catch(async (error: unknown) => {
    if (error instanceof RepositoryError && (await existeCorreo(datos.correo))) return null
    throw error
  })
  if (!usuario) return 'correo'

  const deshacer = [() => usuariosRepo.remove(usuario.id)]
  try {
    const candidato = await candidatosRepo.create({
      usuarioId: usuario.id,
      nombres,
      apellidos,
      cedula: datos.cedula.trim(),
      fechaNacimiento: aFechaIso(fecha),
      celular: datos.celular.trim(),
      tipo: datos.tipo,
      carrera,
      facultad: facultades.get(carrera) ?? '',
      ciudad: '',
      resumen: '',
      competencias: [],
      experiencia: [],
      certificados: [],
    })
    deshacer.push(() => candidatosRepo.remove(candidato.id))
    for (const tipo of ['terminos', 'privacidad', 'alertasVacantes'] as const) {
      if (!datos[tipo]) continue
      const registro = await registrarConsentimiento(usuario.id, tipo)
      deshacer.push(() => consentimientosRepo.remove(registro.id))
    }
  } catch (error) {
    cancelarVerificacion()
    // Cada repositorio escribe por separado. Deshacer solo los registros de este intento.
    await Promise.all(deshacer.map((eliminar) => eliminar()))
    throw error
  }
  return null
}

/** Devuelve el campo duplicado o null si la cuenta quedó lista para A4. */
export async function registrarCandidato(datos: DatosRegistro) {
  if (navigator.locks) {
    return navigator.locks.request('uleam.registro.candidato', () => guardar(datos))
  }
  return guardar(datos)
}
