# Agent instructions

## Project

`@i-giann/open-meteo-wrapper` — librería npm publicada: wrapper de la API de Open-Meteo con hooks de React y estado global con Zustand. Publicada como ESM (`"type": "module"`), con salida dual (`dist/index.esm.js` + `dist/index.cjs`) y tipos en `dist/index.d.ts`.

## Commands

- `npm test` — Jest (ts-jest) sobre `src/__tests__`.
- `npm run lint` — ESLint sobre todo el repo.
- `npm run build` — build completo: `build:js` (Vite) + `build:types` (`tsc -p tsconfig.build.json`).
- `npm run format` — Prettier (`--write .`).

## Architecture (source of truth)

- `src/services/` — capa de datos: client (`OpenMeteoClient`), adapters (normalización de respuestas a series) y api (query params y validación).
- `src/services/weatherService.ts` — servicio de alto nivel que orquesta client + adapter.
- `src/hooks/useWeather.ts` — hook React de consumo de clima.
- `src/store/useWeatherStore.ts` — store Zustand (fuente de estado compartido).
- `src/types/` — contrato v2 (`WeatherResponse`, `TimeSeries`, etc.), enums y DTOs de la API de Open-Meteo.
- `src/utils/` — helpers puros, selectores (`selectors.ts`) y guard `isFetchError`.
- `src/__tests__/` — tests (Jest + Testing Library + msw).
- `src/__tests-utils__/` — fixtures y utilidades compartidas por los tests.

## Conventions

- Los tests viven en `src/__tests__/` con el nombre `<Sujeto>.<aspecto>.test.ts` (ej. `OpenMeteoAdapter.timezone.test.ts`).
- Usar fixtures de `src/__tests-utils__/` y msw para mockear HTTP; no hardcodear respuestas grandes dentro del test.
- No editar `dist/` a mano: se regenera con `npm run build`.

## Rules

### Publicación

- `files` en `package.json` limita el paquete publicado a: `dist`, `docs`, `package.json`, `LICENSE`, `README.md`, `CHANGELOG.md`. Cualquier artefacto nuevo que deba publicarse tiene que agregarse ahí.
- `react` y `zustand` son `peerDependencies`: no moverlos a `dependencies`.
- Documentación: `README.md`, `docs/usage.md`, `docs/types.md`, `docs/constants.md`, `docs/UPGRADE_GUIDE.md`, `docs/api-reference/` y `CHANGELOG.md`. Todo cambio de API pública requiere actualizar docs y CHANGELOG.

### Verificación obligatoria antes de cerrar cambios

1. `npm run lint`
2. `npm test`
3. `npm run build`

No cerrar una tarea si alguno de los tres falla.

## Comments

- No añadir comments que repitan el código.
- Es preferible un nombre de variable o función descriptivo que un comment.
- Comentar únicamente el motivo de una decisión que no sea obvia.
- Eliminar el código comentado. Git mantiene el historial.
- No dejar comentarios TODO sobre trabajos que se puedan realizar ahora.
- Al editar una función, actualizar o eliminar su comentario si ya no coincide con el código.

## Idioma

- Español: `AGENTS.md`, la documentación pública actual (`README.md`, `docs/**`, `CHANGELOG.md`) y la comunicación con el usuario.
- Inglés: mensajes y tipos de commits (Conventional Commits), código, identificadores y nombres de archivos, IDs de skills/agentes, y todo el contenido de `.opencode/skills/**` y `.opencode/agents/**` (`description`, `name` y cuerpo).
- No traducir: `.agents/skills/**` (skills gestionadas por autoskills: se sobrescriben en updates y su integridad se verifica por hash).
- Migración futura: cuando la documentación pública pase a inglés, traducir `README.md`, `docs/**` y `CHANGELOG.md` en una rama/PR separado (`docs/translate-en`), ejecutar la skill `docs-sync` y actualizar esta sección. No retraducir código, commits ni skills.

## Git

- Mensajes de commit en formato Conventional Commits (`fix(scope): ...`, `feat(scope): ...`, `docs(scope): ...`, `refactor(scope): ...`, `test(scope): ...`, `chore(scope): ...`), en inglés para mantener consistencia con el historial.
- Trabajar siempre en una rama de feature creada desde `main` actualizada (`feat/...`, `fix/...`, `docs/...`, `chore/...`, `refactor/...`, `test/...`).
- El merge a `main` lo confirma el usuario. Los pull requests son opcionales: usarlos solo si el usuario los pide.
- Crear, mergear o borrar ramas solo con confirmación explícita del usuario. Nunca borrar una rama sin mergear. Tras un merge local confirmado, borrar la rama salvo que el usuario pida conservarla.
- Commits solo con confirmación explícita. Al completar una etapa coherente, ofrecer commit mostrando `git status`, un resumen del diff y el mensaje propuesto, y esperar confirmación. No mezclar etapas en un mismo commit.
- `git push` y push de tags solo con confirmación explícita. Nunca `git push --force` a `main` ni reescribir su historial.
- Releases: `npm version`, `npm publish` y push de tags solo con confirmación explícita y desde `main` actualizada. Antes de publicar: `npm run lint`, `npm test`, `npm run build`, `npm run format:check`, `npm pack --dry-run` y `CHANGELOG.md` actualizado. Tag con formato `vX.Y.Z`. `dist/` está en `.gitignore` y se regenera con el build.
- Validación mínima antes de un commit de código: `npm run lint`, `npm test`, `npm run build` y `npm run format:check`. Para commits solo de docs/config, indicar explícitamente que no requiere validación de código.

## Agents and skills

- `.opencode/agents/reviewer.md` — subagente `reviewer` de solo lectura para revisar cambios en busca de bugs, regresiones y tests faltantes; usar con el skill `code-review`.
- `.opencode/agents/updater.md` — subagente `updater` para actualizaciones de dependencias (`deps-upgrade`) y del contrato de Open-Meteo (`open-meteo-contract-update`).
