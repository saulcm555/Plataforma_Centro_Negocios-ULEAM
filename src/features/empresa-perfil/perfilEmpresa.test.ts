import { describe, expect, it } from 'vitest'
import { empresasRepo, SEMILLAS } from '@/data'
import { opcionesSector, SECTORES } from '../empresa-registro/sectores'
import {
  AVISO_VERIFICACION_EN_CURSO,
  datosDePerfil,
  guardarPerfil,
  hayCambios,
  reemplazarDocumento,
  solicitarCambioLegal,
  validarPerfil,
} from './perfilEmpresa'

const aprobada = SEMILLAS.empresas.find((e) => e.id === 'emp-01')!
const pendiente = SEMILLAS.empresas.find((e) => e.estado === 'Pendiente')!
const otra = SEMILLAS.empresas.find((e) => e.id !== 'emp-01')!
const pdf = { name: 'ruc-nuevo.pdf', size: 300_000, type: 'application/pdf' }
const png = { name: 'logo-nuevo.png', size: 50_000, type: 'image/png' }
const RUC_LIBRE = '1391799999001'

describe('B6 · datos del perfil', () => {
  it('valida los campos editables con las reglas del registro', () => {
    const errores = validarPerfil({
      ...datosDePerfil(aprobada),
      nombreComercial: '   ',
      sitioWeb: 'http://sin-https.ec',
      contactoCorreo: 'correo-malo',
      contactoCelular: '12345',
    })
    expect(errores.nombreComercial).toMatch(/nombre comercial/i)
    expect(errores.sitioWeb).not.toBeNull()
    expect(errores.contactoCorreo).not.toBeNull()
    expect(errores.contactoCelular).not.toBeNull()
    expect(errores.ciudad).toBeNull()
  })

  it('detecta cambios ignorando espacios y mayúsculas del correo', () => {
    const base = datosDePerfil(aprobada)
    expect(
      hayCambios(base, { ...base, contactoCorreo: ` ${base.contactoCorreo.toUpperCase()} ` }),
    ).toBe(false)
    expect(hayCambios(base, { ...base, ciudad: 'Portoviejo' })).toBe(true)
  })

  it('guarda datos y logo sin tocar la verificación ni los demás documentos', async () => {
    const guardada = await guardarPerfil(
      aprobada.id,
      { ...datosDePerfil(aprobada), ciudad: ' Portoviejo ', contactoCorreo: 'TALENTO@Empresa.ec' },
      png,
    )
    expect(guardada).toMatchObject({
      ciudad: 'Portoviejo',
      contactoCorreo: 'talento@empresa.ec',
      estado: 'Aprobada',
      ruc: aprobada.ruc,
    })
    expect(guardada.documentos.map((d) => d.tipo)).toEqual(['ruc', 'nombramiento', 'logo'])
    expect(guardada.documentos[2]).toMatchObject({ archivoNombre: 'logo-nuevo.png' })
  })

  it('rechaza un logo que no es JPG o PNG', async () => {
    await expect(
      guardarPerfil(aprobada.id, datosDePerfil(aprobada), { ...pdf, name: 'logo.pdf' }),
    ).rejects.toThrow(/JPG o PNG/)
  })

  it('conserva un sector que no está en la lista', () => {
    expect(opcionesSector('Tecnología y software')[0]).toEqual({
      value: 'Tecnología y software',
      label: 'Tecnología y software',
    })
    expect(opcionesSector(SECTORES[0]!.value)).toBe(SECTORES)
  })
})

describe('B6 · cambios que vuelven a verificación', () => {
  it('el cambio de razón social o RUC deja la empresa en Pendiente con el nuevo certificado', async () => {
    const antes = Date.now()
    const empresa = await solicitarCambioLegal(aprobada.id, {
      razonSocial: ' TecnoPacífico Holding S.A. ',
      ruc: RUC_LIBRE,
      certificadoRuc: pdf,
    })
    expect(empresa).toMatchObject({
      razonSocial: 'TecnoPacífico Holding S.A.',
      ruc: RUC_LIBRE,
      estado: 'Pendiente',
      fechaRevision: undefined,
    })
    expect(new Date(empresa.fechaEnvio).getTime()).toBeGreaterThanOrEqual(antes - 1000)
    expect(empresa.documentos.find((d) => d.tipo === 'ruc')?.archivoNombre).toBe('ruc-nuevo.pdf')
  })

  it('no acepta un RUC de otra empresa ni datos sin cambios', async () => {
    await expect(
      solicitarCambioLegal(aprobada.id, {
        razonSocial: aprobada.razonSocial,
        ruc: otra.ruc,
        certificadoRuc: pdf,
      }),
    ).rejects.toThrow(/otra empresa/)
    await expect(
      solicitarCambioLegal(aprobada.id, {
        razonSocial: aprobada.razonSocial,
        ruc: aprobada.ruc,
        certificadoRuc: pdf,
      }),
    ).rejects.toThrow(/mismos/)
    expect((await empresasRepo.get(aprobada.id))?.estado).toBe('Aprobada')
  })

  it('exige el certificado en PDF', async () => {
    await expect(
      solicitarCambioLegal(aprobada.id, {
        razonSocial: 'Otra S.A.',
        ruc: RUC_LIBRE,
        certificadoRuc: null,
      }),
    ).rejects.toThrow(/PDF/)
  })

  it('reemplazar el nombramiento reabre la verificación', async () => {
    const empresa = await reemplazarDocumento(aprobada.id, 'nombramiento', {
      ...pdf,
      name: 'nombramiento-2027.pdf',
    })
    expect(empresa.estado).toBe('Pendiente')
    expect(empresa.documentos[1]).toMatchObject({ archivoNombre: 'nombramiento-2027.pdf' })
  })

  it('no permite otro cambio mientras hay una verificación en curso', async () => {
    await expect(reemplazarDocumento(pendiente.id, 'ruc', pdf)).rejects.toThrow(
      AVISO_VERIFICACION_EN_CURSO,
    )
  })
})
