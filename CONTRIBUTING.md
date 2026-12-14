# Guía para el equipo

Reglas cortas para que 8 personas trabajen en paralelo sin pisarse y sin bajar la calidad.

## 1. Flujo de trabajo con Git

1. Actualiza `main`: `git checkout main && git pull`.
2. Crea tu rama: `git checkout -b parte-<n>-<tema>` (por ejemplo `parte-3-registro-candidato`).
3. Haz commits pequeños **con tu propia cuenta**; la nota individual depende de ellos.
4. Antes de subir, ejecuta `npm run check`.
5. Abre un Pull Request a `main` usando la plantilla. La CI debe pasar antes de unirlo.

**Mensajes de commit** ([Conventional Commits](https://www.conventionalcommits.org/es/)):

```
feat(registro): valida cédula con dígito verificador módulo 10
fix(ats): evita mover una postulación retirada
style(ui): ajusta el foco del botón secundario
test(validation): casos inválidos de RUC
docs(readme): agrega usuarios de prueba
```

## 2. Dónde va cada cosa

| Necesito… | Lugar |
|---|---|
| Implementar mi pantalla | **Solo** mi archivo en `src/features/<área>/<Pantalla>Page.tsx`. El router ya lo carga |
| Un botón, campo, modal, estado vacío… | `import { Button, TextField, EmptyState } from '@/ui'` |
| Una ruta | `import { PATHS } from '@/app/paths'`: nunca escribas `'/candidato/...'` a mano |
| El usuario actual o cerrar sesión | `const { user } = useSession()` desde `@/auth` |
| Un mensaje de confirmación | `const { showToast } = useToast()` |
| Formatear dinero, fechas o iniciales | `@/lib/format` |
| Leer o guardar datos | Repositorios de `@/data` (`vacantesRepo.list()`, `update`…) y `useDatos` para carga/error |
| Validar un formulario | `import { validar, useForm } from '@/validation'` (errores junto al campo) |
| Un componente que solo usa mi pantalla | Dentro de mi carpeta `src/features/<área>/` |
| Un componente que usarán otros | Coordinar con Saul (Parte 1) y agregarlo a `src/ui` |

**No edites** archivos de otra parte sin avisar. Si necesitas algo de otra persona, revisa los contratos en `docs/Division_Prototipo_Funcional.md` (sección 5).

## 3. Reglas de calidad

- **TypeScript estricto:** no uses `any` (el lint lo bloquea). Tipa las props y los datos.
- **Estilos:** cada pantalla tiene su `*.module.css` y usa **solo** variables de `src/styles/tokens.css`, nunca colores hexadecimales sueltos. Diseña mobile-first: primero 360 px y luego `@media (min-width: 768px)` / `1024px`.
- **Accesibilidad:**
  - Un solo `<h1>` por pantalla (usa `PageHeader`) y títulos en orden.
  - Cada campo con etiqueta visible.
  - Acciones que hacen algo → `<Button>`; acciones que navegan → `<ButtonLink>` o `<Link>`.
  - Íconos decorativos con `aria-hidden`; íconos solos con `aria-label`.
- **Estados:** toda pantalla con datos resuelve **carga** (`LoadingState`), **vacío** (`EmptyState` con acción), **error** (`ErrorState` con "Reintentar") y **éxito** (`useToast` o `SuccessState`). Referencia: `/guia/estados`.
- **Formularios:**
  - Valida al salir del campo y al enviar.
  - Muestra el error **junto al campo** (prop `error`) explicando cómo corregir.
  - Al enviar con errores, lleva el foco al primer campo inválido.
  - Deshabilita el botón de enviar mientras se procesa (prop `loading`).
- **Consentimientos:** nunca premarcados; guarda la versión del texto aceptado.
- **Datos:** solo ficticios. Nunca datos reales de estudiantes ni empresas, ni claves en el repositorio.
- **Pruebas:** si escribes lógica (validaciones, cálculos, cambios de estado), agrega un `*.test.ts` junto al archivo.

## 4. Antes de decir "terminé"

- [ ] `npm run check` y `npm run build` pasan.
- [ ] Probé mi flujo de extremo a extremo con el rol correspondiente.
- [ ] Revisé la pantalla a **360 px** (DevTools → modo dispositivo) sin desplazamiento horizontal.
- [ ] La recorrí solo con teclado (Tab, Shift+Tab, Enter, Esc).
- [ ] Agregué mi fila a la tabla de trazabilidad del README.
