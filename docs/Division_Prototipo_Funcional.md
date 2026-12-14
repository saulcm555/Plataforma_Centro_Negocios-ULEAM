# División del prototipo funcional – Plataforma Integral de Empleo y Centro de Negocios ULEAM

**IS-701 Diseño Centrado en el Usuario · 7.º A · 2026-2**
Entrega y sustentación: **miércoles 16/12/2026**. La etiqueta `v1.0` debe existir **antes de las 10:00**.
Fuente de diseño: Figma, archivo *Plataforma de Centro de Negocios – ULEAM*. Los códigos de pantalla (A1, B2, C5…) son los de la página **02 · Prototipo Desktop**, y M1–M4 los de **03 · Responsive 360 px**.

> Alcance de este documento: **solo el prototipo funcional** (código, README y despliegue). Los informes en PDF de `/docs` (entregables 2 a 7) quedan fuera por ahora.

---

## 1. Resumen de la división

| Parte | Responsable | Tema | Pantallas Figma | Peso aprox. |
|---|---|---|---|---|
| 1 | **Saul** | Base del proyecto, sistema de diseño, layouts, despliegue | A1, E2 + componentes y layouts | Alto (bloqueante) |
| 2 | **Lilibeth** | Datos simulados, sesión/roles y librería de validaciones | A4, A5 + capa de datos | Alto (bloqueante) |
| 3 | **Jair** | F1 – Registro de candidato y documentos legales | A2, A3, Términos, Privacidad | Medio |
| 4 | **Cristopher** | F2 – Registro de empresa y estado de verificación + Ferias | B1, B2, E1 | Medio |
| 5 | **Chostin** | F3 – Perfil por competencias y hoja de vida PDF | C1, C2, C3 | Medio |
| 6 | **Marcos** | F4 (empresa) – Publicar vacantes, mis vacantes y ATS | B3, Mis vacantes, B4 | Medio |
| 7 | **Jandry** | F4 (candidato) – Buscar, detalle con afinidad y postulación | C4, C5, C6, C7 | Medio |
| 8 | **Stalin** | F4 (administrador) – Tablero, verificación y moderación | D1, D2, D3 | Medio |

Saul y Lilibeth tienen las partes 1 y 2 según lo acordado. Las partes 3 a 8 se sortearon al azar entre Jair, Chostin, Marcos, Cristopher, Jandry y Stalin.

**Criterio de equidad:** cada integrante tiene **2 a 4 pantallas** y **al menos un formulario o una lógica de estados**. Las partes 1 y 2 tienen menos pantallas porque construyen la base que usan todos los demás.

**Cobertura de la rúbrica:**
- **F1:** partes 2 y 3.
- **F2:** partes 4 y 8. La regla de que la empresa no publica hasta estar Aprobada la comparten las partes 4, 6 y 8.
- **F3:** parte 5.
- **F4:** partes 6, 7 y 8.
- **Funcionalidad adicional:** ferias y eventos (parte 4) y afinidad con IA responsable (parte 7).
- **Las 8 o más reglas de validación** se reparten como indica la sección 4.

---

## 2. Decisiones técnicas (✅ stack confirmado: React + TypeScript + Vite)

| Tema | Propuesta | Motivo |
|---|---|---|
| Stack | **React + Vite + TypeScript** | Se publica como sitio estático; el tipado ayuda a que 8 personas trabajen sobre los mismos modelos |
| Rutas | **React Router con `HashRouter`** | GitHub Pages no reescribe rutas; con hash no hay errores 404 al recargar |
| Datos | **JSON semilla + `localStorage`** (sin backend) | Es la alternativa que recomienda la rúbrica; no expone claves y funciona desde cualquier equipo |
| Estilos | **CSS Modules + variables CSS** generadas desde los tokens de Figma | Mantiene la consistencia visual (criterio 5) sin depender de librerías |
| PDF | **jsPDF** (o `window.print()` con hoja de estilos de impresión como respaldo) | Para la hoja de vida estandarizada (F3) |
| Despliegue | **GitHub Pages con GitHub Actions** (o Vercel) | URL HTTPS pública conectada al repositorio |
| Repo | Público, rama `main` protegida, **una rama por parte** (`parte-3-registro-candidato`, etc.) y PR a `main` | Cada integrante necesita commits propios (criterio 1 y calificación individual) |

**Alternativas descartadas:**
- **HTML/JS sin framework:** con 8 personas aumentan los conflictos y el código duplicado.
- **Firebase o Supabase:** agregan riesgo de servicio inactivo o de claves expuestas, que la rúbrica penaliza.
### Estructura de carpetas

```
/
├─ src/
│  ├─ app/            # router, guardas por rol, providers            (Parte 1)
│  ├─ ui/             # componentes del sistema de diseño            (Parte 1)
│  ├─ layouts/        # PublicLayout, AppShell + Sidebar por rol     (Parte 1)
│  ├─ data/           # tipos, semillas JSON, repositorios           (Parte 2)
│  ├─ auth/           # sesión, login, logout, roles                 (Parte 2)
│  ├─ validation/     # reglas Anexo A.1 + pruebas                   (Parte 2)
│  └─ features/
│     ├─ publico/     # A1                                           (Parte 1)
│     ├─ registro/    # A2, A3, legales                              (Parte 3)
│     ├─ empresa-registro/  # B1, B2                                 (Parte 4)
│     ├─ eventos/     # E1                                           (Parte 4)
│     ├─ perfil/      # C1, C2, C3                                   (Parte 5)
│     ├─ vacantes-empresa/  # B3, Mis vacantes, B4                   (Parte 6)
│     ├─ vacantes-candidato/ # C4–C7                                 (Parte 7)
│     └─ admin/       # D1, D2, D3                                   (Parte 8)
├─ public/            # logo, favicon
├─ docs/              # (informes: fuera del alcance de esta división)
└─ README.md
```

---

## 3. Detalle por parte

### Parte 1 – Saul · Base del proyecto, sistema de diseño y despliegue

**Objetivo:** que el resto del equipo construya pantallas solo con componentes y layouts ya listos.

**Entregables:**
1. **Repositorio y configuración.** Repo público con Vite, React, TS, ESLint y Prettier. Ramas, plantilla de PR, y GitHub Actions para desplegar en Pages. Verificar que la URL HTTPS abra **el primer día**.
2. **Tokens.** Pasar los colores, tipografías (Montserrat y Open Sans), espaciados y radios de la página **01 · Sistema de diseño** a `src/ui/tokens.css`.
3. **Componentes en `src/ui/`** (con estados normal, hover, foco visible, deshabilitado y error):
   - Button (Primario, Secundario, Terciario, Peligro)
   - TextField y Select (etiqueta visible, ayuda y error junto al campo)
   - Checkbox y Radio
   - Badge y Chip
   - Alert
   - Avatar
   - Tabs
   - Stepper (formularios por pasos)
   - Modal (atrapa el foco y se cierra con `Esc`)
   - Toast
   - Tabla simple
   - FileInput (este solo muestra la interfaz; la validación de archivos la hace la Parte 2)
4. **Estados de interfaz (pantalla E2):** componentes `EmptyState`, `LoadingState` (skeleton), `ErrorState` y `SuccessState`. Todos los demás los reutilizan.
5. **Layouts:**
   - `PublicLayout`: Navbar público y Footer.
   - `AppShell`: Topbar y Sidebar según el rol (candidato, empresa o administrador), con el ítem activo marcado. En 360 px pasa a menú hamburguesa (ver M1–M4).
6. **Router.** Mapa de rutas con guardas por rol (usa `useSession()` de la Parte 2) y una página 404.
7. **Pantalla A1 – Inicio público:** hero, buscador que lleva a C4, vacantes destacadas, llamados a "Crear cuenta" y "Registrar mi empresa", y Footer.
8. **README (esqueleto):** nombre, descripción, URL, integrantes, tecnologías, ejecución local, declaración de uso de IA y la tabla de trazabilidad, que completa cada parte.
9. **Cierre.** Revisión final de PR, prueba en 2 navegadores y en móvil, y creación de la etiqueta `v1.0`.

**Rúbrica:** criterios 1 (repositorio y despliegue), 5 (diseño visual) y 8 (responsive desde 360 px y foco visible).

---

### Parte 2 – Lilibeth · Datos simulados, sesión y validaciones

**Objetivo:** un único punto de acceso a los datos y a las reglas, para que las pantallas no repitan lógica.

**Entregables:**
1. **Modelos tipados (`src/data/types.ts`):**
   - `Usuario` (rol: `candidato | empresa | admin`)
   - `Candidato` (tipo: `estudiante | graduado`; competencias; certificados)
   - `Empresa` (estado: `Pendiente | Aprobada | Rechazada`, fecha de envío, motivo de rechazo)
   - `Vacante` (estado: `Borrador | EnModeracion | Publicada | Rechazada | Cerrada`)
   - `Postulacion` (estado ATS: `Recibida | EnRevision | Entrevista | Seleccionada | Descartada | Retirada`)
   - `Evento` e `Inscripcion`
   - `Consentimiento` (texto, **versión** y fecha de aceptación)
2. **Semillas JSON con datos 100 % ficticios:** 3 usuarios de prueba por rol, unas 6 empresas (en los 3 estados), unas 12 vacantes, postulaciones de ejemplo y 3 ferias.
3. **Repositorios sobre `localStorage`.** Funciones `get`, `list`, `create`, `update` y `remove` por entidad, con un **retraso simulado** para que se vean los estados de carga. Incluir un botón "Restablecer datos de demostración" para la sustentación.
4. **Sesión:**
   - `useSession()` con `login`, `logout` y el usuario actual.
   - Contraseñas de prueba guardadas con hash simple (es solo una simulación) y aviso de que no son reales.
5. **Pantallas:**
   - **A5 – Iniciar sesión:** errores claros y opción de mostrar u ocultar la contraseña.
   - **A4 – Verificación de correo (simulada):** código de 6 dígitos, reenviar con espera de 60 s, y redirección según el rol.
   - **Cerrar sesión** desde el Topbar o Sidebar.
6. **Librería `src/validation/`** con las **10 reglas del Anexo A.1**. Cada regla devuelve un mensaje en español que explica cómo corregir:
   - `cedula` (10 dígitos + dígito verificador módulo 10)
   - `ruc` (13 dígitos, provincia válida, termina en 001)
   - `correo` (formato, minúsculas, máximo 120)
   - `celular` (10 dígitos que empiezan con 09)
   - `contrasena` (10 o más caracteres con mayúscula, minúscula, número y símbolo)
   - `fecha` (dd/mm/aaaa) y `rangoFechas` (inicio ≤ fin)
   - `monto` (positivo con 2 decimales)
   - `archivo` (PDF ≤ 5 MB; JPG o PNG ≤ 2 MB)
   - `url` (empieza con https://)
   - `consentimiento` (debe marcarse activamente)

   Incluir **pruebas unitarias** (Vitest) con casos válidos e inválidos, y un hook `useForm` para mostrar los errores junto al campo.
7. **README:** tabla de **usuarios y contraseñas de prueba por rol**.

**Rúbrica:** criterios 6 (validaciones y persistencia simulada), 9 (datos ficticios y consentimientos con versión) y F1 (inicio y cierre de sesión).

---

### Parte 3 – Jair · F1 Registro de candidato y documentos legales

**Pantallas:**
- **A2 – Crear cuenta: tipo de usuario.** Tarjetas seleccionables para Estudiante, Graduado y Empresa (esta última lleva a B1 de la Parte 4). Mostrar el aviso "Servicios básicos gratuitos para graduados" (regla del Modelo).
- **A3 – Registro de candidato** en un formulario por pasos (Stepper):
  1. Datos personales: nombres, **cédula**, fecha de nacimiento (**fecha**), **celular**.
  2. Cuenta: **correo**, **contraseña** con indicador de fortaleza, y confirmación.
  3. Consentimientos: términos y política de privacidad, **no premarcados**, con el número de versión visible.
- **Páginas legales:** "Términos y condiciones" y "Política de privacidad" simuladas según la LOPDP, con versión y fecha.

**Lógica:**
- Crear el usuario con estado "correo no verificado" y redirigir a A4 (Parte 2).
- Impedir cédulas o correos duplicados.
- Guardar el consentimiento con la versión del texto.

**Validaciones que conecta:** cédula, correo, celular, contraseña, fecha y consentimientos (**6 reglas**).

**Rúbrica:** criterios 2 (F1), 4 (formulario por pasos y prevención de errores), 6 y 9.

---

### Parte 4 – Cristopher · F2 Registro de empresa y verificación + Ferias y eventos

**Pantallas:**
- **B1 – Registro de empresa** por pasos:
  1. Datos: razón social, **RUC**, sector, **sitio web (URL)**, contacto (**correo** y **celular**).
  2. Documentos: RUC y nombramiento del representante (**PDF ≤ 5 MB**), logo (**JPG/PNG ≤ 2 MB**) con vista previa.
  3. Consentimiento y envío.
- **B2 – Estado de verificación** de la empresa:
  - **Pendiente:** muestra el plazo de "máximo 48 horas laborables" con la fecha estimada, y el botón "Publicar vacante" **bloqueado** con una explicación.
  - **Rechazada:** muestra el motivo y permite corregir y reenviar.
  - **Aprobada:** el botón se habilita y lleva a B3 (Parte 6).
- **E1 – Ferias y eventos (funcionalidad adicional):**
  - Listado con filtros.
  - Detalle e inscripción con confirmación y cupos.
  - "Mis inscripciones" con opción de cancelar.
  - Botón "Agregar a mi calendario" (descarga un archivo .ics).

**Lógica:** la regla de que **la empresa no publica hasta estar Aprobada** se implementa aquí como una función `puedePublicar(empresa)`. Las Partes 6 y 8 la reutilizan.

**Validaciones que conecta:** RUC, URL, archivos, correo y celular.

**Rúbrica:** criterios 2 (F2, regla del Modelo y funcionalidad adicional), 4 y 6.

---

### Parte 5 – Chostin · F3 Perfil del candidato y hoja de vida PDF

**Pantallas:**
- **C1 – Inicio del candidato:**
  - Porcentaje de perfil completo, con un llamado a completarlo.
  - Resumen de postulaciones (lee los datos de la Parte 7).
  - Próximas ferias (lee los datos de la Parte 4).
  - Estado vacío para un candidato nuevo.
- **C2 – Perfil por competencias:**
  - Datos académicos (carrera, estudiante o graduado).
  - Competencias con nivel (básico, intermedio, avanzado) y evidencia.
  - Experiencia con **rango de fechas**.
  - Carga de **certificados en PDF ≤ 5 MB**, con listado y opción de eliminar.
  - Guardado con confirmación.
- **C3 – Hoja de vida estandarizada:**
  - Vista previa con formato ULEAM.
  - **Descargar PDF** generado con jsPDF.
  - Aviso si faltan secciones obligatorias.

**Validaciones que conecta:** fechas y rango de fechas, y archivos.

**Rúbrica:** criterios 2 (F3), 6 y 8. La hoja de vida debe tener texto legible y no ser una imagen.

---

### Parte 6 – Marcos · F4 lado empresa: vacantes y ATS

**Pantallas:**
- **B3 – Publicar vacante** por pasos:
  1. Datos: título, área, modalidad, ubicación.
  2. Requisitos: competencias requeridas, que la Parte 7 usa para calcular la afinidad.
  3. Condiciones: **salario** (monto) y **fechas** de publicación y cierre.

  Se envía a moderación con el estado "En moderación". Si `puedePublicar()` devuelve falso, se muestra el bloqueo.
- **Mis vacantes:** tabla con su estado (En moderación, Publicada, Rechazada, Cerrada), acciones de editar o cerrar, y estado vacío.
- **B4 – Postulantes (ATS básico):**
  - Tablero por columnas según el estado de la postulación.
  - Cambio de estado con confirmación; al descartar se pide un motivo.
  - Ver la hoja de vida del postulante (reutiliza el componente de C3).
  - Exportar la lista.

**Validaciones que conecta:** montos, rango de fechas y requisitos obligatorios.

**Rúbrica:** criterios 2 (F4) y 6 (estados del ATS resueltos).

---

### Parte 7 – Jandry · F4 lado candidato: búsqueda y postulación

**Pantallas:**
- **C4 – Buscar vacantes:**
  - Búsqueda por texto.
  - Filtros: área, modalidad, ubicación, rango salarial y tipo (empleo o pasantía).
  - Orden, paginación o "cargar más".
  - Estado vacío con "limpiar filtros" y estado de carga.
  - En 360 px los filtros van en una hoja inferior (M2).
- **C5 – Detalle de vacante con afinidad explicada** (IA responsable, §10.5):
  - Porcentaje de coincidencia **calculado solo con competencias y requisitos**, nunca con atributos protegidos.
  - Desglose de las competencias que cumple y las que le faltan.
  - Aviso visible: "Es una ayuda orientativa; la decisión la toma una persona".
- **C6 – Confirmar postulación (modal):**
  - Muestra la hoja de vida que se enviará y un consentimiento para compartir datos.
  - Impide postular dos veces a la misma vacante.
- **C7 – Mis postulaciones:**
  - Línea de tiempo del estado (sincronizada con el ATS de la Parte 6).
  - Opción de retirar la postulación con confirmación, y estado vacío.

**Validaciones que conecta:** consentimiento al postular y rango salarial en los filtros.

**Rúbrica:** criterios 2 (F4), 4 (búsqueda, filtros y confirmaciones) y 9 (IA responsable).

---

### Parte 8 – Stalin · F4 lado administrador: tablero, verificación y moderación

**Pantallas:**
- **D1 – Tablero de indicadores:**
  - Tarjetas: empresas pendientes, vacantes activas, postulaciones y porcentaje de empresas verificadas en 48 h o menos.
  - Gráfico simple, por ejemplo postulaciones por carrera, con tabla alternativa para accesibilidad.
  - Filtro por período.
- **D2 – Verificación de empresas:**
  - Cola de solicitudes con un **contador de 48 horas laborables** (SOP, fase 4).
  - Lista de chequeo de documentos.
  - Botones **Aprobar**, **Rechazar** (motivo obligatorio) y **Devolver para cambios**.
  - El cambio se refleja en B2 (Parte 4).
- **D3 – Moderación de vacantes:**
  - Cola de vacantes "En moderación".
  - Aprobar (pasa a Publicada y aparece en C4) o rechazar con motivo.
  - Marcar contenido inapropiado.

**Rúbrica:** criterios 2 (los 3 roles operando y reglas del Modelo) y 6.

---

## 4. Reparto de las reglas de validación (Anexo A.1)

| Regla | Implementa (lógica y pruebas) | Usa en formulario |
|---|---|---|
| Cédula módulo 10 | Parte 2 | Parte 3 (A3) |
| RUC 13 dígitos | Parte 2 | Parte 4 (B1) |
| Correo (minúsculas, ≤ 120) | Parte 2 | Partes 2 (A5), 3 y 4 |
| Celular 09 + 10 dígitos | Parte 2 | Partes 3 y 4 |
| Contraseña segura | Parte 2 | Parte 3 |
| Fechas y coherencia | Parte 2 | Partes 3, 5 y 6 |
| Montos con 2 decimales | Parte 2 | Partes 6 y 7 |
| Archivos PDF/JPG/PNG | Parte 2 | Partes 4 y 5 |
| URL https:// | Parte 2 | Parte 4 |
| Consentimientos no premarcados | Parte 2 | Partes 3, 4 y 7 |

Son **10 de 10** reglas; la rúbrica exige al menos 8.

---

## 5. Contratos entre partes (para no bloquearse)

| Quién entrega | Qué | A quién | Fecha límite |
|---|---|---|---|
| Parte 1 | Repositorio, tokens, Button, TextField, Modal, AppShell y router | Todos | **14/12, 12:00** |
| Parte 2 | `types.ts`, semillas, repositorios, `useSession`, `validation/` | Todos | **14/12, 12:00** |
| Parte 4 | `puedePublicar(empresa)` | Partes 6 y 8 | 14/12, 20:00 |
| Parte 5 | Componente `HojaDeVida` reutilizable | Partes 6 y 7 | 15/12, 12:00 |
| Parte 6 | Competencias requeridas en `Vacante` y cambio de estado del ATS | Parte 7 | 15/12, 12:00 |

Mientras llegan las Partes 1 y 2, cada integrante puede avanzar con el maquetado usando datos de ejemplo locales y luego cambiarlos por los repositorios compartidos.

## 6. Cronograma sugerido (quedan unos 2,5 días)

| Momento | Hito |
|---|---|
| 13/12 noche | Saul crea el repo (React + TS + Vite) e invita a todos; cada uno crea su rama |
| 14/12, 12:00 | Base lista (Partes 1 y 2) y fusionada en `main` |
| 14/12 tarde y noche | Pantallas de cada parte; primer PR parcial de cada integrante |
| 15/12, 18:00 | **Congelamiento de funciones:** todas las partes en `main` |
| 15/12 noche | Prueba integral de los 4 flujos con los 3 roles, revisión en 360 px y Lighthouse rápido; solo correcciones |
| 16/12, 09:00 | Saul crea la etiqueta `v1.0`; prueba desde otro equipo y desde el celular |

## 7. Definición de "terminado" (aplica a cada parte)

- [ ] Funciona de extremo a extremo con los datos de la Parte 2, sin errores en consola.
- [ ] Respeta el diseño de Figma y usa solo componentes de `src/ui/`, sin colores sueltos.
- [ ] Muestra estados de **carga, vacío, error y éxito** donde corresponde.
- [ ] Errores en español **junto al campo**, explicando cómo corregir.
- [ ] Se usa con teclado, el foco es visible, los campos tienen etiquetas y los objetivos miden 24 × 24 px o más.
- [ ] Sin desplazamiento horizontal a **360 px**.
- [ ] Solo datos ficticios.
- [ ] **Commits propios** con mensajes descriptivos (por ejemplo `feat(registro): valida cédula con módulo 10`).
- [ ] La fila de su flujo agregada a la **tabla de trazabilidad** del README.
- [ ] Cada integrante puede explicar su parte en la sustentación (hay preguntas individuales).
