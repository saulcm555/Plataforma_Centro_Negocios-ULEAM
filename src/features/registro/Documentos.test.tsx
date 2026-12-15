import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import { PATHS } from '@/app/paths'
import { CONSENTIMIENTOS_VIGENTES } from '@/data'
import PrivacidadPage from './PrivacidadPage'
import TerminosPage from './TerminosPage'

it.each([
  ['terminos', TerminosPage, PATHS.privacidad],
  ['privacidad', PrivacidadPage, PATHS.terminos],
] as const)(
  'muestra la versión vigente de %s y enlaza el otro documento',
  (tipo, Pagina, destino) => {
    render(
      <MemoryRouter>
        <Pagina />
      </MemoryRouter>,
    )
    const { version, vigenteDesde } = CONSENTIMIENTOS_VIGENTES[tipo]
    expect(
      screen.getByText(`Versión ${version} del ${vigenteDesde.split('-').reverse().join('/')}`),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: /Política de privacidad|Términos y condiciones/ }),
    ).toHaveAttribute('href', destino)
  },
)
