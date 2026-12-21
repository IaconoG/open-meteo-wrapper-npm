# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog, and this project follows Semantic Versioning.

## [2.0.0] - 2026-12-21

### Añadido

- Soporte completo de `minutely_15`: `Minutely15Params`, consulta `minutely_15`, rangos `past_minutely_15`/`forecast_minutely_15` (en pasos de 15 minutos, 0-8832 y 0-1536) y `start_minutely_15`/`end_minutely_15`, validación, query builder, DTOs crudos y adaptador.
- Contrato v2 de respuesta: `WeatherResponse` con `TimeSeries<TValues>` (`resolution`, `intervalSeconds`, `time` en epoch seconds, `values` alineados y `units`), `CurrentWeather` plano, `CurrentUnits`, `WeatherPoint` y `WindData` con `speed` opcional.
- Validación de que `minutely_15` incluya variables cuando se especifica un rango `minutely_15`.
- Selectores puros exportados: `selectDayView`, `selectCurrent`, `selectPast`, `selectFuture` y helpers de bajo nivel (`getLocalDayKey`, `getSeriesLocalDays`, `getSeriesDayIndices`, `getSeriesPoint`, `getResolutionIntervalSeconds`, `findSeriesIndexForNow`, `getCurrentSeriesPoint`, `getWindAt`).
- Guard `isFetchError` exportado para discriminar `WeatherResponse` de `FetchError`.
- `useWeather` expone `current`, el bloque `current` de `WeatherResponse`.
- Cobertura de pruebas para `Europe/Berlin` y `Pacific/Auckland` con cruces de horario de verano dentro de una misma respuesta, respuestas con solo `minutely_15` y `time_interval` cruzando el día local actual.
- Documentación del contrato v2 y de `minutely_15` (disponibilidad, interpolación y offset fijo por request) en `README.md`, `docs/types.md`, `docs/api-reference/fetchWeather.md`, `docs/api-reference/selectors.md` y `docs/constants.md`.

### Cambiado

- **Breaking:** `WeatherResponse` reemplaza a `StructureWeatherData`. Se eliminan `pastDay`, `currentDay`, `forecast` y los modelos anidados `WeatherValue`, `DateValue`, `TextValue` y `UVData`.
- **Breaking:** los timestamps de `time` son epoch seconds (`number`) en lugar de objetos `Date`; cada serie conserva la alineación 1:1 entre `time` y `values`.
- **Breaking:** los valores faltantes se representan como `null`; una variable no solicitada no aparece en `values` ni en `units`.
- **Breaking:** se eliminan `UNITS` y las conversiones de unidades. Cada bloque expone las unidades crudas de Open-Meteo y `currentUnits` las del bloque actual.
- **Breaking:** `timezone` por defecto pasa de `"America/Sao_Paulo"` a `"auto"`.
- **Breaking:** `current` solo se incluye si se solicita explícitamente; no hay parámetros current por defecto y los valores solicitados ausentes se representan como `null`.
- **Breaking:** `past_minutely_15` y `forecast_minutely_15` se validan como enteros entre 0 y 8832 y entre 0 y 1536, respectivamente.
- **Breaking:** validación previa más estricta de rangos, fechas y horas (`start_hour`/`end_hour` y `start_minutely_15`/`end_minutely_15` dentro de `start_date`/`end_date`), `models`, `elevation`, unidades y `cell_selection`; un parámetro inválido devuelve `FetchError` con `status: 400`, `type: "warning"` y `errorType: "api_error"` sin llamar a la API.
- **Breaking:** `useWeather` deja de exponer `currentDay`, `pastDays` y `forecast`; `currentHour` es un `WeatherPoint<HourlyValues>` y el store persiste con versión `3` solo `autoRefresh`. Los datos y parámetros persistidos por versiones anteriores se descartan y hay que volver a consultar.
- El store ignora respuestas y errores de solicitudes superadas mediante un `requestId` creciente, invalida solicitudes en vuelo cuando responde la caché y solo actualiza `fetchParams`/`lastFetchTime` tras una respuesta exitosa.
- `useWeather` usa selectores atómicos del store.
- Se actualizan los exports públicos a los enums, tipos, selectores e `isFetchError` del contrato v2.
- Se sincroniza `docs/UPGRADE_GUIDE.md` con la migración v1.2.1 → v2.0.0.

### Eliminado

- `UNITS`, `DEFAULT_CURRENT_PARAMS`, `StructureWeatherData`, `DailyWeatherData`, `HourlyWeatherData`, `CurrentWeatherData`, `WeatherValue`, `DateValue`, `TextValue` y `UVData`.

## [1.2.1] - 2026-12-19

### Cambiado

- Se elimina un alias de import interno no usado (`@/`) y se limpia la configuración huérfana de resolución de paths (`tsc-alias` y `tscpaths.json`), sin cambios en la API pública.
- Se exporta `./package.json` en `exports` del paquete para facilitar tooling.
- Se normaliza el orden de las secciones del `CHANGELOG.md`.

### Corregido

- Se agregan los códigos WMO 96, 97 y 99 en `WMO_WEATHER_CODES` y `WeatherDescriptions`, evitando descripciones `undefined` para tormentas con granizo y tormenta fuerte.

## [1.2.0] - 2026-12-18

### Añadido

- `UvRiskLevels` y `WeatherDescriptions` se exportan como valores reales en runtime; también se exportan los tipos `CellSelection`, `TemperatureUnit`, `WindSpeedUnit` y `PrecipitationUnit`.
- Nuevos parámetros opcionales de consulta: `models`, `cell_selection`, `elevation`, `temperature_unit`, `wind_speed_unit`, `precipitation_unit`, `past_hours`, `forecast_hours`, `past_minutely_15`, `forecast_minutely_15`, `start_hour`, `end_hour`, `start_minutely_15` y `end_minutely_15`.
- Unión discriminada por `mode` con campos `never` para los parámetros exclusivos del modo opuesto.
- Validación previa a la solicitud HTTP de rangos (`past_days` 0-92, `forecast_days` 0-16), fechas y horas, enteros positivos, unidades, `cell_selection`, `elevation` y `models`; los parámetros inválidos devuelven un `FetchError` con `status: 400`, `type: "warning"` y `errorType: "api_error"` sin llamar a la API.
- `useWeather` usa selectores atómicos y recalcula `currentHour` al cambiar la hora local; `getCurrentHourWeather` acepta un parámetro opcional `nowMs`.
- Se incluyen `docs/` y `CHANGELOG.md` en el paquete publicado y se añade el script `test:package` para verificar los exports runtime de `dist/index.esm.js` y `dist/index.cjs`.

### Cambiado

- El cliente mantiene `timeformat=unixtime` fijo (no expuesto) y `timezone: "America/Sao_Paulo"` como valor por defecto; los parámetros nuevos son opcionales y no rompen la API existente.

### Corregido

- `repository.url` en `package.json` apunta al repositorio correcto para evitar advertencias de normalización al empaquetar.
- Documentación sincronizada con la API real (`types.md`, `constants.md`, referencias de `fetchWeather`, `useWeather` y `useWeatherStore`, `usage.md` y `README.md`).

## [1.1.1] - 2026-12-18

### Añadido

- `StructureWeatherData.utcOffsetSeconds`, `current.interval`, `*_units`, `utc_offset_seconds` y bloques opcionales en los tipos de respuesta crudos de la API.

### Cambiado

- `daily.day`, `sunrise`, `sunset`, `hour.hour` y `current.time` ahora representan los instantes absolutos correctos para la zona horaria solicitada; `daily.day` corresponde a la medianoche local (antes era medianoche UTC para fechas `YYYY-MM-DD`). Los consumidores que comparan estas fechas deben usar los instantes directamente.

### Corregido

- Las fechas se solicitan con `timeformat=unixtime` y se resuelven como instantes absolutos con el `utc_offset_seconds` de la respuesta; las cadenas wall-clock sin offset ya no se interpretan en la zona horaria del runtime. Corrige horas desplazadas, huecos vacíos al inicio del día y `current.time`.
- Los datos `hourly` se agrupan por día local en una sola pasada O(N), sin llamadas `toLocaleString` por elemento.
- El auto-refresh calcula la próxima medianoche local a partir de `utcOffsetSeconds`, mantiene un único timer, lo cancela con `setAutoRefresh(false)` y se reprograma después del primer fetch.
- `getCurrentHourWeather` selecciona la hora local actual con `utcOffsetSeconds` (o `timezone` vía `Intl` si falta) en lugar de comparar horas en la zona horaria del runtime.
- `DailyParams.Et0ReferenceEvapotranspiration` ahora envía `et0_fao_evapotranspiration` (el valor anterior era rechazado con HTTP 400).
- Las respuestas de error de la API conservan `reason` en `FetchError.info`; los errores 429, 408, `TypeError` de red y los fallos del adaptador se clasifican de forma consistente, y el timer de timeout siempre se limpia.
- Los bloques `hourly`/`daily` ausentes ya no lanzan excepciones en el adaptador.

## [1.1.0] - 2026-06-25

### Added

- `forecast_length` and `time_interval` query modes for `fetchWeather`.
- `current` parameter support with the Open-Meteo current weather fields.
- Expanded hourly, daily, and current parameter enums to match Open-Meteo.
- Optional structured `current` data in the weather response.

### Changed

- Documentation updated to describe both query modes and the expanded parameter set.

## [1.0.1] - 2026-03-29

### Fixed

- Export enums (HourlyParams, DailyParams, MessageType, ErrorType) as runtime values, not type-only exports.
- This fixes runtime errors when trying to use enum values in fetchWeather calls.

## [1.0.0] - 2026-03-28

### Added

- Initial public release of @i-giann/open-meteo-wrapper.
- React hook API via useWeather.
- Zustand store integration via useWeatherStore.
- Weather service API via fetchWeather.
- TypeScript type exports for weather models.

### Packaging

- Publish-ready dist build output (ESM + CJS + type declarations).
- npm export map and Node engine constraints.
