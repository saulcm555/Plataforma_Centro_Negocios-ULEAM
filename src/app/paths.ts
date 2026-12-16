/**
 * Rutas de la aplicación en un solo lugar. Úsalas en vez de escribir cadenas sueltas:
 * `<Link to={PATHS.candidato.vacantes}>` o `navigate(PATHS.candidato.vacante(id))`.
 */
export const PATHS = {
  home: '/',
  ingresar: '/ingresar',
  /** Acceso del portal empresarial («Para empresas»): ingreso y enlace al registro de empresa. */
  accesoEmpresa: '/empresas',
  registro: '/registro',
  registroCandidato: '/registro/candidato',
  registroEmpresa: '/registro/empresa',
  verificarCorreo: '/verificar-correo',
  terminos: '/terminos',
  privacidad: '/privacidad',
  guiaEstados: '/guia/estados',
  candidato: {
    inicio: '/candidato',
    perfil: '/candidato/perfil',
    hojaDeVida: '/candidato/hoja-de-vida',
    vacantes: '/candidato/vacantes',
    vacante: (id: string) => `/candidato/vacantes/${encodeURIComponent(id)}`,
    postulaciones: '/candidato/postulaciones',
    eventos: '/candidato/eventos',
  },
  empresa: {
    inicio: '/empresa',
    perfil: '/empresa/perfil',
    vacantes: '/empresa/vacantes',
    nuevaVacante: '/empresa/vacantes/nueva',
    postulantes: '/empresa/postulantes',
  },
  admin: {
    inicio: '/admin',
    empresas: '/admin/empresas',
    vacantes: '/admin/vacantes',
    reportes: '/admin/reportes',
  },
} as const
