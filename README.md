# kauro-seguros-web

Aplicación frontend web de Kauro Seguros (`v1.0.0`) desarrollada con React, TypeScript y Vite.

## Últimos cambios

### 2026-12-24 — `6-featauth-crear-página-de-inicio-de-sesión` (página de inicio de sesión y pruebas con Vitest — #6, #3)

- **Página de inicio de sesión y vistas (`#6`):** implementada `LoginPage.tsx` (validaciones en cliente con `loginValidation.ts`, alternancia de visibilidad de contraseña, opción `"Recordarme"`, estado de carga con bloqueo de envíos duplicados y errores accesibles), junto con las vistas provisionales `DashboardPage.tsx` y `ForgotPasswordPage.tsx` (flujo completo de recuperación pendiente en `#7`).
- **Autenticación mock, sesión y rutas (`#6`):** añadidos los contratos `AuthService` / `AuthError` (`src/types/auth.ts`), el servicio simulado asíncrono (`src/services/authService.ts`), la persistencia `saveSession` / `loadSession` / `clearSession` (`src/services/sessionStorage.ts`) y el enrutamiento ligero (`src/hooks/useAppRoute.ts`) para `/login`, `/recuperar-contrasena` y `/dashboard` protegido.
- **Testing (`#3`):** integrados Vitest (`^5.1.2`), `jsdom` (`^31.3.0`), `@testing-library/react`, `@testing-library/jest-dom` y `@testing-library/user-event` en `vite.config.ts` y `src/test/setup.ts`, añadiendo los scripts `test` y `test:watch` en `package.json`.
- **Verificación:** 18 pruebas en verde (`loginValidation.test.ts`, `LoginPage.test.tsx`, `App.test.tsx`), `npm run lint` (`oxlint`, 0 warnings / 0 errors) y `npm run build` (`tsc -b && vite build`, correcto).

### 2026-12-24 — `v1.0.0` (inicialización del proyecto React + TypeScript + Vite — #1)

- **Versión inicial (`1.0.0`):** establecida la versión `1.0.0` del proyecto en `package.json` y `package-lock.json`.
- **Inicialización y estructura raíz:** creado el proyecto base frontend con React (`^19.3.1`), TypeScript (`~7.1.2`), Vite (`^8.4.5` con `@vitejs/plugin-react ^6.3.1`) y Oxlint (`^1.98.0`), ubicado en la raíz del repositorio (`package.json`, `vite.config.ts`, `index.html`, `src/`, `public/`).
- **Configuración Git:** actualizado `.gitignore` en la raíz con reglas para React/Vite/TypeScript (`node_modules`, `dist`, `dist-ssr`, `.env`, `*.tsbuildinfo`).
- **Calidad y compilación:** verificados en la raíz `npm run lint` (`oxlint`, 0 warnings / 0 errors) y `npm run build` (`tsc -b && vite build`, correcto).

## Stack tecnológico

| Tecnología | Versión | Uso |
| :--- | :--- | :--- |
| React / React DOM | `^19.3.1` | Librería de interfaz de usuario |
| TypeScript | `~7.1.2` | Tipado estático |
| Vite | `^8.4.5` | Servidor de desarrollo (HMR) y empaquetador |
| `@vitejs/plugin-react` | `^6.3.1` | Integración de React con Vite |
| Oxlint | `^1.98.0` | Linter / análisis estático |
| Vitest | `^5.1.2` | Runner de pruebas automatizadas |
| `jsdom` | `^31.3.0` | Entorno DOM para pruebas |
| `@testing-library/react` | `^16.3.3` | Utilidades de renderizado y consulta para React |
| `@testing-library/jest-dom` | `^8.0.0` | Matchers de aserciones sobre el DOM |
| `@testing-library/user-event` | `^14.6.15` | Simulación de interacciones de usuario |

## Requisitos previos

- **Node.js** (con soporte para módulos ES)
- **npm**

## Instalación y scripts

Instala las dependencias desde la raíz del repositorio:

```powershell
npm install
```

Scripts disponibles en `package.json`:

| Comando | Ejecuta | Descripción |
| :--- | :--- | :--- |
| `npm run dev` | `vite` | Inicia el servidor de desarrollo local con HMR |
| `npm run build` | `tsc -b && vite build` | Comprueba los tipos y genera el build de producción en `dist/` |
| `npm run lint` | `oxlint` | Ejecuta el análisis estático del código fuente |
| `npm run preview` | `vite preview` | Previsualiza en local el build generado en `dist/` |
| `npm test` | `vitest run` | Ejecuta la suite de pruebas una sola vez |
| `npm run test:watch` | `vitest` | Ejecuta Vitest en modo observador |

## Rutas y autenticación (mock)

El enrutamiento se gestiona con History API mediante `useAppRoute` (`src/hooks/useAppRoute.ts`), sin dependencias externas:

| Ruta | Vista | Acceso |
| :--- | :--- | :--- |
| `/login` | `LoginPage` | Pública (redirige a `/dashboard` si ya hay sesión) |
| `/recuperar-contrasena` | `ForgotPasswordPage` | Pública, vista provisional (flujo funcional en `#7`) |
| `/dashboard` | `DashboardPage` | Protegida (redirige a `/login` si no hay sesión) |

- **Contratos y servicio simulado:** `AuthService`, `AuthSession`, `AuthUser`, `LoginCredentials` y `AuthError` (`INVALID_CREDENTIALS`, `NETWORK_ERROR`) están definidos en `src/types/auth.ts`. La implementación mock (`createMockAuthService` / `authService`) reside en `src/services/authService.ts` y expone `DEMO_CREDENTIALS` únicamente para el entorno de demostración local.
- **Gestión de sesión:** `saveSession`, `loadSession` y `clearSession` (`src/services/sessionStorage.ts`) utilizan la clave `kauro.auth.session` en `localStorage` cuando `"Recordarme"` está activo o en `sessionStorage` para sesiones temporales.

## Estructura del proyecto

```text
kauro-seguros-web/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/
│   │   ├── hero.png
│   │   ├── react.svg
│   │   └── vite.svg
│   ├── features/
│   │   ├── auth/
│   │   │   ├── ForgotPasswordPage.tsx
│   │   │   ├── LoginPage.css
│   │   │   ├── LoginPage.test.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   ├── loginValidation.test.ts
│   │   │   └── loginValidation.ts
│   │   └── dashboard/
│   │       ├── DashboardPage.css
│   │       └── DashboardPage.tsx
│   ├── hooks/
│   │   └── useAppRoute.ts
│   ├── services/
│   │   ├── authService.ts
│   │   └── sessionStorage.ts
│   ├── test/
│   │   └── setup.ts
│   ├── types/
│   │   └── auth.ts
│   ├── App.css
│   ├── App.test.tsx
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .gitignore
├── .oxlintrc.json
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
└── vite.config.ts
```

## Calidad de código

- **Oxlint (`.oxlintrc.json`):** plugins `react`, `typescript` y `oxc`, con las reglas `react/rules-of-hooks` (`error`) y `react/only-export-components` (`warn`, `allowConstantExport: true`).
- **TypeScript (`tsconfig.app.json` y `tsconfig.node.json`):** comprobaciones estrictas habilitadas (`noEmit`, `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`).
- **Vitest + Testing Library (`vite.config.ts` y `src/test/setup.ts`):** entorno `jsdom`, matchers de `@testing-library/jest-dom/vitest` y limpieza automática con `cleanup()` en `afterEach`.
