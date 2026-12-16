import type { ComponentType } from 'react'
import {
  createHashRouter,
  type IndexRouteObject,
  type NonIndexRouteObject,
  type RouteObject,
} from 'react-router'
import { RequireRole } from '@/auth/RequireRole'
import type { Role } from '@/auth/types'
import { AppShell } from '@/layouts/AppShell/AppShell'
import { AuthLayout } from '@/layouts/AuthLayout/AuthLayout'
import { PublicLayout } from '@/layouts/PublicLayout/PublicLayout'
import type { RouteHandle } from '@/layouts/shared/routeMeta'
import NotFoundPage from './pages/NotFoundPage'
import RouteErrorPage from './pages/RouteErrorPage'
import { PATHS } from './paths'
import { InitialFallback, RootLayout } from './RootLayout'

type PageImporter = () => Promise<{ default: ComponentType }>

/**
 * Carga diferida de una pantalla: cada integrante edita SOLO su archivo de página y el
 * código de cada pantalla se descarga cuando se visita (bundle inicial más liviano).
 */
function page(path: string, title: string, importer: PageImporter): NonIndexRouteObject {
  const handle: RouteHandle = { title }
  return { path, handle, lazy: async () => ({ Component: (await importer()).default }) }
}

/** Pantalla de inicio de un área por rol (ruta índice). */
function indexPage(title: string, importer: PageImporter): IndexRouteObject {
  const handle: RouteHandle = { title }
  return { index: true, handle, lazy: async () => ({ Component: (await importer()).default }) }
}

function roleArea(role: Role, basePath: string, children: RouteObject[]): RouteObject {
  return {
    path: basePath,
    element: (
      <RequireRole role={role}>
        <AppShell role={role} />
      </RequireRole>
    ),
    children: [{ errorElement: <RouteErrorPage />, children }],
  }
}

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    HydrateFallback: InitialFallback,
    children: [
      // ---------------- Acceso y registro (pantalla completa, sin barra pública) ----------------
      {
        element: <AuthLayout />,
        children: [
          {
            errorElement: <RouteErrorPage />,
            children: [
              // Parte 2 – Lilibeth
              page(PATHS.ingresar, 'Iniciar sesión', () => import('@/features/auth/LoginPage')),
              page(
                PATHS.accesoEmpresa,
                'Acceso para empresas',
                () => import('@/features/auth/LoginEmpresaPage'),
              ),
              page(
                PATHS.verificarCorreo,
                'Verificar correo',
                () => import('@/features/auth/VerificarCorreoPage'),
              ),
              // Parte 3 – Jair
              page(
                PATHS.registro,
                'Crear cuenta',
                () => import('@/features/registro/TipoUsuarioPage'),
              ),
              page(
                PATHS.registroCandidato,
                'Registro de candidato',
                () => import('@/features/registro/RegistroCandidatoPage'),
              ),
            ],
          },
        ],
      },

      // ---------------- Público ----------------
      {
        element: <PublicLayout />,
        children: [
          {
            errorElement: <RouteErrorPage />,
            children: [
              page(PATHS.home, 'Inicio', () => import('@/features/publico/HomePage')),
              page(
                PATHS.guiaEstados,
                'Estados de interfaz',
                () => import('@/features/publico/EstadosPage'),
              ),
              // Parte 3 – Jair
              page(
                PATHS.terminos,
                'Términos y condiciones',
                () => import('@/features/registro/TerminosPage'),
              ),
              page(
                PATHS.privacidad,
                'Política de privacidad',
                () => import('@/features/registro/PrivacidadPage'),
              ),
              // Parte 4 – Cristopher
              page(
                PATHS.registroEmpresa,
                'Registro de empresa',
                () => import('@/features/empresa-registro/RegistroEmpresaPage'),
              ),
              {
                path: '*',
                Component: NotFoundPage,
                handle: { title: 'Página no encontrada' } satisfies RouteHandle,
              },
            ],
          },
        ],
      },

      // ---------------- Candidato ----------------
      roleArea('candidato', PATHS.candidato.inicio, [
        // Parte 5 – Chostin
        indexPage('Inicio', () => import('@/features/perfil/InicioCandidatoPage')),
        page(
          PATHS.candidato.perfil,
          'Perfil y competencias',
          () => import('@/features/perfil/PerfilPage'),
        ),
        page(
          PATHS.candidato.hojaDeVida,
          'Hoja de vida',
          () => import('@/features/perfil/HojaDeVidaPage'),
        ),
        // Parte 7 – Jandry
        page(
          PATHS.candidato.vacantes,
          'Buscar vacantes',
          () => import('@/features/vacantes-candidato/BuscarVacantesPage'),
        ),
        page(
          `${PATHS.candidato.vacantes}/:id`,
          'Detalle de vacante',
          () => import('@/features/vacantes-candidato/DetalleVacantePage'),
        ),
        page(
          PATHS.candidato.postulaciones,
          'Mis postulaciones',
          () => import('@/features/vacantes-candidato/MisPostulacionesPage'),
        ),
        // Parte 4 – Cristopher (funcionalidad adicional)
        page(
          PATHS.candidato.eventos,
          'Ferias y eventos',
          () => import('@/features/eventos/EventosPage'),
        ),
      ]),

      // ---------------- Empresa ----------------
      roleArea('empresa', PATHS.empresa.inicio, [
        // Parte 4 – Cristopher
        indexPage(
          'Inicio y verificación',
          () => import('@/features/empresa-registro/EstadoVerificacionPage'),
        ),
        page(
          PATHS.empresa.perfil,
          'Perfil de empresa',
          () => import('@/features/empresa-perfil/PerfilEmpresaPage'),
        ),
        // Parte 6 – Marcos
        page(
          PATHS.empresa.vacantes,
          'Mis vacantes',
          () => import('@/features/vacantes-empresa/MisVacantesPage'),
        ),
        page(
          PATHS.empresa.nuevaVacante,
          'Publicar vacante',
          () => import('@/features/vacantes-empresa/PublicarVacantePage'),
        ),
        page(
          PATHS.empresa.postulantes,
          'Postulantes (ATS)',
          () => import('@/features/vacantes-empresa/PostulantesPage'),
        ),
      ]),

      // ---------------- Administrador ----------------
      roleArea('admin', PATHS.admin.inicio, [
        // Parte 8 – Stalin
        indexPage('Tablero', () => import('@/features/admin/TableroPage')),
        page(
          PATHS.admin.reportes,
          'Reportes por carrera',
          () => import('@/features/admin/TableroPage'),
        ),
        page(
          PATHS.admin.empresas,
          'Verificar empresas',
          () => import('@/features/admin/VerificarEmpresasPage'),
        ),
        page(
          PATHS.admin.vacantes,
          'Moderar vacantes',
          () => import('@/features/admin/ModeracionPage'),
        ),
      ]),
    ],
  },
]

/** HashRouter: GitHub Pages no reescribe rutas, así que recargar /#/candidato nunca da 404. */
export const router = createHashRouter(routes)
