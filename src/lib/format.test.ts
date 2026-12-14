import { describe, expect, it } from 'vitest'
import { formatDate, formatFileSize, formatMoney, initialsOf } from './format'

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
