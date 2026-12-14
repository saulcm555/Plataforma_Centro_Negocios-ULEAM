import { describe, expect, it, vi } from 'vitest'
import { readJson, removeKey, writeJson } from './storage'

const isNumberList = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'number')

describe('storage', () => {
  it('guarda y lee JSON válido', () => {
    expect(writeJson('k', [1, 2])).toBe(true)
    expect(readJson('k', isNumberList)).toEqual([1, 2])
  })

  it('devuelve null si la clave no existe', () => {
    expect(readJson('no-existe', isNumberList)).toBeNull()
  })

  it('descarta datos corruptos o con forma inválida', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    localStorage.setItem('k', '{malformado')
    expect(readJson('k', isNumberList)).toBeNull()
    localStorage.setItem('k', '"texto"')
    expect(readJson('k', isNumberList)).toBeNull()
    expect(localStorage.getItem('k')).toBeNull()
  })

  it('no lanza si localStorage falla', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    expect(writeJson('k', 1)).toBe(false)
    removeKey('k')
  })
})
