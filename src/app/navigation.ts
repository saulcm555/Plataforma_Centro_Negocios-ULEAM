import {
  Briefcase,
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
import { PATHS } from './paths'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** `true` si solo debe marcarse activo en la ruta exacta (p. ej. la raíz del rol). */
  end?: boolean
}

/** Menú lateral por rol (Figma: Sidebar/Candidato, Sidebar/Empresa, Sidebar/Administrador). */
export const NAVIGATION: Record<Role, readonly NavItem[]> = {
  candidato: [
    { to: PATHS.candidato.inicio, label: 'Inicio', icon: LayoutGrid, end: true },
    { to: PATHS.candidato.vacantes, label: 'Buscar vacantes', icon: Search },
    { to: PATHS.candidato.postulaciones, label: 'Mis postulaciones', icon: ListChecks },
    { to: PATHS.candidato.perfil, label: 'Perfil y competencias', icon: UserRound },
    { to: PATHS.candidato.hojaDeVida, label: 'Hoja de vida (PDF)', icon: FileText },
    { to: PATHS.candidato.eventos, label: 'Ferias y eventos', icon: CalendarDays },
  ],
  empresa: [
    { to: PATHS.empresa.inicio, label: 'Inicio y verificación', icon: LayoutGrid, end: true },
    { to: PATHS.empresa.vacantes, label: 'Mis vacantes', icon: Briefcase, end: true },
    { to: PATHS.empresa.nuevaVacante, label: 'Publicar vacante', icon: FilePlus2 },
    { to: PATHS.empresa.postulantes, label: 'Postulantes (ATS)', icon: Kanban },
  ],
  admin: [
    { to: PATHS.admin.inicio, label: 'Tablero', icon: LayoutDashboard, end: true },
    { to: PATHS.admin.empresas, label: 'Verificar empresas', icon: ShieldCheck },
    { to: PATHS.admin.vacantes, label: 'Moderar vacantes', icon: ClipboardCheck },
    { to: PATHS.admin.reportes, label: 'Reportes por carrera', icon: ChartColumn },
  ],
}

/** Etiqueta del área en el menú lateral (Figma: «Portal empresarial», «Portal del candidato»). */
export const AREA_LABELS: Record<Role, string> = {
  candidato: 'Portal del candidato',
  empresa: 'Portal empresarial',
  admin: 'Panel de administración',
}

/** Enlaces del menú público (Figma: Navbar / Público). */
export const PUBLIC_NAVIGATION: readonly NavItem[] = [
  { to: PATHS.home, label: 'Inicio', icon: House, end: true },
  { to: PATHS.candidato.vacantes, label: 'Vacantes', icon: Search },
  { to: PATHS.registroEmpresa, label: 'Para empresas', icon: Briefcase },
  { to: PATHS.candidato.eventos, label: 'Ferias y eventos', icon: CalendarDays },
]
