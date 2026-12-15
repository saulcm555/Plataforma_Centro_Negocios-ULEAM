import { afterEach, expect, it, vi } from 'vitest'
import { autenticar, obtenerVerificacionPendiente } from '@/auth'
import {
  candidatosRepo,
  CONSENTIMIENTOS_VIGENTES,
  consentimientosRepo,
  SEMILLAS,
  usuariosRepo,
} from '@/data'
import { digitoVerificadorCedula } from '@/validation'
import { datosIniciales, registrarCandidato } from './registroCandidato'

const datos = {
  ...datosIniciales('graduado'),
  nombres: 'Andrea',
  apellidos: 'Prueba',
  cedula: '130000012' + digitoVerificadorCedula('130000012'),
  fechaNacimiento: '14/03/2001',
  celular: '0991234567',
  carrera: 'Comercio Exterior',
  correo: 'andrea@demo.ec',
  contrasena: 'Ejemplo#2026',
  confirmacion: 'Ejemplo#2026',
  terminos: true,
  privacidad: true,
}

afterEach(() => {
  vi.restoreAllMocks()
  sessionStorage.clear()
})

it.each([false, true])(
  'crea el perfil, guarda las aceptaciones y prepara A4 (alertas %s)',
  async (alertasVacantes) => {
    expect(await registrarCandidato({ ...datos, alertasVacantes })).toBeNull()
    const usuario = await usuariosRepo.find((u) => u.correo === datos.correo)
    expect(usuario).toMatchObject({
      nombre: 'Andrea Prueba',
      rol: 'candidato',
      correoVerificado: false,
    })
    expect(localStorage.getItem('uleam.data.v1.usuarios')).not.toContain(datos.contrasena)
    expect(await candidatosRepo.find((c) => c.usuarioId === usuario?.id)).toMatchObject({
      tipo: 'graduado',
      fechaNacimiento: '2001-03-14',
      cedula: datos.cedula,
      carrera: datos.carrera,
    })
    const registros = await consentimientosRepo.list((c) => c.usuarioId === usuario?.id)
    expect(registros.map((c) => c.tipo)).toEqual(
      alertasVacantes ? ['terminos', 'privacidad', 'alertasVacantes'] : ['terminos', 'privacidad'],
    )
    for (const c of registros) {
      const { texto, version } = CONSENTIMIENTOS_VIGENTES[c.tipo]
      expect(c).toMatchObject({ texto, version, aceptadoEn: expect.any(String) })
    }
    expect(obtenerVerificacionPendiente()?.correo).toBe(datos.correo)
    expect(await autenticar(datos.correo, datos.contrasena)).toMatchObject({
      motivo: 'correoNoVerificado',
    })
  },
)

it('rechaza duplicados de cédula y de correo de cualquier rol', async () => {
  expect(await registrarCandidato({ ...datos, cedula: ' 1305123455 ' })).toBe('cedula')
  expect(await registrarCandidato({ ...datos, correo: 'empresa@demo.ec' })).toBe('correo')
  expect(await usuariosRepo.list()).toEqual(SEMILLAS.usuarios)
  expect(obtenerVerificacionPendiente()).toBeNull()
})

it('no registra una cuenta sin ambas aceptaciones', async () => {
  await expect(registrarCandidato({ ...datos, privacidad: false })).rejects.toThrow(
    /consentimientos/,
  )
  expect(await usuariosRepo.list()).toEqual(SEMILLAS.usuarios)
})

it('revierte un registro parcial y permite reintentar si falla el segundo consentimiento', async () => {
  const crear = consentimientosRepo.create
  vi.spyOn(consentimientosRepo, 'create')
    .mockImplementationOnce(crear)
    .mockRejectedValueOnce(new Error('Sin espacio'))
  await expect(registrarCandidato(datos)).rejects.toThrow('Sin espacio')
  expect(obtenerVerificacionPendiente()).toBeNull()
  expect(await usuariosRepo.list()).toEqual(SEMILLAS.usuarios)
  expect(await candidatosRepo.list()).toEqual(SEMILLAS.candidatos)
  expect(await consentimientosRepo.list()).toEqual(SEMILLAS.consentimientos)
  expect(await registrarCandidato(datos)).toBeNull()
})
