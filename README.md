# kauro-seguros-web

Aplicación frontend web de Kauro Seguros (`v1.0.0`) desarrollada con React, TypeScript y Vite.

## Últimos cambios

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
│   ├── App.css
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
