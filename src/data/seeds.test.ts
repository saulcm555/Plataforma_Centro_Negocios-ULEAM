/**
 * Comprueba que las semillas JSON son coherentes: tipos válidos, referencias que existen
 * y datos que cumplen las mismas reglas de validación que exigen los formularios.
 */
import { describe, expect, it } from 'vitest'
import { hashContrasena } from '@/auth/password'
import { ROLES } from '@/auth/types'
import { validar } from '@/validation'
import { SEMILLAS } from './repositories'
import { ESTADOS_EMPRESA, ESTADOS_POSTULACION, ESTADOS_VACANTE } from './types'

const DEMO_PASSWORD = 'Demo#2026uleam'

function idsUnicos(items: readonly { id: string }[]) {
  return new Set(items.map((i) => i.id)).size === items.length
}

describe('semillas de datos ficticios', () => {
  it('todos los identificadores son únicos', () => {
    for (const lista of Object.values(SEMILLAS)) expect(idsUnicos(lista)).toBe(true)
  })

  it('hay al menos 3 usuarios por rol con correo válido y contraseña de prueba', () => {
    for (const rol of ROLES) {
      expect(SEMILLAS.usuarios.filter((u) => u.rol === rol).length).toBeGreaterThanOrEqual(3)
    }
    for (const usuario of SEMILLAS.usuarios) {
      expect(validar.correo(usuario.correo)).toBeNull()
      expect(usuario.contrasenaHash).toBe(hashContrasena(DEMO_PASSWORD, usuario.id))
    }
    expect(validar.contrasena(DEMO_PASSWORD)).toBeNull()
  })

  it('los candidatos tienen cédula, celular y fechas válidas', () => {
    const usuarios = new Set(SEMILLAS.usuarios.map((u) => u.id))
    for (const c of SEMILLAS.candidatos) {
      expect(usuarios.has(c.usuarioId)).toBe(true)
      expect(validar.cedula(c.cedula)).toBeNull()
      expect(validar.celular(c.celular)).toBeNull()
      expect(validar.fecha(c.fechaNacimiento, { noFutura: true, edadMinima: 16 })).toBeNull()
      for (const exp of c.experiencia) {
        expect(validar.rangoFechas(exp.inicio, exp.fin ?? '', { finOpcional: true })).toBeNull()
      }
    }
  })

  it('hay empresas en los 3 estados, con RUC, URL y contacto válidos', () => {
    for (const estado of ESTADOS_EMPRESA) {
      expect(SEMILLAS.empresas.some((e) => e.estado === estado)).toBe(true)
    }
    for (const e of SEMILLAS.empresas) {
      expect(validar.ruc(e.ruc)).toBeNull()
      expect(validar.url(e.sitioWeb)).toBeNull()
      expect(validar.correo(e.contactoCorreo)).toBeNull()
      expect(validar.celular(e.contactoCelular)).toBeNull()
      expect(e.estado !== 'Rechazada' || Boolean(e.motivoRechazo)).toBe(true)
    }
  })

  it('las vacantes son de empresas aprobadas, con fechas coherentes y estados válidos', () => {
    const aprobadas = new Set(
      SEMILLAS.empresas.filter((e) => e.estado === 'Aprobada').map((e) => e.id),
    )
    expect(SEMILLAS.vacantes.length).toBeGreaterThanOrEqual(12)
    for (const v of SEMILLAS.vacantes) {
      expect(aprobadas.has(v.empresaId)).toBe(true)
      expect(ESTADOS_VACANTE).toContain(v.estado)
      expect(validar.rangoFechas(v.fechaPublicacion, v.fechaCierre)).toBeNull()
      expect(v.salario === null || validar.monto(String(v.salario)) === null).toBe(true)
      expect(v.competenciasRequeridas.length).toBeGreaterThan(0)
    }
  })

  it('las postulaciones apuntan a vacantes, candidatos y consentimientos existentes', () => {
    const vacantes = new Set(SEMILLAS.vacantes.map((v) => v.id))
    const candidatos = new Set(SEMILLAS.candidatos.map((c) => c.id))
    const consentimientos = new Map(SEMILLAS.consentimientos.map((c) => [c.id, c]))
    for (const p of SEMILLAS.postulaciones) {
      expect(vacantes.has(p.vacanteId)).toBe(true)
      expect(candidatos.has(p.candidatoId)).toBe(true)
      expect(ESTADOS_POSTULACION).toContain(p.estado)
      expect(p.historial.at(-1)?.estado).toBe(p.estado)
      const consentimiento = consentimientos.get(p.consentimientoId)
      expect(consentimiento?.tipo).toBe('compartirDatos')
      expect(consentimiento?.referenciaId).toBe(p.vacanteId)
    }
  })

  it('cada usuario aceptó términos y privacidad con versión', () => {
    for (const u of SEMILLAS.usuarios) {
      const suyos = SEMILLAS.consentimientos.filter((c) => c.usuarioId === u.id)
      expect(suyos.some((c) => c.tipo === 'terminos' && c.version)).toBe(true)
      expect(suyos.some((c) => c.tipo === 'privacidad' && c.version)).toBe(true)
    }
  })

  it('hay 3 ferias o eventos y las inscripciones no superan los cupos', () => {
    expect(SEMILLAS.eventos).toHaveLength(3)
    for (const evento of SEMILLAS.eventos) {
      const activas = SEMILLAS.inscripciones.filter(
        (i) => i.eventoId === evento.id && i.estado === 'Activa',
      )
      expect(activas.length).toBeLessThanOrEqual(evento.cupos)
    }
  })
})
