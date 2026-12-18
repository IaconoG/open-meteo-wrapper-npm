---
name: docs-sync
description: "Verifies and fixes that README.md and docs/ reflect the real exports, enums, types, constants, and defaults in the source code."
---

# Docs Sync

Use when asked to audit or update documentation, before a release, or after a public API change.

## Source of truth

Documentation must match the code, not the other way around. If code and docs differ because of a bug, report it and ask before "documenting" the incorrect behavior.

Reference source files:

- `src/index.ts` — public surface: runtime enums, hooks, store, service, and type-only types.
- `src/types/weatherTypes.ts` — enums (`HourlyParams`, `DailyParams`, `CurrentParams`, `WeatherQueryMode`, `MessageType`, `ErrorType`), props, domain models, and `UvRiskLevels`/`WeatherDescriptions`.
- `src/types/apiTypes.ts` — Open-Meteo response DTOs.
- `src/utils/constants.ts` — `BASE_URL`, `WEATHER_CONSTANTS`, `UNITS`, `WMO_WEATHER_CODES`, `UV_RISK_CONFIG`.
- `src/services/api/OpenMeteoClient.ts` — request defaults and query param/error handling.
- `src/services/weatherService.ts` — `fetchWeather` signature, defaults, and options (`client`, `adapter`).
- `src/services/adapters/OpenMeteoAdapter.ts` — data normalization, units, and response structure.
- `src/hooks/useWeather.ts`, `src/store/useWeatherStore.ts` — hook/store API.

Documentation to sync:

- `README.md` — installation, quick start, API Reference, "Parámetros Disponibles" (Hourly/Daily/Current), configuration, examples.
- `docs/types.md` — types, props, enums, and models.
- `docs/constants.md` — constants, defaults, and units.
- `docs/api-reference/fetchWeather.md`, `docs/api-reference/useWeather.md`, `docs/api-reference/useWeatherStore.md`.
- `docs/usage.md` and `docs/UPGRADE_GUIDE.md` if the change affects usage or migration.
- `CHANGELOG.md` — only when preparing a change/version; do not rewrite historical entries.

## Procedure

### 1. Extract the real API

- List exports from `src/index.ts` and confirm every documented hook, function, store, and enum exists and is public.
- List all members of each enum and compare them with the tables in `README.md`, `docs/types.md`, `docs/api-reference/fetchWeather.md`, and `docs/constants.md`.
- Compare `WEATHER_CONSTANTS` defaults with the defaults used by `OpenMeteoClient`, `fetchWeather`, and the adapter (they may be duplicated in destructuring).
- Review adapter units and conversions against `UNITS` and against what the docs tables state (e.g., visibility in km, durations in hours).
- Review signatures: optional/required parameters, the `FetchWeatherProps` union by mode (`forecast_length` vs `time_interval`), `Promise<StructureWeatherData | FetchError>` return type, and `fetchWeather` options.
- Verify examples use real enum/import names and match the current signature.

### 2. Detect typical drift

- New enum member in code but missing from README/docs, or vice versa (documented member that does not exist).
- Outdated defaults (timezone, hourly/daily/current parameters, `past_days`, `forecast_days`).
- Type-only exports documented as runtime values, or runtime enums missing from the API Reference.
- Incorrect domain fields or units (e.g., `daylight_duration` in hours vs seconds).
- Query modes or mode-exclusive parameters documented incorrectly.
- Internal `fetchWeather` options (`client`/`adapter`) undocumented if they are part of the public signature.
- Broken relative links between `README.md`, `docs/`, and `docs/api-reference/`.

### 3. Update

- Fix tables and descriptions across all affected files, keeping the existing language (Spanish) and style.
- Keep naming consistent between `README.md` and `docs/` (same enum, same string, same unit).
- In `docs/api-reference/`, document every public member and its type.
- If the public API changed, update `CHANGELOG.md` as appropriate and note that the `open-meteo-contract-update` skill covers the full workflow if code/tests are missing.
- Do not modify `dist/`, `deprecated/`, or production code during a docs-only task (unless the user asks).

### 4. Validation

```bash
npm run format:check
```

If only documentation was touched, explicitly state that code validation (`lint`/`test`/`build`) is not required. If code changed, run:

```bash
npm run lint
npm test
npm run build
```

## Checklist

- [ ] `src/index.ts` exports reflected in README/API Reference.
- [ ] Enums (`HourlyParams`, `DailyParams`, `CurrentParams`, `WeatherQueryMode`, `MessageType`, `ErrorType`) complete with no phantom members.
- [ ] Defaults synced with `WEATHER_CONSTANTS` and services.
- [ ] Types, units, and conversions match the adapter.
- [ ] Query modes and `fetchWeather` options documented correctly.
- [ ] Examples compatible with the current API.
- [ ] `npm run format:check` green.
