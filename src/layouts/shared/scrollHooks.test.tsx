import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useApartadoVisible } from './useApartadoVisible'
import { useScrolledPast } from './useScrolledPast'

/** IntersectionObserver de prueba: permite marcar a mano qué elementos «se ven». */
class FalsoObservador {
  static ultimo: FalsoObservador | null = null
  observados: Element[] = []
  private callback: IntersectionObserverCallback
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
    FalsoObservador.ultimo = this
  }
  observe(el: Element) {
    this.observados.push(el)
  }
  disconnect() {}
  unobserve() {}
  takeRecords() {
    return []
  }
  mostrar(id: string, visible: boolean) {
    const target = this.observados.find((el) => el.id === id)!
    this.callback(
      [{ target, isIntersecting: visible } as unknown as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    )
  }
}

function Apartados({ activo = true }: { activo?: boolean }) {
  const visible = useApartadoVisible(['a', 'b', 'c'], activo)
  return (
    <>
      <p>visible: {visible ?? 'ninguno'}</p>
      <section id="a" />
      <section id="b" />
      <section id="c" />
    </>
  )
}

function Desplazado() {
  return <p>{useScrolledPast(80, 16) ? 'compacto' : 'amplio'}</p>
}

afterEach(() => {
  vi.unstubAllGlobals()
  window.scrollY = 0
})

describe('useApartadoVisible', () => {
  it('marca el último apartado que entra en la franja y conserva el anterior entre apartados', () => {
    vi.stubGlobal('IntersectionObserver', FalsoObservador)
    render(<Apartados />)
    const obs = FalsoObservador.ultimo!
    expect(screen.getByText('visible: ninguno')).toBeInTheDocument()
    act(() => obs.mostrar('a', true))
    expect(screen.getByText('visible: a')).toBeInTheDocument()
    act(() => obs.mostrar('b', true))
    expect(screen.getByText('visible: b')).toBeInTheDocument()
    act(() => {
      obs.mostrar('a', false)
      obs.mostrar('b', false)
    })
    expect(screen.getByText('visible: b')).toBeInTheDocument()
  })

  it('sin IntersectionObserver devuelve null (el menú usa el enlace pulsado)', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    render(<Apartados />)
    expect(screen.getByText('visible: ninguno')).toBeInTheDocument()
  })
})

describe('useScrolledPast', () => {
  it('se compacta al pasar 80 px y vuelve por debajo de 16 px (sin parpadeo en medio)', () => {
    render(<Desplazado />)
    const desplazar = (y: number) =>
      act(() => {
        window.scrollY = y
        window.dispatchEvent(new Event('scroll'))
      })
    expect(screen.getByText('amplio')).toBeInTheDocument()
    desplazar(50)
    expect(screen.getByText('amplio')).toBeInTheDocument()
    desplazar(120)
    expect(screen.getByText('compacto')).toBeInTheDocument()
    desplazar(50)
    expect(screen.getByText('compacto')).toBeInTheDocument()
    desplazar(10)
    expect(screen.getByText('amplio')).toBeInTheDocument()
  })
})
