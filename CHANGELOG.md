# Changelog

Todos los cambios relevantes de **kauro-seguros-web** se documentan en este archivo siguiendo el formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Versionado Semántico](https://semver.org/lang/es/).

## [1.1.0] - 2026-12-29

### Añadido

- **Autenticación y navegación SPA (`#6`, `#7`, `#12`):** página de inicio de sesión conectada con `POST /api/seguridad/login`, flujo de recuperación de contraseña en `/recuperar-contrasena`, dashboard privado en `/dashboard` y enrutamiento ligero con History API (`useAppRoute`).
- **Sesión segura con cookie `HttpOnly` (`#17`, `#35`):** integración con `POST /api/seguridad/refresh` y `POST /api/seguridad/logout` de `kovrasoluciones/kauro-seguros#7`; el access token JWT se mantiene estrictamente en memoria, `credentials: 'include'` se envía por defecto, las renovaciones concurrentes ante `401` se deduplican en vuelo y la sesión se restaura tras recargar (`F5`) usando únicamente metadatos no sensibles (`StoredSessionMetadata`).
- **Cliente HTTP centralizado y manejo de errores (`#11`, `#13`, `#30`, `#32`):** verbos REST `GET`, `POST`, `PUT`, `PATCH` y `DELETE` sobre `fetch` nativo con timeout (`AbortController`), validación estricta de `VITE_API_BASE_URL` (incluyendo segmentos literales `undefined`/`null` en rutas relativas y `pathname` de URLs absolutas), gestión global de `401` con aviso de sesión expirada en `/login`, `try/catch` en `unauthorizedHandler` y mapeo de `violations` (`400`) a los campos de formulario con foco accesible diferido.
- **Módulo de Seguridad (`#23`, `#24`):** ruta protegida `/seguridad` accesible solo para roles `ROLBYADMIN` o `ROLGESSEGU` en el claim `groups` del JWT, menú lateral responsive, formulario de alta de roles (`POST /api/seguridad/persistrol`) y formulario de alta de usuarios (`POST /api/seguridad/persistusuario`).
- **Preparación para despliegue en producción (`#11`, `#30`):** fallback SPA en `vite.config.ts` (`appType: 'spa'`), `public/_redirects` y `deploy/nginx.conf` preservando `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy` en todos los bloques `location` junto con `Cache-Control`.
- **Calidad y testing automatizado (`#3`, `#4`, `#10`, `#15`, `#18`):** integración de Vitest + jsdom + Testing Library (`18` archivos, `193` tests), cobertura de casos borde y activación de Oxlint type-aware (`134` reglas, incluyendo 5 reglas estrictas de promesas en modo `error`).

### Cambiado / Refactorizado

- **Componentes, estilos y utilidades compartidas (`#9`, `#26`, `#28`, `#32`, `#35`):** extracción de `BrandMark`, `AppHeader` (+ `AppHeader.css`), `PasswordInput` (+ `PasswordInput.css`), primitivas comunes de formulario (`src/styles/forms.css`), pantalla centrada de restauración de sesión (`src/App.css`), `serviceErrorMapper`, `useDeferredFocus`, `violationMapper` y el helper de pruebas `mockHttpClient`.
- **Higiene, accesibilidad y consistencia (`#5`, `#21`, `#26`, `#35`):** idioma `<html lang="es">`, retirada del scaffold inicial sin uso de Vite, exclusión de `nbproject/` del índice de Git (`git rm -r --cached`), `autoComplete="off"` en el código de rol, estado de carga contra doble envío en logout, unificación de `inMemorySession` y guarda contra carrera `refresh` vs `logout`.

## [1.0.0] - 2026-12-24

### Añadido

- Inicialización del proyecto `kauro-seguros-web` en la raíz del repositorio con React, TypeScript, Vite y Oxlint (`#1`).
- Configuración inicial de `.gitignore` y documentación base en `README.md`.
