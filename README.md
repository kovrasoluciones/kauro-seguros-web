# kauro-seguros-web

Aplicación frontend web de Kauro Seguros (`v1.1.0`) desarrollada con React, TypeScript y Vite.

## Últimos cambios

### 2026-12-29 — `v1.1.0` (release v1.1.0)

- **Incremento de versión (`package.json`, `package-lock.json`, `README.md`):** actualizada la versión de `1.0.0` a `1.1.0` tras completar el ciclo de autenticación con cookie `HttpOnly`, módulo de Seguridad, cliente HTTP endurecido, fallback SPA, refactors compartidos y reglas estrictas de promesas.
- **Historial de cambios (`CHANGELOG.md`):** creado changelog en formato Keep a Changelog consolidando las novedades de `v1.1.0` y el hito inicial `v1.0.0`.
- **Verificación de release:** `npm run lint` (`oxlint`, 134 reglas type-aware, 0 warnings / 0 errors en 48 ficheros), `npx tsc --noEmit` y `npx tsc -p tsconfig.app.json --noEmit --incremental false` (`0` errores), `npm test` (`18 passed (18)`, `193 passed (193)` en `26.75s`) y `npm run build` (`tsc -b && vite build`, `built in 312ms`, `dist/_redirects` verificado).

### 2026-12-29 — `35-refactorauth-evitar-condiciones-de-carrera-entre-refresh-y-logout-sincronizar-estado-en-memoria-y-estilizar-la-vista-de-restauración-de-sesión` (consistencia de sesión en memoria y vista de restauración — #35)

- **Estado en memoria unificado (`src/services/sessionStorage.ts`):** eliminada la variable paralela `inMemoryToken`; `inMemorySession` es la única fuente de verdad (`getAuthToken()` deriva de ella y `setAuthToken(null)` limpia ambos sin dejar tokens desincronizados ni huérfanos).
- **Guarda contra carrera `refresh` vs `logout` (`src/App.tsx`):** `setRefreshHandler` descarta el token renovado si la sesión cambió o se cerró durante la petición, y `setUnauthorizedHandler` solo muestra el aviso de sesión expirada cuando existía una sesión activa fuera de `logout`.
- **Vista de restauración estilizada (`src/App.css`, `src/App.tsx`):** sustituido el contenedor `.auth-shell` por `.session-restore-shell` / `.session-restore-card` centrado con spinner accesible (`.session-restore-spinner`, `aria-hidden="true"`, `role="status"`, `aria-busy="true"`).
- **Pruebas y verificación:** ampliados `sessionStorage.test.ts` (`setAuthToken(null)` y token huérfano) y `App.test.tsx` (carrera `refresh` vs `logout` y vista de carga); `npm test` (`18 passed (18)`, `193 passed (193)` en `26.29s`), `npm run lint` (`oxlint`, 134 reglas type-aware, 0 warnings / 0 errors en 48 ficheros), `npx tsc --noEmit` (sin errores) y `npm run build` (`tsc -b && vite build`, `built in 293ms`).

### 2026-12-29 — `32-refactorhttp-blindar-unauthorizedhandler-ajustar-fallback-401-genérico-y-añadir-aviso-de-sesión-expirada` (fallback 401 genérico, aviso de sesión expirada y helpers compartidos — #32)

- **Fallback `401` genérico y blindaje (`src/services/httpClient.ts`):** `getFallbackMessageForStatus` y `parseApiError` distinguen peticiones autenticadas (`isAuthenticatedRequest`) para devolver `'Tu sesión ha expirado o no estás autorizado. Vuelve a iniciar sesión.'` en lugar del mensaje de credenciales del login ante un `401` sin cuerpo JSON (manteniendo el `try/catch` en `notifyUnauthorized` ya añadido en `#17`).
- **Aviso de sesión expirada (`src/App.tsx`, `src/features/auth/LoginPage.tsx`):** `App.tsx` muestra el aviso informativo (`role="status"`, `.auth-info-box`) en `LoginPage` cuando la sesión expira tras un `401` o al fallar la restauración en recarga, y lo descarta al editar, enviar, iniciar/cerrar sesión o navegar a recuperación.
- **Helpers compartidos (`src/test/mockHttpClient.ts`, `src/hooks/useDeferredFocus.ts`):** extraído `createMockHttpClient` para `authService.test.ts`, `rolesService.test.ts` y `usersService.test.ts`, y el hook `useDeferredFocus` reutilizado por `LoginPage.tsx`, `CreateRoleForm.tsx` y `CreateUserForm.tsx`.
- **Pruebas y verificación:** añadido `src/hooks/useDeferredFocus.test.tsx` y nuevos casos en `httpClient.test.ts` (31 tests), `LoginPage.test.tsx` (18 tests) y `App.test.tsx` (20 tests); `npm test` (`18 passed (18)`, `192 passed (192)` en `26.55s`), `npm run lint` (`oxlint`, 134 reglas type-aware, 0 warnings / 0 errors en 48 ficheros), `npx tsc --noEmit` (sin errores) y `npm run build` (`tsc -b && vite build`, `built in 303ms`).

### 2026-12-29 — `30-choredeploy-preservar-cabeceras-de-seguridad-en-bloques-location-de-nginx-y-validar-undefined-en-pathname-de-urls-absolutas` (cabeceras Nginx y validación de pathname en URLs absolutas — #30)

- **Cabeceras de seguridad en Nginx (`deploy/nginx.conf`):** repetidas `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy` dentro de `location /assets/` y `location = /index.html` para que no se pierdan al declarar `add_header Cache-Control`.
- **Validación de `pathname` en URLs absolutas (`src/services/httpClient.ts`):** extraída `INVALID_LITERAL_PATH_SEGMENT` (`/(^|\/)(undefined|null)(\/|$)/`) y aplicada también a `parsed.pathname` en URLs `http://` y `https://`, lanzando `HttpError` con código `CONFIG_ERROR`.
- **Pruebas y verificación:** añadidos 3 casos `it.each` en `src/services/httpClient.test.ts` (29 tests en ese archivo); `npm test` (`17 passed (17)`, `188 passed (188)` en `26.46s`), `npm run lint` (`oxlint`, 134 reglas type-aware, 0 warnings / 0 errors en 45 ficheros), `npx tsc --noEmit` (sin errores) y `npm run build` (`tsc -b && vite build`, `built in 310ms`).

### 2026-12-29 — `28-refactorui-extraer-componente-compartido-passwordinput-y-helper-común-de-mapeo-de-errores-http` (componente PasswordInput y helper común de errores HTTP — #28)

- **Componente compartido `PasswordInput` (`src/components/PasswordInput.tsx`, `src/components/PasswordInput.css`):** extraído el campo de contraseña con alternancia accesible de visibilidad (`aria-pressed`, `aria-label`, `aria-invalid`, `aria-describedby`, `ref` forwarding y soporte controlado/no controlado), moviendo `.password-wrapper*` y `.password-toggle*` desde `src/styles/forms.css` y reutilizándolo en `LoginPage.tsx` y `CreateUserForm.tsx`.
- **Helper común de errores HTTP (`src/services/serviceErrorMapper.ts`):** centralizado el mapeo de `HttpError` (`400` con `violations`, `401`, `403`, `409`, `TIMEOUT`, `CONFIG_ERROR`, `NETWORK_ERROR` y `SERVER_ERROR`) en `mapDomainHttpError`, reutilizado por `rolesService.ts` y `usersService.ts` preservando exactamente sus códigos y mensajes.
- **Pruebas y verificación:** añadidos `src/components/PasswordInput.test.tsx` (3 tests) y `src/services/serviceErrorMapper.test.ts` (7 tests); `npm test` (`17 passed (17)`, `185 passed (185)` en `26.98s`), `npm run lint` (`oxlint`, 134 reglas type-aware, 0 warnings / 0 errors en 45 ficheros), `npx tsc --noEmit` (sin errores) y `npm run build` (`tsc -b && vite build`, `built in 379ms`, bundle CSS `15.10 kB` y JS `258.54 kB`).

### 2026-12-29 — `26-refactorseguridad-desacoplar-estilos-compartidos-de-appheader-y-formularios-y-reforzar-pruebas-de-navegación` (desacoplamiento CSS y pruebas de navegación — #26)

- **Estilos compartidos desacoplados (`src/components/AppHeader.css`, `src/styles/forms.css`):** extraídos los estilos del shell/encabezado privado desde `DashboardPage.css` a `AppHeader.css` (importado por `AppHeader.tsx`) y las primitivas de formulario (`.form-field`, `.input-error`, `.password-wrapper`, `.password-toggle`, `.field-error`, `.spinner`) desde `LoginPage.css` a `src/styles/forms.css` (importado explícitamente por `LoginPage`, `ForgotPasswordPage`, `SecurityPage`, `CreateRoleForm` y `CreateUserForm`).
- **Autocompletado de código de rol (`src/features/security/CreateRoleForm.tsx`):** añadido `autoComplete="off"` al campo `#role-code` y aserción correspondiente en `SecurityPage.test.tsx`.
- **Cobertura de navegación (`src/App.test.tsx`):** añadidas pruebas integradas de inicio de sesión explícito con `ROLBYADMIN`, navegación `popstate` (Atrás/Adelante entre `/dashboard` y `/seguridad`) y bloqueo de `popstate` hacia `/seguridad` sin rol autorizado y sin sesión.
- **Verificación:** `npm run lint` (`oxlint`, 134 reglas type-aware, 0 warnings / 0 errors en 41 ficheros), `npx tsc --noEmit` (sin errores), `npm test` (`15 passed (15)`, `175 passed (175)` en `27.82s`) y `npm run build` (`tsc -b && vite build`, `built in 365ms`).

### 2026-12-29 — `21-choresetup-retirar-del-índice-de-git-los-archivos-de-netbeans-nbproject` (exclusión de metadatos de NetBeans del índice Git — #21)

- **Índice de Git (`nbproject/`):** ejecutado `git rm -r --cached nbproject` retirando `nbproject/project.properties` y `nbproject/project.xml` del seguimiento sin eliminarlos del disco local.
- **Verificación de exclusión:** `git ls-files nbproject` no devuelve archivos y `git check-ignore -v` confirma que `.gitignore:29:nbproject/` ignora ambos ficheros.
- **Verificación técnica:** `npm run lint` (`oxlint`, 134 reglas type-aware, 0 warnings / 0 errors en 41 ficheros), `npm test` (`15 passed (15)`, `173 passed (173)` en `25.97s`) y `npm run build` (`tsc -b && vite build`, `built in 343ms`).

### 2026-12-29 — `18-chorelint-habilitar-reglas-type-aware-estrictas-de-promesas-en-oxlint` (reglas type-aware estrictas de promesas en Oxlint — #18)

- **Reglas estrictas de promesas (`.oxlintrc.json`):** declaradas explícitamente en `"error"` `typescript/await-thenable`, `typescript/no-floating-promises`, `typescript/no-misused-promises`, `typescript/prefer-promise-reject-errors` y `typescript/return-await` (Oxlint pasa de 131 a 134 reglas activas).
- **Correcciones sin cambio funcional (`src/services/httpClient.ts`, `src/App.tsx`, `LoginPage.tsx`, `ForgotPasswordPage.tsx`, `CreateRoleForm.tsx`, `CreateUserForm.tsx`):** añadido `await` explícito al reintentar `request(...)` dentro del `try` en `httpClient.ts` y envueltos con `void` los handlers asíncronos pasados a `onSubmit` y `onLogout`.
- **Verificación:** `npm run lint` (`oxlint`, 134 reglas type-aware, 0 warnings / 0 errors en 41 ficheros), `npx tsc --noEmit` (sin errores), `npm test` (`15 passed (15)`, `173 passed (173)` en `26.42s`) y `npm run build` (`tsc -b && vite build`, `built in 307ms`).

### 2026-12-29 — `17-featauth-integrar-refresh-token-en-cookie-httponly-renovación-automática-y-logout-real-contra-kauro-seguros` (cookie HttpOnly, refresh automático y logout real — #17)

- **JWT solo en memoria (`src/types/auth.ts`, `src/services/sessionStorage.ts`):** añadido `StoredSessionMetadata` para persistir únicamente metadatos no sensibles (`user`, `rememberMe`, `authenticatedAt`) en `localStorage`/`sessionStorage`, manteniendo el access token JWT estrictamente en memoria (`loadSession`, `getAuthToken`, `setAuthToken`) y limpiando cualquier campo `token` heredado.
- **Renovación automática deduplicada y `credentials: 'include'` (`src/services/httpClient.ts`):** activado `credentials: 'include'` por defecto, aislado `unauthorizedHandler` en `try/catch` y añadido `setRefreshHandler` con promesa compartida (`inFlightRefreshPromise`) para deduplicar `401` concurrentes, reintentar las peticiones originales con el nuevo JWT y evitar bucles (`skipAuthRefresh`).
- **Endpoints reales `/refresh` y `/logout` + restauración en recarga (`src/services/authService.ts`, `src/App.tsx`):** conectados `POST /api/seguridad/refresh` (con deduplicación y mapeo `401` → `SESSION_EXPIRED`) y `POST /api/seguridad/logout` (tolerante a fallos de red), integrados en `App.tsx` junto con la restauración transparente de sesión al recargar (`F5`) usando los metadatos locales y `/refresh`.
- **Pruebas y verificación:** ampliados y actualizados `sessionStorage.test.ts`, `httpClient.test.ts`, `authService.test.ts`, `App.test.tsx`, `rolesService.test.ts`, `usersService.test.ts`, `LoginPage.test.tsx` y `ForgotPasswordPage.test.tsx`; `npm test` (`15 passed (15)`, `173 passed (173)` en `25.79s`), `npm run lint` (`oxlint`, 131 reglas type-aware, 0 warnings / 0 errors en 41 ficheros), `npx tsc --noEmit` (sin errores) y `npm run build` (`tsc -b && vite build`, `built in 233ms`).

### 2026-12-29 — `15-choretest-cubrir-fallback-tras-localstorage-corrupto-y-config_error-en-servicios-de-autenticación` (cobertura de casos borde en tests de autenticación — #15)

- **Fallback tras JSON corrupto (`src/services/sessionStorage.test.ts`):** añadido test que verifica que `loadSession()` elimina la clave corrupta en `localStorage` y hace fallback a la sesión válida almacenada en `sessionStorage`.
- **Cobertura de `CONFIG_ERROR` (`src/services/authService.test.ts`):** añadido el caso `HttpError(0, 'CONFIG_ERROR', ...)` → `AuthError('CONFIG_ERROR', ...)` en la tabla `it.each`, preservando mensaje y código original.
- **Pruebas y verificación:** sin cambios en código de producción; `npm test` (`15 passed (15)`, `161 passed (161)` en `29.34s`), `npm run lint` (`oxlint`, 131 reglas type-aware, 0 warnings / 0 errors en 41 ficheros), `npx tsc --noEmit` (sin errores) y `npm run build` (`tsc -b && vite build`, `built in 430ms`).

### 2026-12-28 — `13-feathttp-ampliar-httpclient-con-verbos-rest-manejo-global-de-401httponly-y-mapeo-de-violations-por-campo` (verbos REST, manejo global de 401 y mapeo de violations — #13)

- **Cliente HTTP ampliado (`src/services/httpClient.ts`):** añadidos los verbos `get`, `put`, `patch` y `delete` junto a `post` compartiendo un helper interno `request` con timeout (`AbortController`), validación de `VITE_API_BASE_URL`, envío condicional de `Content-Type: application/json`, soporte de respuestas `204 No Content` y `credentials`.
- **Manejo centralizado de `401` (`src/services/httpClient.ts`, `src/App.tsx`):** añadido `setUnauthorizedHandler` (y `onUnauthorized` / `skipUnauthorizedHandler`), registrado en `App.tsx` para limpiar la sesión (`clearSession()`) y redirigir a `/login` solo en peticiones autenticadas (con `token` o `credentials: 'include'`), preservando el manejo normal de `401` en `/api/seguridad/login` y preparando la integración de `#17` con cookies `HttpOnly`.
- **Mapeo de `violations` por campo (`src/utils/violationMapper.ts`, `src/types/`, `src/services/`, `LoginPage.tsx`, `CreateRoleForm.tsx`, `CreateUserForm.tsx`):** propagado `violations: ApiViolation[]` en `AuthError`, `RoleError` y `UserError`; creado `mapApiViolations` para resolver rutas cualificadas de Hibernate Validator hacia campos concretos (`aria-invalid`, `aria-describedby` y foco diferido tras re-habilitar el formulario), dejando las violaciones no mapeadas en la alerta global (`role="alert"`).
- **Pruebas y verificación:** añadido `src/utils/violationMapper.test.ts` y ampliados `httpClient.test.ts`, `authService.test.ts`, `rolesService.test.ts`, `usersService.test.ts`, `LoginPage.test.tsx`, `SecurityPage.test.tsx` y `App.test.tsx`; `npm test` (`15 passed (15)`, `159 passed (159)`), `npm run lint` (`oxlint`, 131 reglas type-aware, 0 warnings / 0 errors en 41 ficheros), `npx tsc --noEmit` (sin errores) y `npm run build` (`tsc -b && vite build`, `built in 383ms`).

### 2026-12-28 — `11-choreauth-preparar-cliente-http-seguro-retirada-de-mock-demo-y-fallback-spa-para-producción` (cliente HTTP seguro, retirada de mock demo y fallback SPA — #11)

- **Cliente HTTP preparado para producción (`src/services/httpClient.ts`):** añadida opción `credentials?: RequestCredentials` (a nivel de cliente y por petición) para la futura integración con cookies `HttpOnly` (`#17`), y reforzada `resolveApiBaseUrl` para rechazar URLs malformadas (`http://` sin host, espacios en blanco o segmentos literales `undefined`/`null`).
- **Fallback SPA para recargas directas (`vite.config.ts`, `public/_redirects`, `deploy/nginx.conf`):** explicitado `appType: 'spa'`, creado `_redirects` (`/* /index.html 200`, copiado a `dist/`) y plantilla de Nginx con `try_files $uri $uri/ /index.html;`, caché inmutable para `/assets/`, `no-cache` en `index.html` y cabeceras base de seguridad.
- **Documentación y verificación de producción:** añadida la sección *Despliegue en producción, fallback SPA y sesión segura* en `README.md` (confirmando además que `DEMO_CREDENTIALS` y las contraseñas demo ya se retiraron en `#12` y no aparecen en el bundle `dist/`).
- **Pruebas y verificación:** añadidos `src/hooks/useAppRoute.test.ts`, casos de URL/credenciales en `httpClient.test.ts` y recarga directa en `/recuperar-contrasena` en `App.test.tsx`; `npm test` (`14 passed (14)`, `141 passed (141)`), `npm run lint` (`oxlint`, 131 reglas type-aware, 0 warnings / 0 errors en 39 ficheros), `npx tsc --noEmit` (sin errores) y `npm run build` (`tsc -b && vite build`, `built in 334ms`, `dist/_redirects` generado y 0 referencias demo en el bundle).

### 2026-12-28 — `7-featauth-implementar-flujo-de-recuperación-de-contraseña` (flujo de recuperación de contraseña — #7)

- **Recuperación de contraseña funcional (`ForgotPasswordPage.tsx`, `LoginPage.css`):** sustituida la vista provisional de `/recuperar-contrasena` por el formulario de solicitud con validación reutilizada (`validateEmail`), foco accesible en caso de error, bloqueo de doble envío (`useRef` + `aria-busy`), confirmación genérica contra enumeración de usuarios (`role="status"`) y manejo de errores técnicos conservando el correo.
- **Servicio desacoplado (`src/types/auth.ts`, `src/services/authService.ts`, `src/features/auth/loginValidation.ts`):** extraído el helper `validateEmail` y añadido `requestPasswordReset(email: string): Promise<void>` simulado en `AuthService`, listo para conectar con el backend en una iteración posterior.
- **Pruebas y verificación:** añadidos `ForgotPasswordPage.test.tsx`, tests de `validateEmail`, tests de `requestPasswordReset` en `authService.test.ts` y flujo integrado en `App.test.tsx`; `npm test` (`13 passed (13)`, `136 passed (136)`), `npm run lint` (`oxlint`, 131 reglas type-aware, 0 warnings / 0 errors en 38 ficheros), `npx tsc --noEmit` (sin errores) y `npm run build` (`tsc -b && vite build`, `built in 404ms`).

### 2026-12-28 — `24-featseguridad-añadir-formulario-de-alta-de-usuarios-en-el-módulo-de-seguridad` (alta de usuarios en Seguridad — #24)

- **Alta real de usuarios (`src/types/users.ts`, `src/services/usersService.ts`, `src/features/security/userValidation.ts`):** conectado `POST /api/seguridad/persistusuario` con `Authorization: Bearer <token>`, normalización de correo a minúsculas, envío de `apellido2DUsuario` como `null` si está vacío, contraseña sin recorte ni exposición en pantalla y mapeo de errores `400`/`401`/`403`/`409` (`SEGUR00006`)/`500`/red/timeout a `UserError`.
- **Modularización y menú de acciones en `/seguridad` (`CreateRoleForm.tsx`, `CreateUserForm.tsx`, `SecurityPage.tsx`, `SecurityPage.css`, `DashboardPage.tsx`):** separado el alta de rol en `CreateRoleForm`, añadido `CreateUserForm` (con alternancia accesible de visibilidad de contraseña `aria-pressed`, validación con foco automático, bloqueo de doble envío y limpieza total tras `201`) e incorporado un menú de acciones lateral responsive (`Alta de roles` / `Alta de usuarios`) para mostrar únicamente el formulario seleccionado.
- **Pruebas y verificación:** añadidos `usersService.test.ts`, `userValidation.test.ts`, suite `Alta de usuario` + cambio de menú en `SecurityPage.test.tsx` y flujo integrado `ROLBYADMIN` en `App.test.tsx`; `npm test` (`12 passed (12)`, `126 passed (126)`), `npm run lint` (`oxlint`, 131 reglas type-aware, 0 warnings / 0 errors en 37 ficheros), `npx tsc --noEmit` (sin errores) y `npm run build` (`tsc -b && vite build`, `built in 543ms`).

### 2026-12-28 — `23-featseguridad-implementar-módulo-de-seguridad-y-alta-de-roles-en-el-dashboard` (módulo de Seguridad y alta de roles — #23)

- **Control de acceso en UI por claim `groups` (`src/utils/jwt.ts`):** añadida decodificación Base64URL segura del payload JWT (UTF-8, tolerante a tokens malformados) y los helpers `extractJwtGroups`, `hasAnyRole` y `canAccessSecurityModule` para `ROLBYADMIN` y `ROLGESSEGU`.
- **Navegación y ruta protegida `/seguridad` (`useAppRoute.ts`, `App.tsx`, `DashboardPage.tsx`, `AppHeader.tsx`):** extraído el encabezado privado compartido (`AppHeader`), habilitada la tarjeta activa `"Seguridad"` en el dashboard solo para roles autorizados y protegida la ruta `/seguridad` redirigiendo a `/login` sin sesión o a `/dashboard` sin permiso.
- **Alta real de roles (`src/types/roles.ts`, `src/services/rolesService.ts`, `src/features/security/`):** implementada `SecurityPage` con validación en cliente (`roleValidation.ts`: código de 10 caracteres sin espacios, descripción 3–255), foco accesible en el primer campo inválido, bloqueo de doble envío, envío de `Authorization: Bearer <token>` a `POST /api/seguridad/persistrol` y manejo de errores `400`/`401`/`403`/`409` (`SEGUR00005`)/`500`/red/timeout.
- **Pruebas y verificación:** añadidos `jwt.test.ts`, `rolesService.test.ts`, `roleValidation.test.ts`, `SecurityPage.test.tsx` e integraciones en `App.test.tsx`; `npm test` (`10 passed (10)`, `98 passed (98)`), `npm run lint` (`oxlint`, 131 reglas type-aware, 0 warnings / 0 errors en 30 ficheros), `npx tsc --noEmit` (sin errores) y `npm run build` (`tsc -b && vite build`, correcto).

### 2026-12-27 — `9-refactorauth-añadir-estado-de-carga-en-cierre-de-sesión-extraer-marca-compartida-y-limpiar-css` (estado de carga en logout, BrandMark compartido y limpieza CSS — #9)

- **Prevención de doble envío en cierre de sesión (`App.tsx`, `DashboardPage.tsx`, `DashboardPage.css`):** añadido estado `isLoggingOut` (con guarda `useRef`) que deshabilita el botón `"Cerrar sesión"`, expone `aria-busy="true"` y muestra `"Cerrando sesión..."` hasta completar `authService.logout()`.
- **Componente de marca compartido (`src/components/BrandMark.tsx`):** extraído el isotipo SVG decorativo (`aria-hidden="true"`) y reutilizado en `LoginPage.tsx`, `ForgotPasswordPage.tsx` y `DashboardPage.tsx`.
- **Limpieza CSS (`src/features/auth/LoginPage.css`):** eliminada la declaración redundante `text-decoration: none` de `.password-toggle`.
- **Pruebas y verificación:** ampliado `src/App.test.tsx` con tests para el estado de carga/no-duplicación de logout y accesibilidad decorativa de `BrandMark`; `npm test` (`6 passed (6)`, `66 passed (66)`), `npm run lint` (`oxlint`, 131 reglas type-aware, 0 warnings / 0 errors) y `npm run build` (`tsc -b && vite build`, correcto).

### 2026-12-27 — `5-choresetup-ajustar-idioma-html-reforzar-gitignore-y-mejorar-seguridada11y-del-scaffold` (idioma HTML, .gitignore y limpieza del scaffold inicial — #5)

- **Idioma HTML (`index.html`):** cambiado `<html lang="en">` a `<html lang="es">`.
- **Reglas de `.gitignore`:** añadidas `.env.*` (con excepción `!.env.example`) y `nbproject/` (sustituyendo `/nbproject/private/`).
- **Limpieza del scaffold inicial de Vite:** eliminados los activos y estilos sin uso (`src/App.css`, `public/icons.svg`, `src/assets/hero.png`, `src/assets/react.svg` y `src/assets/vite.svg`); se mantiene `public/favicon.svg`. Los enlaces externos con `target="_blank"` y la vista inicial `#next-steps` ya se habían retirado en `#6`.
- **Verificación:** `git check-ignore -v` (ignora `.env.local` y `nbproject/`, permite `.env.example`), `npm run lint` (0 warnings / 0 errors), `npm test` (`6 passed (6)`, `64 passed (64)`) y `npm run build` (`tsc -b && vite build`, correcto).

### 2026-12-27 — `4-chorelint-habilitar-análisis-type-aware-en-oxlint` (análisis type-aware en Oxlint — #4)

- **Dependencia de análisis con tipos (`package.json`):** añadido `oxlint-tsgolint` (`^7.1.2000`) como `devDependency` requerida por Oxlint (`1.99.0`) para ejecutar reglas type-aware.
- **Configuración (`.oxlintrc.json`):** habilitado `"options": { "typeAware": true }` manteniendo los plugins `react`, `typescript` y `oxc`.
- **Resultado:** no se requirieron cambios en código fuente ni en pruebas; Oxlint pasa de 116 a 131 reglas activas con 0 advertencias y 0 errores.
- **Verificación:** `npm run lint` (`oxlint`, 131 reglas, 0 warnings / 0 errors en 19 ficheros), `npm test` (`6 passed (6)`, `64 passed (64)`) y `npm run build` (`tsc -b && vite build`, correcto).

### 2026-12-26 — `10-testauth-ampliar-cobertura-unitaria-de-sessionstorage-authservice-y-casos-borde-de-loginpage` (cobertura unitaria de servicios de autenticación y casos borde del login — #10)

- **Persistencia de sesión (`src/services/sessionStorage.ts`):** corregido `readFromStorage` para eliminar también la clave `kauro.auth.session` cuando contiene JSON corrupto (mediante el helper `safeRemoveItem`), y refactorizado `clearSession` para aislar errores entre `localStorage` y `sessionStorage`.
- **Nuevas pruebas unitarias (`src/services/sessionStorage.test.ts`):** añadidos 16 tests cubriendo lectura/escritura por `rememberMe`, prioridad de `localStorage` frente a `sessionStorage`, limpieza ante JSON corrupto o estructura inválida, tolerancia ante excepciones de `Storage`, `getAuthToken()` y `clearSession()`.
- **Ampliación de pruebas (`authService.test.ts` y `LoginPage.test.tsx`):** añadidos casos para `logout()` y errores inesperados no-`HttpError` en `authService`, así como rechazo genérico no-`AuthError` y foco automático en el primer campo inválido cuando correo y contraseña están vacíos en `LoginPage`.
- **Verificación:** `npm test` (`6 passed (6)`, `64 passed (64)`), `npm run lint` (`oxlint`, 0 warnings / 0 errors en 19 ficheros) y `npm run build` (`tsc -b && vite build`, correcto).

### 2026-12-26 — `12-featauth-conectar-página-de-inicio-de-sesión-con-post-apiseguridadlogin` (integración del login con backend — #12)

- **Cliente HTTP centralizado (`src/services/httpClient.ts`):** creado wrapper sobre `fetch` nativo (sin dependencias extra) con `AbortController` para timeout (`10s`), validación de `VITE_API_BASE_URL` y parseo uniforme de errores (`ResponseError` y `violations` de Hibernate Validator).
- **Integración real de login (`#12`):** sustituido el servicio mock de `src/services/authService.ts` por la llamada real a `POST /api/seguridad/login` (`RequestLogin` / `ResponseLogin`), eliminado el bloque visual de credenciales demo de `LoginPage.tsx` y actualizado `DashboardPage.tsx` para mostrar el nombre real del usuario autenticado.
- **Sesión y configuración:** añadido `token` (transitorio en cliente hasta la migración a cookie `HttpOnly` de `kovrasoluciones/kauro-seguros#7`) y helper `getAuthToken()` en `src/services/sessionStorage.ts`; creado `.env.example` con `VITE_API_BASE_URL=http://localhost:8080`.
- **Pruebas:** añadidos `httpClient.test.ts` y `authService.test.ts`, y adaptados `LoginPage.test.tsx` y `App.test.tsx` mockeando `fetch`.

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
| `oxlint-tsgolint` | `^7.1.2000` | Motor de reglas type-aware para Oxlint |
| Vitest | `^5.1.2` | Runner de pruebas automatizadas |
| `jsdom` | `^31.3.0` | Entorno DOM para pruebas |
| `@testing-library/react` | `^16.3.3` | Utilidades de renderizado y consulta para React |
| `@testing-library/jest-dom` | `^8.0.0` | Matchers de aserciones sobre el DOM |
| `@testing-library/user-event` | `^14.6.15` | Simulación de interacciones de usuario |

## Requisitos previos

- **Node.js** (con soporte para módulos ES)
- **npm**
- Backend **`kauro-seguros`** accesible en `VITE_API_BASE_URL` (por defecto `http://localhost:8080` en desarrollo)

## Instalación, variables de entorno y scripts

Instala las dependencias desde la raíz del repositorio y configura tu archivo `.env` local a partir de `.env.example`:

```powershell
npm install
Copy-Item .env.example .env
```

Variables de entorno (`.env.example`):

| Variable | Valor por defecto (dev) | Uso |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://localhost:8080` | URL base de la API `kauro-seguros` |

Scripts disponibles en `package.json`:

| Comando | Ejecuta | Descripción |
| :--- | :--- | :--- |
| `npm run dev` | `vite` | Inicia el servidor de desarrollo local con HMR |
| `npm run build` | `tsc -b && vite build` | Comprueba los tipos y genera el build de producción en `dist/` |
| `npm run lint` | `oxlint` | Ejecuta el análisis estático del código fuente |
| `npm run preview` | `vite preview` | Previsualiza en local el build generado en `dist/` |
| `npm test` | `vitest run` | Ejecuta la suite de pruebas una sola vez |
| `npm run test:watch` | `vitest` | Ejecuta Vitest en modo observador |

## Rutas y autenticación

El enrutamiento se gestiona con History API mediante `useAppRoute` (`src/hooks/useAppRoute.ts`), sin dependencias externas:

| Ruta | Vista | Acceso |
| :--- | :--- | :--- |
| `/login` | `LoginPage` | Pública (redirige a `/dashboard` si ya hay sesión) |
| `/recuperar-contrasena` | `ForgotPasswordPage` | Pública (flujo de solicitud simulado vía `authService.requestPasswordReset` sin revelar existencia de cuenta) |
| `/dashboard` | `DashboardPage` | Protegida (redirige a `/login` si no hay sesión) |
| `/seguridad` | `SecurityPage` | Protegida (requiere sesión y rol `ROLBYADMIN` o `ROLGESSEGU` en el claim `groups` del JWT; redirige a `/login` o `/dashboard`) |

- **Cliente HTTP (`src/services/httpClient.ts`):** wrapper sobre `fetch` nativo con métodos `get`, `post`, `put`, `patch` y `delete`, `credentials: 'include'` por defecto, timeout (`10s`), validación de `VITE_API_BASE_URL`, soporte de `204 No Content`, parseo uniforme de errores (`ResponseError`: `codigoDError`/`mensajeDError`, y `Constraint Violation`: `violations` de Hibernate Validator), renovación automática deduplicada ante `401` mediante `setRefreshHandler` y manejo centralizado de sesión expirada mediante `setUnauthorizedHandler` (registrados en `src/App.tsx`).
- **Mapeo de errores de validación (`src/utils/violationMapper.ts`):** `mapApiViolations` traduce las `violations` propagadas en `AuthError`, `RoleError` y `UserError` a los campos correspondientes de los formularios (`LoginPage`, `CreateRoleForm` y `CreateUserForm`) con `aria-invalid`, `aria-describedby` y foco automático tras finalizar el envío, manteniendo la alerta global (`role="alert"`) para mensajes no asociados a un campo.
- **Integración con `kauro-seguros`:** `authService` (`src/services/authService.ts`) conecta `POST /api/seguridad/login`, `POST /api/seguridad/refresh` (`RefreshResponseDto`, deduplicado y mapeando `401` a `SESSION_EXPIRED`) y `POST /api/seguridad/logout` (tolerante a fallos de red). `rolesService.createRole` (`src/services/rolesService.ts`) envía `POST /api/seguridad/persistrol` con `Authorization: Bearer <token>` y mapea errores `400`, `401`, `403`, `409` (`SEGUR00005`), `500`, red y timeout a `RoleError`. `usersService.createUser` (`src/services/usersService.ts`) envía `POST /api/seguridad/persistusuario` con `Authorization: Bearer <token>` (sin exponer ni almacenar la contraseña fuera del formulario) y mapea errores `400`, `401`, `403`, `409` (`SEGUR00006`), `500`, red y timeout a `UserError`.
- **Utilidad JWT (`src/utils/jwt.ts`):** lee el claim `groups` del JWT en cliente únicamente para UX y navegación; la autorización real se aplica en el backend.
- **Gestión de sesión (`src/services/sessionStorage.ts`):** el access token JWT se mantiene **estrictamente en memoria** (`loadSession`, `getAuthToken`, `setAuthToken`). En `localStorage` (`"Recordarme"`) o `sessionStorage` solo se persisten metadatos no sensibles (`StoredSessionMetadata`: `user`, `rememberMe`, `authenticatedAt`) para permitir restaurar la sesión al recargar mediante `POST /api/seguridad/refresh` con la cookie `HttpOnly` `kauro_refresh_token`.

## Despliegue en producción, fallback SPA y sesión segura

- **Variables de entorno obligatorias:** define `VITE_API_BASE_URL` en el build de producción usando **HTTPS** (p. ej. `https://api.kauroseguros.es`). En producción no existe fallback local: si falta o contiene valores inválidos (`undefined`, `null`, espacios o URL sin host), `httpClient` lanza `CONFIG_ERROR` controlado antes de invocar `fetch`.
- **Fallback SPA (`/* -> /index.html`):** necesario para evitar errores `404` al recargar directamente `/login`, `/dashboard`, `/recuperar-contrasena` o `/seguridad`:
  - **Netlify / Cloudflare Pages / Render:** incluido automáticamente en `public/_redirects` (`/* /index.html 200`), copiado a `dist/_redirects` al ejecutar `npm run build`.
  - **Nginx / Docker:** plantilla lista en `deploy/nginx.conf` con `try_files $uri $uri/ /index.html;`, caché inmutable en `/assets/`, `Cache-Control: no-cache` en `index.html` y cabeceras `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy`.
  - **Apache (`.htaccess`):** si se despliega en Apache, añade:

    ```apache
    RewriteEngine On
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule ^ /index.html [L]
    ```

- **Modelo de sesión activo (`#17`):** el backend (`kovrasoluciones/kauro-seguros#7`) emite el refresh token en cookie `HttpOnly; SameSite=Lax; Secure; Path=/api/seguridad`. El frontend envía `credentials: 'include'` por defecto, mantiene el access token JWT únicamente en memoria, deduplica las renovaciones automáticas en vuelo ante `401` (`POST /api/seguridad/refresh`), restaura la sesión al recargar mediante metadatos no sensibles + `/refresh` y revoca la sesión con `POST /api/seguridad/logout`.
- **Ausencia de credenciales demo:** `DEMO_CREDENTIALS` y el bloque visual de prueba se retiraron en `#12` y el bundle generado en `dist/` no contiene contraseñas de demostración.

## Estructura del proyecto

```text
kauro-seguros-web/
├── deploy/
│   └── nginx.conf
├── public/
│   ├── _redirects
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── AppHeader.css
│   │   ├── AppHeader.tsx
│   │   ├── BrandMark.tsx
│   │   ├── PasswordInput.css
│   │   ├── PasswordInput.test.tsx
│   │   └── PasswordInput.tsx
│   ├── features/
│   │   ├── auth/
│   │   │   ├── ForgotPasswordPage.test.tsx
│   │   │   ├── ForgotPasswordPage.tsx
│   │   │   ├── LoginPage.css
│   │   │   ├── LoginPage.test.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   ├── loginValidation.test.ts
│   │   │   └── loginValidation.ts
│   │   ├── dashboard/
│   │   │   ├── DashboardPage.css
│   │   │   └── DashboardPage.tsx
│   │   └── security/
│   │       ├── CreateRoleForm.tsx
│   │       ├── CreateUserForm.tsx
│   │       ├── roleValidation.test.ts
│   │       ├── roleValidation.ts
│   │       ├── SecurityPage.css
│   │       ├── SecurityPage.test.tsx
│   │       ├── SecurityPage.tsx
│   │       ├── userValidation.test.ts
│   │       └── userValidation.ts
│   ├── hooks/
│   │   ├── useAppRoute.test.ts
│   │   ├── useAppRoute.ts
│   │   ├── useDeferredFocus.test.tsx
│   │   └── useDeferredFocus.ts
│   ├── services/
│   │   ├── authService.test.ts
│   │   ├── authService.ts
│   │   ├── httpClient.test.ts
│   │   ├── httpClient.ts
│   │   ├── rolesService.test.ts
│   │   ├── rolesService.ts
│   │   ├── serviceErrorMapper.test.ts
│   │   ├── serviceErrorMapper.ts
│   │   ├── sessionStorage.test.ts
│   │   ├── sessionStorage.ts
│   │   ├── usersService.test.ts
│   │   └── usersService.ts
│   ├── styles/
│   │   └── forms.css
│   ├── test/
│   │   ├── mockHttpClient.ts
│   │   └── setup.ts
│   ├── types/
│   │   ├── auth.ts
│   │   ├── roles.ts
│   │   └── users.ts
│   ├── utils/
│   │   ├── jwt.test.ts
│   │   ├── jwt.ts
│   │   ├── violationMapper.test.ts
│   │   └── violationMapper.ts
│   ├── App.css
│   ├── App.test.tsx
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── .oxlintrc.json
├── CHANGELOG.md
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

- **Oxlint (`.oxlintrc.json`):** plugins `react`, `typescript` y `oxc` con `"options": { "typeAware": true }` (vía `oxlint-tsgolint`) y reglas explícitas `react/rules-of-hooks` (`error`), `react/only-export-components` (`warn`, `allowConstantExport: true`), `typescript/await-thenable` (`error`), `typescript/no-floating-promises` (`error`), `typescript/no-misused-promises` (`error`), `typescript/prefer-promise-reject-errors` (`error`) y `typescript/return-await` (`error`).
- **TypeScript (`tsconfig.app.json` y `tsconfig.node.json`):** comprobaciones estrictas habilitadas (`noEmit`, `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`).
- **Vitest + Testing Library (`vite.config.ts` y `src/test/setup.ts`):** entorno `jsdom`, matchers de `@testing-library/jest-dom/vitest` y limpieza automática con `cleanup()` en `afterEach`.
