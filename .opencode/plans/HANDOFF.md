# Handoff A4 — release v2.0.0

Versión objetivo ya confirmada: `2.0.0`. Partí de HEAD de esta rama (`feat/v2-foundation`); creá la rama de release con confirmación (`release/v2.0.0`). Merge a `main`, tag `v2.0.0`, push, `npm publish` y GitHub Release solo con confirmación explícita.

## Alcance

1. **Hardening de tests (lo que falta):** fixtures/tests para `Europe/Berlin` y `Pacific/Auckland`, cruce DST dentro de una misma respuesta, respuesta con bloque `minutely_15` únicamente, y `time_interval` cruzando el día local actual. Sin umbral nuevo de performance; mantener el test live opt-in (`CONTRACT_LIVE=1`).
2. **`docs-sync` completo** (cargar la skill) contra el código real: `README.md`, `docs/**` (incluye `docs/api-reference/selectors.md`) y `docs/UPGRADE_GUIDE.md`. No reintroducir `UNITS`, `StructureWeatherData` ni conversiones (eliminados en v2). Documentar disponibilidad/limitaciones de `minutely_15` (modelos, interpolación, offset fijo por request).
3. **`docs/UPGRADE_GUIDE.md`:** agregar arriba `## v1.2.1 → v2.0.0` sin tocar secciones históricas: timezone default `"auto"`; `WeatherResponse`/`TimeSeries`; epoch seconds + `utcOffsetSeconds`; `null`/variable ausente; unidades crudas + `units`/`currentUnits`; `current` solo si se pide; `minutely_15`; `pastDay`/`currentDay`/`forecast` → selectores; store v3 persiste solo `autoRefresh` (datos previos se descartan, hay que refetchear); validación más estricta; guardas de concurrencia/caché; `isFetchError`; `current` en `useWeather`. Tabla antes/después + ejemplos.
4. **`CHANGELOG.md`:** convertir `[Unreleased]` en `## [2.0.0] - YYYY-MM-DD`; corregir: persistencia versión `3` solo `autoRefresh` (hoy dice 2), rangos `past_minutely_15` 0–8832 y `forecast_minutely_15` 0–1536 (hoy dice ≥0); agregar lo de A3: default `"auto"`, validación, selectores puros, `isFetchError`, `current` en `useWeather`, descarte de persistencia legacy y respuestas obsoletas.
5. **Bump:** `npm version major --no-git-tag-version` → `package.json` y `package-lock.json` en `2.0.0`.
6. **Validación:** `npm run format:check`, `npm run lint`, `npm test`, `npm run build`, `npm run test:package`, `npm pack --dry-run` (solo lo permitido por `files`: `dist/`, `docs/`, `package.json`, `LICENSE`, `README.md`, `CHANGELOG.md`). Opcional: `CONTRACT_LIVE=1 npx jest src/__tests__/OpenMeteoContract.live.test.ts`.

## Parada y entrega

- No commitear, taggear, pushear, publicar ni mergear sin confirmación explícita.
- Al cerrar entregá: resumen, resultados de validación, commits propuestos y cuerpo del GitHub Release en español generado desde el `CHANGELOG.md` final.
- Al cerrar, borrá este archivo en tu rama antes del merge.
- Fuera de alcance: features o cambios de API no pedidos.
