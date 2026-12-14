import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Tabs } from './Tabs'

function Harness() {
  const [value, setValue] = useState<'a' | 'b' | 'c'>('a')
  return (
    <Tabs
      label="Estados"
      value={value}
      onChange={setValue}
      items={[
        { id: 'a', label: 'Activas', content: 'Panel A' },
        { id: 'b', label: 'Cerradas', content: 'Panel B' },
        { id: 'c', label: 'Borradores', content: 'Panel C' },
      ]}
    />
  )
}

describe('Tabs', () => {
  it('muestra el panel de la pestaña activa', () => {
    render(<Harness />)
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel A')
  })

  it('navega con flechas, Inicio y Fin', async () => {
    render(<Harness />)
    await userEvent.click(screen.getByRole('tab', { name: 'Activas' }))
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Cerradas' })).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel B')
    await userEvent.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Borradores' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Activas' })).toHaveFocus()
  })
})
