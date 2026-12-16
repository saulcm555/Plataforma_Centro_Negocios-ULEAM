import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatDayMonth,
  formatFileSize,
  formatIsoDate,
  formatLongDate,
  formatMoney,
  formatTime,
  initialsOf,
} from './format'

describe('formatMoney', () => {
  it('usa dólares con 2 decimales', () => {
    expect(formatMoney(1250)).toMatch(/1\.250,00/)
  })
})

describe('formatDate', () => {
  it('usa dd/mm/aaaa', () => {
    expect(formatDate(new Date(2026, 11, 16))).toBe('16/12/2026')
  })
})

describe('fechas de eventos (hora de Ecuador, UTC−5)', () => {
  // 18/12/2026 14:00 UTC = 09:00 en Ecuador, sin importar la zona del equipo que ejecuta la prueba.
  const inicio = new Date('2026-12-18T14:00:00.000Z')
  it('separa día y mes', () => {
    expect(formatDayMonth(inicio)).toEqual({ day: '18', month: 'dic' })
  })
  it('da la hora en 24 h', () => {
    expect(formatTime(inicio)).toBe('09:00')
  })
  it('da la fecha larga', () => {
    expect(formatLongDate(inicio)).toBe('viernes, 18 de diciembre de 2026')
  })
})

describe('formatIsoDate', () => {
  it('convierte aaaa-mm-dd a dd/mm/aaaa sin desfase de zona horaria', () => {
    expect(formatIsoDate('2026-12-01')).toBe('01/12/2026')
  })
  it('devuelve el texto igual si no es una fecha ISO', () => {
    expect(formatIsoDate('')).toBe('')
    expect(formatIsoDate('2026-12-01T10:00:00Z')).toBe('2026-12-01T10:00:00Z')
  })
})

describe('initialsOf', () => {
  it('toma la primera y la última palabra', () => {
    expect(initialsOf('María Fernanda Zambrano')).toBe('MZ')
  })
  it('acepta un solo nombre', () => {
    expect(initialsOf('  Carla ')).toBe('C')
  })
  it('devuelve ? si está vacío', () => {
    expect(initialsOf('   ')).toBe('?')
  })
})

describe('formatFileSize', () => {
  it('usa B, KB o MB según el tamaño', () => {
    expect(formatFileSize(500)).toBe('500 B')
    expect(formatFileSize(2048)).toBe('2 KB')
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB')
  })
})
