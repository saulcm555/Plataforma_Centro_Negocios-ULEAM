import {
  Briefcase,
  Building2,
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  FilePlus2,
  FileText,
  House,
  LayoutGrid,
  Kanban,
  LayoutDashboard,
  ListChecks,
  Search,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/auth/types'
import { contarPostulacionesActivas } from '@/data'
import { PATHS } from './paths'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** `true` si solo debe marcarse activo en la ruta exacta (p. ej. la raíz del rol). */
  end?: boolean
  /** Número que se muestra junto a la opción (p. ej. postulaciones en curso). */
  contador?: {
    obtener: (usuarioId: string) => Promise<number>
    /** Colecciones que, al cambiar, vuelven a calcular el número. */
    escuchar: readonly string[]
    /** Complemento para lectores de pantalla: «2 en curso». */
    descripcion: string
  }
}

/** Grupo del menú lateral con su rótulo (Figma: «Principal», «Mi perfil»…). */
export interface NavGroup {
  label: string
  items: readonly NavItem[]
}

/** Menú lateral por rol, agrupado por intención (Figma: Sidebar/Candidato, Empresa, Administrador). */
export const NAVIGATION: Record<Role, readonly NavGroup[]> = {
  candidato: [
    {
      label: 'Principal',
      items: [
        { to: PATHS.candidato.inicio, label: 'Inicio', icon: LayoutGrid, end: true },
        { to: PATHS.candidato.vacantes, label: 'Buscar vacantes', icon: Search },
        {
          to: PATHS.candidato.postulaciones,
          label: 'Mis postulaciones',
          icon: ListChecks,
          contador: {
            obtener: contarPostulacionesActivas,
            escuchar: ['postulaciones', 'candidatos'],
            descripcion: 'en curso',
          },
        },
      ],
    },
    {
      label: 'Mi perfil',
      items: [
        { to: PATHS.candidato.perfil, label: 'Perfil y competencias', icon: UserRound },
        { to: PATHS.candidato.hojaDeVida, label: 'Hoja de vida (PDF)', icon: FileText },
      ],
    },
    {
      label: 'Comunidad',
      items: [{ to: PATHS.candidato.eventos, label: 'Ferias y eventos', icon: CalendarDays }],
    },
  ],
  empresa: [
    {
      label: 'Principal',
      items: [
        { to: PATHS.empresa.inicio, label: 'Inicio y verificación', icon: LayoutGrid, end: true },
        { to: PATHS.empresa.perfil, label: 'Perfil de empresa', icon: Building2 },
      ],
    },
    {
      label: 'Reclutamiento',
      items: [
        { to: PATHS.empresa.vacantes, label: 'Mis vacantes', icon: Briefcase, end: true },
        { to: PATHS.empresa.nuevaVacante, label: 'Publicar vacante', icon: FilePlus2 },
        { to: PATHS.empresa.postulantes, label: 'Postulantes (ATS)', icon: Kanban },
      ],
    },
  ],
  admin: [
    {
      label: 'Principal',
      items: [{ to: PATHS.admin.inicio, label: 'Tablero', icon: LayoutDashboard, end: true }],
    },
    {
      label: 'Gestión',
      items: [
        { to: PATHS.admin.empresas, label: 'Verificar empresas', icon: ShieldCheck },
        { to: PATHS.admin.vacantes, label: 'Moderar vacantes', icon: ClipboardCheck },
      ],
    },
    {
      label: 'Reportes',
      items: [{ to: PATHS.admin.reportes, label: 'Reportes por carrera', icon: ChartColumn }],
    },
  ],
}

/** Etiqueta del área en el menú lateral (Figma: «Portal empresarial», «Portal del candidato»). */
export const AREA_LABELS: Record<Role, string> = {
  candidato: 'Portal del candidato',
  empresa: 'Portal empresarial',
  admin: 'Panel de administración',
}

/**
 * Secciones del inicio público a las que lleva el menú. Los usan el menú y la página de
 * inicio (como `id`), así ambos no pueden quedar desalineados.
 */
export const SECCIONES_INICIO = {
  inicio: 'inicio',
  oportunidades: 'oportunidades',
  empresas: 'para-empresas',
  agenda: 'ferias-y-eventos',
} as const

export type SeccionInicio = (typeof SECCIONES_INICIO)[keyof typeof SECCIONES_INICIO]

/** Opción del menú público: sin `seccion` lleva al inicio; con ella, a ese apartado del inicio. */
export interface PublicNavItem {
  label: string
  icon: LucideIcon
  seccion: SeccionInicio
}

/** Enlaces del menú público (Figma: Navbar / Público): llevan a los apartados del inicio. */
export const PUBLIC_NAVIGATION: readonly PublicNavItem[] = [
  { label: 'Inicio', icon: House, seccion: SECCIONES_INICIO.inicio },
  { label: 'Vacantes', icon: Briefcase, seccion: SECCIONES_INICIO.oportunidades },
  { label: 'Para empresas', icon: Building2, seccion: SECCIONES_INICIO.empresas },
  { label: 'Ferias y eventos', icon: CalendarDays, seccion: SECCIONES_INICIO.agenda },
]

/** Ruta a un apartado del inicio público (p. ej. «/#oportunidades»); «inicio» es la raíz. */
export function enlaceInicio(seccion: SeccionInicio): string {
  return seccion === SECCIONES_INICIO.inicio ? PATHS.home : `${PATHS.home}#${seccion}`
}
