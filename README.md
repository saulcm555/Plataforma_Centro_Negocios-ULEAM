# Plataforma Integral de Empleo y Centro de Negocios ULEAM

Prototipo funcional web de la **Plataforma Integral de Empleo y Centro de Negocios** de la Universidad Laica Eloy Alfaro de Manabí, desarrollado para **IS-701 Diseño Centrado en el Usuario** (7.º nivel, paralelo A, período 2026-2).

El prototipo cubre la **Etapa 1 – Núcleo de empleo** del Modelo de Gestión. Tiene tres roles: candidato (estudiante o graduado), empresa y administrador. Funciona solo con un navegador: no requiere instalar nada ni usar cuentas del equipo, y todos los datos son **ficticios**.

- **Prototipo desplegado:** `https://<usuario>.github.io/<repositorio>/` ← _reemplazar tras el primer despliegue_
- **Diseño en Figma (evidencia de la fase de diseño):** archivo _Plataforma de Centro de Negocios – ULEAM_
- **División del trabajo:** [docs/Division_Prototipo_Funcional.md](docs/Division_Prototipo_Funcional.md)

---

## Integrantes

| Parte | Integrante | Responsabilidad |
|---|---|---|
| 1 | Saul | Base del proyecto, sistema de diseño, layouts, router y despliegue (A1, E2) |
| 2 | Lilibeth | Datos simulados, sesión y validaciones (A4, A5) |
| 3 | Jair | F1: registro de candidato y documentos legales (A2, A3) |
| 4 | Cristopher | F2: registro y verificación de empresa; ferias y eventos (B1, B2, E1) |
| 5 | Chostin | F3: perfil por competencias y hoja de vida en PDF (C1, C2, C3) |
| 6 | Marcos | F4 empresa: publicar vacantes, mis vacantes y ATS (B3, B4) |
| 7 | Jandry | F4 candidato: búsqueda, afinidad y postulación (C4–C7) |
| 8 | Stalin | F4 administrador: tablero, verificación y moderación (D1–D3) |

_Completar con nombres y apellidos._

## Usuarios de prueba por rol

> **Temporal:** mientras la Parte 2 implementa el inicio de sesión real, en `/ingresar` hay un **acceso de demostración** con un botón por rol. Al terminar la Parte 2, esta tabla debe tener correo y contraseña de prueba para cada rol.

| Rol | Correo de prueba | Contraseña de prueba |
|---|---|---|
| Candidato | _pendiente (Parte 2)_ | _pendiente_ |
| Empresa (Aprobada) | _pendiente (Parte 2)_ | _pendiente_ |
| Empresa (Pendiente) | _pendiente (Parte 2)_ | _pendiente_ |
| Administrador | _pendiente (Parte 2)_ | _pendiente_ |

## Tecnologías

- **React 19 + TypeScript (estricto) + Vite**: SPA estática.
- **React Router (HashRouter)**: rutas compatibles con GitHub Pages; recargar una página nunca da error 404.
- **CSS Modules + variables CSS**: los tokens vienen del sistema de diseño de Figma.
- **lucide-react**: íconos. **Montserrat y Open Sans**: fuentes alojadas en el propio sitio con `@fontsource`.
- **localStorage + datos semilla JSON**: persistencia simulada, sin backend ni claves expuestas.
- **Vitest + Testing Library**: pruebas. **oxlint** (con reglas de accesibilidad `jsx-a11y`) y **Prettier**: calidad de código.
- **GitHub Actions + GitHub Pages**: despliegue automático con HTTPS.

## Ejecutar localmente

Requisitos: **Node.js 20.19 o superior** (recomendado 24, ver `.nvmrc`) y npm.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Verifica tipos y genera el sitio estático en `dist/` |
| `npm run preview` | Sirve `dist/` para probar el build |
| `npm run check` | Ejecuta tipos, lint, formato y pruebas (lo mismo que la CI) |
| `npm run test:watch` | Pruebas en modo observación |
| `npm run lint:fix` / `npm run format` | Corrige el lint y el formato automáticamente |

## Despliegue (GitHub Pages)

1. Crear un repositorio **público** en GitHub y subir el código a la rama `main`.
2. En el repositorio, ir a **Settings → Pages → Build and deployment → Source** y elegir **GitHub Actions**.
3. Cada push a `main` ejecuta `.github/workflows/deploy.yml`, que corre `npm run check`, construye y publica. La URL aparece en la pestaña **Actions** (job _Desplegar_) y en **Settings → Pages**.
4. Copiar esa URL al inicio de este README.

El sitio usa `base: './'` y HashRouter, así que funciona con cualquier nombre de repositorio sin cambiar la configuración. Los Pull Requests a `main` se validan con `.github/workflows/ci.yml`.

**Entrega:** crear la etiqueta `v1.0` antes de las 10:00 del 16/12/2026 (`git tag v1.0 && git push origin v1.0`).

## Estructura

```
src/
├─ app/          # router, rutas (paths.ts), navegación por rol, registro de pantallas, páginas de error
├─ auth/         # contrato de sesión, SessionProvider, guardas por rol (RequireRole)
├─ layouts/      # PublicLayout (navbar + footer) y AppShell (sidebar + topbar por rol)
├─ ui/           # sistema de diseño: Button, TextField, Modal, Tabs, Stepper, Toast, estados…
├─ lib/          # utilidades puras: formato de moneda/fecha, almacenamiento seguro
├─ styles/       # tokens.css (fuente única de colores, tipografía y espaciado) y global.css
└─ features/     # una carpeta por área; cada integrante trabaja en la suya
docs/            # informes en PDF y evidencias (/docs/evidencias)
```

## Tabla de trazabilidad

| Flujo | Pantallas | Ruta | Módulo del Modelo / SOP / Anexo | Parte |
|---|---|---|---|---|
| Base | A1 Inicio público | `/` | Portal público | 1 |
| Base | E2 Estados de interfaz | `/guia/estados` | Patrones de retroalimentación (criterio 4) | 1 |
| F1 Registro y acceso | A2, A3, A4, A5 y páginas legales | `/registro`, `/registro/candidato`, `/verificar-correo`, `/ingresar`, `/terminos`, `/privacidad` | Anexo A.2; módulo Usuarios, roles y permisos | 2, 3 |
| F2 Empresa y verificación | B1, B2, D2 | `/registro/empresa`, `/empresa`, `/admin/empresas` | Anexo A.3; SOP fase 4 (máximo 48 h laborables) | 4, 8 |
| F3 Perfil y hoja de vida | C1, C2, C3 | `/candidato`, `/candidato/perfil`, `/candidato/hoja-de-vida` | Módulo Perfiles de candidatos; §10.2 | 5 |
| F4 Vacantes y ATS | B3, B4, C4–C7, D1, D3 | `/empresa/vacantes*`, `/empresa/postulantes`, `/candidato/vacantes*`, `/candidato/postulaciones`, `/admin`, `/admin/vacantes` | Módulos Vacantes y pasantías, Postulaciones y ATS, Administración y reportes; §10.3 | 6, 7, 8 |
| Adicional | E1 Ferias y eventos; afinidad con IA responsable (C5) | `/candidato/eventos`, `/candidato/vacantes/:id` | Etapas 2–4; §10.5 IA responsable | 4, 7 |

_Cada integrante completa o ajusta su fila al terminar su parte._

## Accesibilidad (WCAG 2.2) incluida en la base

Estas medidas ya vienen en la base del proyecto:

- **Navegación y foco:**
  - Enlace "Saltar al contenido principal" y un único `<main>` por página.
  - Título del documento distinto en cada ruta.
  - Al cambiar de pantalla, el foco pasa al contenido principal.
  - Foco visible y consistente en todos los controles. Objetivos táctiles de 44 px o más.
- **Formularios:** etiquetas visibles; ayuda y error enlazados con `aria-describedby` y `aria-invalid`.
- **Componentes:**
  - El modal usa `<dialog>`: atrapa el foco y se cierra con Esc.
  - Las pestañas se recorren con flechas, Inicio y Fin.
  - Los mensajes breves (toast) se anuncian en una región viva (`aria-live`).
- **Color y movimiento:**
  - Contraste de texto de 4.5:1 o más, verificado en los tokens.
  - Los estados no dependen solo del color.
  - Se respeta `prefers-reduced-motion`.
- **Responsive:** diseño desde 360 px; en móvil y tablet el menú lateral pasa a ser un panel desplegable.

## Declaración de uso de herramientas de IA

Durante el desarrollo se usó **Claude (Anthropic) mediante Claude Code** como asistente. Generó la estructura base del proyecto (configuración, sistema de diseño, layouts, router, despliegue y pruebas) y apoyó el prototipo en Figma. El equipo revisó el código generado, lo adaptó y es responsable de él, y puede explicar cada parte en la sustentación. _Cada integrante debe agregar aquí cómo usó IA en su parte, si la usó._

## Datos y privacidad

Todos los nombres, cédulas, RUC, empresas y vacantes son **ficticios**. El prototipo no envía datos a ningún servidor: todo queda en el `localStorage` del navegador.
