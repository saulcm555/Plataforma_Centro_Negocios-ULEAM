import type { SessionUser } from './types'

/**
 * TEMPORAL (Parte 1). Usuarios ficticios para recorrer los paneles mientras la Parte 2
 * implementa el inicio de sesión real con credenciales y datos semilla.
 * Lilibeth: al terminar A5, elimina este archivo y el acceso de demostración de LoginPage.
 */
export const DEMO_USERS: readonly SessionUser[] = [
  {
    id: 'demo-candidato',
    nombre: 'María Fernanda Zambrano',
    correo: 'mzambrano.demo@uleam.edu.ec',
    rol: 'candidato',
  },
  {
    id: 'demo-empresa',
    nombre: 'TecnoPacífico S.A. (ficticia)',
    correo: 'rrhh.demo@tecnopacifico.ec',
    rol: 'empresa',
  },
  {
    id: 'demo-admin',
    nombre: 'Coordinación Centro de Negocios',
    correo: 'admin.demo@uleam.edu.ec',
    rol: 'admin',
  },
]
