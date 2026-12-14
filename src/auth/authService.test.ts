import { beforeEach, describe, expect, it } from 'vitest'
import { usuariosRepo } from '@/data'
import {
  autenticar,
  BLOQUEO_MINUTOS,
  CODIGO_DEMO,
  enmascararCorreo,
  MAX_INTENTOS,
  obtenerVerificacionPendiente,
  reenviarCodigo,
  registrarUsuario,
  segundosParaReenviar,
  verificarCodigo,
} from './authService'
import { hashContrasena, verificarContrasena } from './password'

const PASS = 'Demo#2026uleam'

beforeEach(() => sessionStorage.clear())

describe('hash simulado de contraseñas', () => {
  it('no guarda la contraseña y depende de la sal', () => {
    const hash = hashContrasena(PASS, 'usr-1')
    expect(hash).not.toContain(PASS)
    expect(hash).toBe(hashContrasena(PASS, 'usr-1'))
    expect(hash).not.toBe(hashContrasena(PASS, 'usr-2'))
    expect(verificarContrasena(PASS, 'usr-1', hash)).toBe(true)
    expect(verificarContrasena('demo#2026uleam', 'usr-1', hash)).toBe(false)
  })
})

describe('autenticar', () => {
  it('inicia sesión con credenciales correctas (ignora mayúsculas y espacios en el correo)', async () => {
    const resultado = await autenticar('  Candidato@Demo.ec ', PASS)
    expect(resultado).toEqual({
      ok: true,
      usuario: {
        id: 'usr-cand-01',
        nombre: 'María Fernanda Zambrano',
        correo: 'candidato@demo.ec',
        rol: 'candidato',
      },
    })
  })

  it('cuenta los intentos fallidos sin revelar si el correo existe', async () => {
    expect(await autenticar('candidato@demo.ec', 'otra')).toEqual({
      ok: false,
      motivo: 'credenciales',
      intentosRestantes: MAX_INTENTOS - 1,
    })
    expect(await autenticar('noexiste@demo.ec', PASS)).toMatchObject({
      motivo: 'credenciales',
    })
  })

  it(`bloquea ${BLOQUEO_MINUTOS} minutos tras ${MAX_INTENTOS} intentos y luego permite intentar`, async () => {
    const ahora = new Date('2026-12-14T15:00:00.000Z')
    for (let i = 1; i < MAX_INTENTOS; i++) {
      expect(await autenticar('admin@demo.ec', 'mala', ahora)).toMatchObject({
        intentosRestantes: MAX_INTENTOS - i,
      })
    }
    const bloqueo = await autenticar('admin@demo.ec', 'mala', ahora)
    expect(bloqueo).toMatchObject({ ok: false, motivo: 'bloqueado' })

    // Aun con la contraseña correcta, sigue bloqueado.
    const durante = new Date(ahora.getTime() + 5 * 60_000)
    expect(await autenticar('admin@demo.ec', PASS, durante)).toMatchObject({ motivo: 'bloqueado' })

    const despues = new Date(ahora.getTime() + (BLOQUEO_MINUTOS + 1) * 60_000)
    expect(await autenticar('admin@demo.ec', PASS, despues)).toMatchObject({ ok: true })
  })

  it('un acceso correcto reinicia el conteo de intentos', async () => {
    await autenticar('empresa@demo.ec', 'mala')
    await autenticar('empresa@demo.ec', PASS)
    expect(await autenticar('empresa@demo.ec', 'mala')).toMatchObject({
      intentosRestantes: MAX_INTENTOS - 1,
    })
  })

  it('una cuenta sin verificar no inicia sesión y queda lista para A4', async () => {
    expect(await autenticar('nuevo@demo.ec', PASS)).toEqual({
      ok: false,
      motivo: 'correoNoVerificado',
      correo: 'nuevo@demo.ec',
    })
    expect(obtenerVerificacionPendiente()?.correo).toBe('nuevo@demo.ec')
  })
})

describe('registro y verificación de correo', () => {
  it('registra una cuenta sin verificar e impide correos duplicados', async () => {
    const usuario = await registrarUsuario({
      nombre: ' Ana Ficticia ',
      correo: 'ana@demo.ec',
      contrasena: PASS,
      rol: 'candidato',
    })
    expect(usuario).toMatchObject({ nombre: 'Ana Ficticia', correoVerificado: false })
    expect(usuario.contrasenaHash).toBe(hashContrasena(PASS, usuario.id))
    expect(obtenerVerificacionPendiente()?.correo).toBe('ana@demo.ec')
    await expect(
      registrarUsuario({ nombre: 'Otra', correo: 'ANA@demo.ec', contrasena: PASS, rol: 'empresa' }),
    ).rejects.toThrow('Ya existe una cuenta con este correo')
  })

  it('rechaza un código incorrecto y activa la cuenta con el código de prueba', async () => {
    await autenticar('nuevo@demo.ec', PASS)
    expect(await verificarCodigo('000000')).toMatchObject({ ok: false })
    const resultado = await verificarCodigo(CODIGO_DEMO)
    expect(resultado).toMatchObject({ ok: true, usuario: { id: 'usr-cand-04', rol: 'candidato' } })
    expect((await usuariosRepo.get('usr-cand-04'))?.correoVerificado).toBe(true)
    expect(obtenerVerificacionPendiente()).toBeNull()
    expect(await autenticar('nuevo@demo.ec', PASS)).toMatchObject({ ok: true })
  })

  it('sin verificación pendiente informa qué hacer', async () => {
    expect(await verificarCodigo(CODIGO_DEMO)).toMatchObject({
      ok: false,
      mensaje: expect.stringContaining('No hay una verificación pendiente'),
    })
  })

  it('el reenvío del código espera 60 segundos', async () => {
    const inicio = new Date('2026-12-14T15:00:00.000Z')
    await autenticar('nuevo@demo.ec', PASS, inicio)
    // `autenticar` registra la hora real del envío; la fijamos para la prueba.
    sessionStorage.setItem(
      'uleam.auth.verificacion.v1',
      JSON.stringify({ correo: 'nuevo@demo.ec', enviadoEn: inicio.toISOString() }),
    )
    const a15s = new Date(inicio.getTime() + 15_000)
    expect(segundosParaReenviar(a15s)).toBe(45)
    expect(reenviarCodigo(a15s)).toBe(45)
    const a61s = new Date(inicio.getTime() + 61_000)
    expect(reenviarCodigo(a61s)).toBe(0)
    expect(segundosParaReenviar(a61s)).toBe(60)
  })

  it('enmascara el correo', () => {
    expect(enmascararCorreo('maria@correo.ec')).toBe('m••••@correo.ec')
    expect(enmascararCorreo('al@x.ec')).toBe('a•••@x.ec')
  })
})
