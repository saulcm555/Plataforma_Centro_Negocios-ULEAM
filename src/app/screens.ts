/**
 * Registro de pantallas del prototipo y su responsable (ver Division_Prototipo_Funcional.md).
 * Lo usa la página "En construcción" y sirve como tabla de trazabilidad viva.
 */
export interface ScreenInfo {
  /** Código de la pantalla en Figma (página "02 · Prototipo Desktop"). */
  code: string
  title: string
  part: number
  owner: string
  /** Flujo de la rúbrica o funcionalidad adicional. */
  flow: 'F1' | 'F2' | 'F3' | 'F4' | 'Adicional' | 'Base'
}

export const SCREENS = {
  inicioPublico: { code: 'A1', title: 'Inicio (público)', part: 1, owner: 'Saul', flow: 'Base' },
  estados: { code: 'E2', title: 'Estados de interfaz', part: 1, owner: 'Saul', flow: 'Base' },
  verificarCorreo: {
    code: 'A4',
    title: 'Verificación de correo (simulada)',
    part: 2,
    owner: 'Lilibeth',
    flow: 'F1',
  },
  ingresar: { code: 'A5', title: 'Iniciar sesión', part: 2, owner: 'Lilibeth', flow: 'F1' },
  tipoUsuario: {
    code: 'A2',
    title: 'Crear cuenta – Tipo de usuario',
    part: 3,
    owner: 'Jair',
    flow: 'F1',
  },
  registroCandidato: {
    code: 'A3',
    title: 'Registro de candidato',
    part: 3,
    owner: 'Jair',
    flow: 'F1',
  },
  terminos: { code: 'Legal', title: 'Términos y condiciones', part: 3, owner: 'Jair', flow: 'F1' },
  privacidad: {
    code: 'Legal',
    title: 'Política de privacidad (LOPDP)',
    part: 3,
    owner: 'Jair',
    flow: 'F1',
  },
  registroEmpresa: {
    code: 'B1',
    title: 'Registro de empresa',
    part: 4,
    owner: 'Cristopher',
    flow: 'F2',
  },
  estadoEmpresa: {
    code: 'B2',
    title: 'Empresa – Estado de verificación',
    part: 4,
    owner: 'Cristopher',
    flow: 'F2',
  },
  eventos: {
    code: 'E1',
    title: 'Ferias y eventos',
    part: 4,
    owner: 'Cristopher',
    flow: 'Adicional',
  },
  inicioCandidato: {
    code: 'C1',
    title: 'Candidato – Inicio',
    part: 5,
    owner: 'Chostin',
    flow: 'F3',
  },
  perfil: {
    code: 'C2',
    title: 'Perfil por competencias y certificados',
    part: 5,
    owner: 'Chostin',
    flow: 'F3',
  },
  hojaDeVida: {
    code: 'C3',
    title: 'Hoja de vida estandarizada (PDF)',
    part: 5,
    owner: 'Chostin',
    flow: 'F3',
  },
  publicarVacante: { code: 'B3', title: 'Publicar vacante', part: 6, owner: 'Marcos', flow: 'F4' },
  misVacantes: { code: 'B3b', title: 'Mis vacantes', part: 6, owner: 'Marcos', flow: 'F4' },
  ats: { code: 'B4', title: 'Postulantes (ATS)', part: 6, owner: 'Marcos', flow: 'F4' },
  buscarVacantes: {
    code: 'C4',
    title: 'Buscar y filtrar vacantes',
    part: 7,
    owner: 'Jandry',
    flow: 'F4',
  },
  detalleVacante: {
    code: 'C5–C6',
    title: 'Detalle de vacante, afinidad y postulación',
    part: 7,
    owner: 'Jandry',
    flow: 'F4',
  },
  postulaciones: { code: 'C7', title: 'Mis postulaciones', part: 7, owner: 'Jandry', flow: 'F4' },
  tablero: { code: 'D1', title: 'Tablero de indicadores', part: 8, owner: 'Stalin', flow: 'F4' },
  verificarEmpresas: {
    code: 'D2',
    title: 'Verificación de empresas',
    part: 8,
    owner: 'Stalin',
    flow: 'F2',
  },
  moderacion: { code: 'D3', title: 'Moderación de vacantes', part: 8, owner: 'Stalin', flow: 'F4' },
} as const satisfies Record<string, ScreenInfo>

export type ScreenKey = keyof typeof SCREENS
