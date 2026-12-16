# Plataforma Integral de Empleo y Centro de Negocios ULEAM

Prototipo funcional web de la **Plataforma Integral de Empleo y Centro de Negocios** de la Universidad Laica Eloy Alfaro de Manabí, desarrollado para **IS-701 Diseño Centrado en el Usuario** (7.º nivel, paralelo A, período 2026-2).

El prototipo cubre la **Etapa 1 – Núcleo de empleo** del Modelo de Gestión. Tiene tres roles: candidato (estudiante o graduado), empresa y administrador. Funciona solo con un navegador: no requiere instalar nada ni usar cuentas del equipo, y todos los datos son **ficticios**.

- **Prototipo desplegado:** https://centronegocios-uleam-prototipo.vercel.app/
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

Todas las cuentas son **ficticias** y usan la misma contraseña de prueba: **`Demo#2026uleam`**. No es una contraseña real: en el navegador solo se guarda un _hash_ simulado. En `/ingresar` hay un recuadro "Cuentas de prueba" con un botón **Usar** que completa el formulario.

| Rol | Correo de prueba | Para probar |
|---|---|---|
| Candidato (estudiante) | `candidato@demo.ec` | Perfil completo, 3 postulaciones e inscripciones a ferias |
| Candidato (graduado) | `graduado@demo.ec` | Postulaciones en varios estados del ATS |
| Candidato (estudiante) | `estudiante@demo.ec` | Perfil vacío (estados vacíos de C1/C2) |
| Candidato (correo sin verificar) | `nuevo@demo.ec` | Al ingresar pasa a A4; código de prueba **`123456`** |
| Empresa (Aprobada) | `empresa@demo.ec` | Publicar vacantes y ATS (también `atunera@demo.ec`, `brisa@demo.ec`) |
| Empresa (Pendiente) | `pendiente@demo.ec` | Publicación bloqueada hasta la verificación (también `agroexport@demo.ec`) |
| Empresa (Rechazada) | `rechazada@demo.ec` | Motivo del rechazo y reenvío |
| Administrador | `admin@demo.ec` | Tablero, verificación y moderación (también `verificador@demo.ec`, `moderador@demo.ec`) |

**Reglas simuladas de acceso:** tras **5 intentos fallidos** el correo se bloquea **15 minutos**; "Recordar este dispositivo" mantiene la sesión al cerrar el navegador (si no se marca, dura solo en la pestaña); la verificación de correo usa el código fijo `123456` y permite reenviar cada 60 s.

**Restablecer datos de demostración:** el botón al final del recuadro "Cuentas de prueba" (en `/ingresar`) borra lo creado durante la prueba (cuentas, vacantes, postulaciones…) y los bloqueos, y vuelve a cargar los datos semilla.

## Tecnologías

- **React 19 + TypeScript (estricto) + Vite**: SPA estática.
- **React Router (HashRouter)**: rutas compatibles con cualquier hosting estático; recargar una página nunca da error 404.
- **CSS Modules + variables CSS**: los tokens vienen del sistema de diseño de Figma.
- **lucide-react**: íconos. **Montserrat y Open Sans**: fuentes alojadas en el propio sitio con `@fontsource`.
- **localStorage + datos semilla JSON**: persistencia simulada, sin backend ni claves expuestas.
- **jsPDF**: hoja de vida en PDF con texto seleccionable; se descarga solo al generar el documento.
- **Vitest + Testing Library**: pruebas. **oxlint** (con reglas de accesibilidad `jsx-a11y`) y **Prettier**: calidad de código.
- **Vercel**: despliegue automático con HTTPS. **GitHub Actions**: verificación de calidad (CI).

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

## Despliegue (Vercel)

1. El repositorio está conectado a **Vercel**: cada push a `main` publica automáticamente en https://centronegocios-uleam-prototipo.vercel.app/ y cada Pull Request recibe una URL de vista previa.
2. Configuración del proyecto en Vercel: _Framework_ **Vite**, _Build command_ `npm run build`, _Output directory_ `dist`.
3. Cada push y Pull Request a `main` ejecuta `.github/workflows/ci.yml` (tipos, lint, formato, pruebas y build).

El sitio usa `base: './'` y HashRouter, así que no necesita reglas de reescritura y funciona en cualquier hosting estático.

**Entrega:** crear la etiqueta `v1.0` antes de las 10:00 del 16/12/2026 (`git tag v1.0 && git push origin v1.0`).

## Estructura

```
src/
├─ app/          # router, rutas (paths.ts), navegación por rol, registro de pantallas, páginas de error
├─ auth/         # sesión (useSession: login/logout), autenticación simulada, guardas por rol
├─ data/         # tipos, semillas JSON, repositorios sobre localStorage y useDatos (Parte 2)
├─ validation/   # 10 reglas del Anexo A.1 + useForm (errores junto al campo) (Parte 2)
├─ layouts/      # PublicLayout (navbar + footer) y AppShell (sidebar + topbar por rol)
├─ ui/           # sistema de diseño: Button, TextField, Modal, Tabs, Stepper, Toast, estados…
├─ lib/          # utilidades puras: formato de moneda/fecha, almacenamiento seguro
├─ styles/       # tokens.css (fuente única de colores, tipografía y espaciado) y global.css
└─ features/     # una carpeta por área; cada integrante trabaja en la suya
docs/            # informes en PDF y evidencias (/docs/evidencias)
```

## Datos, sesión y validaciones (cómo usarlos)

```tsx
import { useSession } from '@/auth'
import { vacantesRepo, useDatos, registrarConsentimiento } from '@/data'
import { validar, useForm } from '@/validation'

const { user, login, logout } = useSession()

// Lectura con estados de carga / error (retraso simulado de 400 ms)
const { estado, datos, error, recargar } = useDatos(
  () => vacantesRepo.list((v) => v.estado === 'Publicada'),
  [],
)

// Formulario con errores en español junto al campo
const form = useForm({
  valoresIniciales: { cedula: '', acepto: false },
  reglas: { cedula: validar.cedula, acepto: (v) => validar.consentimiento(v) },
})
// <TextField label="Cédula" {...form.campo('cedula')} />  <Checkbox {...form.casilla('acepto')} />
```

- **Repositorios** (`usuariosRepo`, `candidatosRepo`, `empresasRepo`, `vacantesRepo`, `postulacionesRepo`, `eventosRepo`, `inscripcionesRepo`, `consentimientosRepo`): `list`, `get`, `find`, `create`, `update` y `remove`, todos asíncronos.
- **Registro de cuentas (A3, B1):** `registrarUsuario({ nombre, correo, contrasena, rol })` de `@/auth` crea la cuenta sin verificar, rechaza correos duplicados y deja lista la verificación; luego navega a `PATHS.verificarCorreo`.
- **Consentimientos:** `CONSENTIMIENTOS_VIGENTES` tiene el texto y la versión; `registrarConsentimiento(usuarioId, tipo, referenciaId?)` los guarda con versión y fecha.
- **Reglas del Anexo A.1:** `cedula`, `ruc`, `correo`, `celular`, `contrasena` (+ `requisitosContrasena` / `fortalezaContrasena` para el indicador), `fecha`, `rangoFechas`, `monto`, `rangoMontos`, `archivo` (`'pdf'` ≤ 5 MB, `'imagen'` JPG/PNG ≤ 2 MB), `url` y `consentimiento`.

## Tabla de trazabilidad

| Flujo | Pantallas | Ruta | Módulo del Modelo / SOP / Anexo | Parte |
|---|---|---|---|---|
| Base | A1 Inicio público | `/` | Portal público | 1 |
| Base | E2 Estados de interfaz | `/guia/estados` | Patrones de retroalimentación (criterio 4) | 1 |
| F1 Registro de candidato | A2 Tipo de cuenta, A3 Datos personales, cuenta y consentimientos | `/registro`, `/registro/candidato`, `/terminos`, `/privacidad` | Anexos A.1 y A.2 · Usuarios, roles y permisos | 3 |
| F1 Verificación y acceso | A4 Verificar correo, A5 Iniciar sesión | `/verificar-correo`, `/ingresar` | Anexo A.2 · Usuarios, roles y permisos | 2 |
| F2 Empresa y verificación | B1, B2 | `/registro/empresa`, `/empresa` | Anexo A.3 y SOP fase 4 | 4 |
| F3 Perfil y hoja de vida | C1 Inicio del candidato, C2 Perfil por competencias y certificados, C3 Hoja de vida en PDF | `/candidato`, `/candidato/perfil`, `/candidato/hoja-de-vida` | Módulo Perfiles de candidatos; §10.2 | 5 |
| F4 Vacantes y ATS | B3, Mis vacantes, B4 | `/empresa/vacantes*`, `/empresa/postulantes` | Vacantes y pasantías, Postulaciones y ATS, §10.3 | 6 |
| F2 y F4 Administración | D1 Tablero y reportes por carrera, D2 Verificación de empresas, D3 Moderación de vacantes | `/admin`, `/admin/reportes`, `/admin/empresas`, `/admin/vacantes` | Administración y reportes, SOP fase 4 (48 h laborables), §10.3 | 8 |
| F4 Búsqueda y postulación del candidato | C4–C7, M2 y M4 | `/candidato/vacantes`, `/candidato/vacantes/:id`, `/candidato/postulaciones` | Vacantes y pasantías, Postulaciones y ATS; §10.3 y §10.5 | 7 |
| Adicional | E1 Ferias y eventos; afinidad con IA responsable (C5) | `/candidato/eventos`, `/candidato/vacantes/:id` | Etapas 2–4; §10.5 IA responsable | 4, 7 |

_Cada integrante completa o ajusta su fila al terminar su parte._

### Probar el registro de candidato (F1)

1. Abre `#/registro`, elige Estudiante o Graduado y pulsa **Continuar**. Empresa lleva a B1 (Parte 4).
2. Usa datos ficticios, por ejemplo Ana Ejemplo, cédula `1300000120`, fecha `13/10/2000` y celular `0990000000`. Selecciona una carrera o escribe una distinta en **Otra carrera**.
3. Prueba con `ana@demo.ec` y una contraseña de demostración como `Prueba#2026`. Si repites el registro, el formulario detectará la cédula o el correo que ya usaste.
4. Abre los documentos sin salir del formulario. Acepta los términos y autoriza el tratamiento de los datos de prueba. Las alertas de vacantes son opcionales. Cada aceptación guarda el texto, la versión y la fecha en el navegador.
5. Pulsa **Crear cuenta y verificar correo**. Escribe `123456` en A4 para activar la cuenta y llegar a C1. Si cierras la pestaña antes de verificar, inicia sesión con el mismo correo y contraseña para continuar.

Para ejecutar las pruebas de esta parte con Node 24, usa `npm test -- src/features/registro`.

### Probar el perfil y la hoja de vida (F3)

1. Ingresa con `estudiante@demo.ec` (perfil vacío). C1 muestra el perfil al 20 % y qué falta. Con `candidato@demo.ec` verás el perfil completo y la próxima entrevista. Usa el corazón para guardar una vacante.
2. Pulsa **Completar perfil**. En C2 llena los datos personales y la formación, y agrega competencias con su nivel y evidencia. La fotografía, el portafolio, el bachillerato, los idiomas y las preferencias son opcionales.
3. En **Experiencia**, prueba una fecha de fin anterior a la de inicio: el error aparece junto al campo.
4. En **Certificados**, sube un PDF de hasta 5 MB. Otro formato o un archivo más pesado se rechaza con una explicación.
5. Pulsa **Guardar cambios**. Si intentas salir sin guardar, la pantalla pide confirmación.
6. En C3 elige las secciones y el idioma, y pulsa **Descargar PDF**. El documento no incluye cédula ni fecha de nacimiento; la fotografía solo aparece si la marcas.

Elementos de Figma simulados por no tener servidor:

- El **código de verificación** es estable por persona, pero nadie lo comprueba.
- **Copiar enlace para compartir** copia la dirección, que solo abre en el mismo navegador y con la misma sesión.
- **Visible para empresas verificadas** guarda la elección (`visibleEmpresas`), pero las pantallas de empresa aún no la consultan.
- La fecha de la **próxima entrevista** se lee de la nota de la empresa, porque la postulación no tiene un campo de fecha.

El componente `HojaDeVida` (`@/features/perfil/HojaDeVida`) es reutilizable en B4 y C6: `<HojaDeVida candidato={candidato} correo={correo} />`.

### Probar la búsqueda y postulación (F4, Parte 7)

1. Ingresa con `estudiante@demo.ec`. En **Buscar vacantes** combina una palabra clave, área, modalidad, ubicación, salario o tipo. A 360 px, **Filtros** abre una hoja inferior. Para probar la validación, escribe un mínimo mayor que el máximo y pulsa **Aplicar filtros**.
2. Abre una vacante publicada con fechas vigentes. El detalle compara las competencias y los niveles requeridos con los del perfil. Una coincidencia de nivel da un punto, un nivel inferior da medio y una competencia ausente da cero. La afinidad es orientativa y no condiciona el envío.
3. Pulsa **Postularme**, abre **Ver CV**, marca el consentimiento y envía. El estado inicial es **Recibida**. La postulación guarda la versión del consentimiento y una copia de la hoja de vida mostrada. Probar de nuevo con la misma vacante lleva a **Ver mi postulación**.
4. En el mismo navegador entra con la empresa de la vacante (por ejemplo `empresa@demo.ec` para **Desarrollador/a Frontend Junior**). Abre **Postulantes (ATS)** y cambia el estado a **En revisión**. Vuelve al candidato y comprueba el movimiento en **Mis postulaciones**. Retira la postulación con confirmación y revisa el último movimiento en **Finalizadas**.
5. Guarda una vacante con el corazón y búscala en la pestaña **Guardadas**.

Para continuar D3, actualiza `vacantesRepo` con el estado `Publicada` y fechas vigentes al aprobar. C4 vuelve a consultar ese repositorio y lista la vacante si no está marcada como inapropiada. D1 puede contar las postulaciones desde `postulacionesRepo`, que comparte los estados y el historial con B4 y C7.

Ejecuta las pruebas del flujo con Node 24 usando `npm test -- src/features/vacantes-candidato`.

### Probar el panel de administración (F2 y F4, Parte 8)

1. Ingresa con `admin@demo.ec` y la contraseña de demostración de la tabla de usuarios. Usa el mismo navegador para cambiar de rol y conservar los datos.
2. En **Tablero** cambia el período y la carrera, abre **Ver tabla de datos** y descarga el reporte CSV. Las tarjetas superiores muestran la situación actual. El período filtra altas, aprobaciones y postulaciones. La carrera filtra las postulaciones y la inserción, calculada como la proporción de postulantes únicos con al menos una selección.
3. En **Verificar empresas** elige Logística Puerto Manta. Revisa los datos de los documentos simulados, selecciona **Devolver para cambios** e indica el motivo. Ingresa con `pendiente@demo.ec`, corrige y reenvía desde B2. Regresa al panel, marca las tres comprobaciones obligatorias y aprueba la empresa. Comprueba en B2 que ya puede publicar. El plazo vence a la misma hora dos días hábiles después del envío. El porcentaje de cumplimiento considera las empresas aprobadas en el período con fechas válidas.
4. En **Moderar vacantes** abre el detalle, marca contenido inapropiado y comprueba el bloqueo de la aprobación. Prueba a rechazar sin mensaje y después escribe el motivo. En **Mis vacantes** la empresa puede revisar la observación, editar y reenviar. La marca exige revisión manual antes de aprobar.
5. Aprueba una vacante vigente de una empresa verificada. Con `candidato@demo.ec` búscala en C4. Las vacantes con fecha de publicación futura aparecerán a partir de esa fecha.

Para ejecutar las pruebas de administración usa `npm test -- src/features/admin`.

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

En la Parte 3 se utilizó **Codex (OpenAI)** para comparar A2 y A3 con Figma, implementar el registro y los documentos simulados, escribir pruebas y revisar la navegación por teclado y la vista móvil.

En la Parte 5 se utilizó **Claude Code (Anthropic)** para llevar C1, C2 y C3 de Figma a código, generar el PDF, escribir pruebas y revisar las pantallas en escritorio y móvil.

En la Parte 7 se utilizó **Codex (OpenAI)** para trasladar C4–C7 de Figma, conectar el catálogo, la hoja de vida y el ATS, y verificar el flujo con datos ficticios.

## Datos y privacidad

Todos los nombres, cédulas, RUC, empresas y vacantes son **ficticios**. El prototipo no envía datos a ningún servidor: todo queda en el `localStorage` del navegador.
