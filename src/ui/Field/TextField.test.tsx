import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TextField } from './TextField'

describe('TextField', () => {
  it('asocia la etiqueta visible con el campo', () => {
    render(<TextField label="Correo institucional" />)
    expect(screen.getByLabelText('Correo institucional')).toBeInTheDocument()
  })

  it('marca el error junto al campo y lo enlaza con aria-describedby', () => {
    render(
      <TextField
        label="Cédula"
        hint="10 dígitos, sin guiones"
        error="La cédula no es válida. Revisa el último dígito."
      />,
    )
    const input = screen.getByLabelText('Cédula')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription(
      'La cédula no es válida. Revisa el último dígito. 10 dígitos, sin guiones',
    )
  })

  it('permite mostrar y ocultar la contraseña', async () => {
    render(<TextField label="Contraseña" type="password" revealable />)
    const input = screen.getByLabelText('Contraseña')
    expect(input).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(input).toHaveAttribute('type', 'text')
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }))
    expect(input).toHaveAttribute('type', 'password')
  })
})
