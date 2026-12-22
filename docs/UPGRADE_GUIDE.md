# Guía de Actualización

## v1.2.1 → v2.0.0

### ¿Qué cambió?

v2.0.0 es una versión **breaking** que normaliza el contrato de respuesta y elimina las capas de conveniencia de v1. El código que lee los datos de `fetchWeather`, `useWeather` o `useWeatherStore` debe actualizarse.

- **`WeatherResponse` reemplaza a `StructureWeatherData`.** `fetchWeather` devuelve `WeatherResponse | FetchError`. Los bloques `minutely15`, `hourly` y `daily` son `TimeSeries<TValues>` con `resolution`, `intervalSeconds` (cuando aplica), `time`, `values` y `units`.
- **Timestamps en epoch seconds.** `time` es un `number` (segundos desde epoch) en lugar de `Date`. `utcOffsetSeconds` es el offset fijo de la zona horaria resuelto al momento del request; los cambios de horario de verano dentro del rango no se aplican al agrupamiento por día local.
- **`null` y variables ausentes.** Un hueco real de la API se conserva como `null` alineado 1:1 con `time`; una variable no solicitada no aparece en `values` ni en `units`. Desaparecen los contenedores `WeatherValue`, `DateValue` y `TextValue`.
- **Unidades crudas.** Se eliminan `UNITS` y las conversiones de unidades. Cada serie expone las unidades crudas de Open-Meteo en `units` y el bloque actual en `currentUnits`. Por ejemplo, `visibility` queda en metros y `daylight_duration` en segundos.
- **`current` solo se incluye si se solicita.** No hay parámetros current por defecto. Los valores faltantes son `null` y el bloque tiene una forma plana (`temperature_2m`, `weather_code`, etc.).
- **`minutely_15`.** Nueva serie opcional `minutely15` con `Minutely15Params`. No se solicita por defecto y no tiene variables por defecto. Los rangos `past_minutely_15`/`forecast_minutely_15` y `start_minutely_15`/`end_minutely_15` se cuentan en pasos de 15 minutos y requieren al menos una variable.
- **Sin `pastDay`, `currentDay` ni `forecast`.** Usa los selectores puros exportados: `selectDayView`, `selectCurrent`, `selectPast` y `selectFuture` (más los helpers de bajo nivel documentados en la [referencia de selectores](./api-reference/selectors.md)).
- **`useWeather`.** Expone `current` (el bloque `current` de `WeatherResponse`), mantiene `currentHour` pero ahora es un `WeatherPoint<HourlyValues>`, y deja de exponer `currentDay`, `pastDays` y `forecast`. Usa selectores atómicos del store.
- **Store v3.** El store persiste con versión `3` **solo** `autoRefresh`. Los datos, parámetros y timestamps guardados por versiones anteriores se descartan al migrar; después de actualizar hay que volver a llamar a `fetchWeather` para tener datos.
- **Validación más estricta.** Antes de llamar a la API se validan rangos (`past_days` 0-92, `forecast_days` 0-16, `past_hours` 1-2208, `forecast_hours` 1-384, `past_minutely_15` 0-8832, `forecast_minutely_15` 0-1536), fechas y horas (incluyendo que `start_hour`/`end_hour` y `start_minutely_15`/`end_minutely_15` caigan dentro de `start_date`/`end_date`), `models`, `elevation`, unidades, `cell_selection`, variables permitidas y que los rangos `minutely_15` incluyan variables. Un parámetro inválido devuelve `FetchError` con `status: 400`, `type: "warning"` y `errorType: "api_error"` sin hacer la petición HTTP.
- **Guardas de concurrencia y caché.** El store usa un `requestId` creciente: si una respuesta o un error de una solicitud anterior llega después de una más reciente, se descarta. Una consulta resuelta por caché invalida solicitudes en vuelo y deja `loading` en `false`. `fetchParams` y `lastFetchTime` solo se actualizan tras una respuesta exitosa; un `FetchError` conserva los datos anteriores.
- **`isFetchError`.** Guard exportado para discriminar `WeatherResponse` de `FetchError` sin lanzar excepciones. `"error" in result` sigue funcionando.
- **`timezone` por defecto `"auto"`.** Antes era `"America/Sao_Paulo"`. Si dependías de ese valor, pásalo explícitamente.

### Tabla antes/después

| Aspecto                       | v1.2.1                                                             | v2.0.0                                                                                       |
| ----------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Retorno de `fetchWeather`     | `StructureWeatherData \| FetchError`                               | `WeatherResponse \| FetchError`                                                              |
| Bloques de datos              | `current?`, `pastDay`, `currentDay`, `forecast`                    | `current?`, `minutely15?`, `hourly?`, `daily?` (`TimeSeries`)                                |
| Acceso a un valor             | `currentDay.temperatureMax.value`                                  | `daily.values.temperature_2m_max[0]`                                                         |
| Unidades                      | `currentDay.temperatureMax.unit` / `UNITS`                         | `daily.units.temperature_2m_max` / `currentUnits.temperature_2m`                             |
| Tiempo                        | `Date` (`DateValue`)                                               | epoch seconds (`number`) + `utcOffsetSeconds`                                                |
| Huecos y variables no pedidas | objetos anidados                                                   | `null` alineado 1:1; variable ausente no aparece                                             |
| Bloque `current`              | `CurrentWeatherData` anidado; se pedía por defecto                 | `CurrentWeather` plano; solo si se solicita                                                  |
| `minutely_15`                 | no existía                                                         | `minutely15?: TimeSeries<Minutely15Values>`; opt-in                                          |
| Vistas por día/período        | `pastDay`, `currentDay`, `forecast`                                | `selectPast`, `selectDayView`, `selectCurrent`, `selectFuture`                               |
| `useWeather`                  | `currentDay`, `pastDays`, `forecast`, `currentHour` anidado        | `current`, `currentHour: WeatherPoint<HourlyValues>`; sin `currentDay`/`pastDays`/`forecast` |
| Persistencia del store        | sin versión; `data`, `fetchParams`, `lastFetchTime`, `autoRefresh` | versión `3`; solo `autoRefresh`                                                              |
| `timezone` por defecto        | `"America/Sao_Paulo"`                                              | `"auto"`                                                                                     |
| Validación                    | rangos y parámetros básicos                                        | rangos, fechas, horas, `models`, `elevation`, unidades, `cell_selection` y variables         |
| Concurrencia                  | la última respuesta podía pisar el estado                          | `requestId` descarta respuestas y errores obsoletos                                          |
| Discriminar error             | `"error" in result`                                                | `isFetchError(result)` o `"error" in result`                                                 |
| Unidades                      | `UNITS` y conversiones silenciosas                                 | unidades crudas de Open-Meteo, sin conversiones                                              |

### Ejemplos de migración

#### 1. Bloque `current`

Antes:

```typescript
const result = await fetchWeather({
  latitude: -34.6,
  longitude: -58.4,
  current: [CurrentParams.Temperature],
});

if ("error" in result) {
  throw new Error(result.error);
}

console.log(
  result.current?.temperature?.value,
  result.current?.temperature?.unit,
);
```

Después:

```typescript
import {
  fetchWeather,
  isFetchError,
  CurrentParams,
} from "@i-giann/open-meteo-wrapper";

const result = await fetchWeather({
  latitude: -34.6,
  longitude: -58.4,
  current: [CurrentParams.Temperature],
});

if (isFetchError(result)) {
  throw new Error(result.error);
}

console.log(
  result.current?.temperature_2m,
  result.currentUnits?.temperature_2m,
);
```

Si antes confiabas en los parámetros `current` por defecto (`weather_code`, `temperature_2m`, `relative_humidity_2m`, `apparent_temperature`), ahora debes pasarlos explícitamente:

```typescript
const result = await fetchWeather({
  latitude: -34.6,
  longitude: -58.4,
  current: [
    CurrentParams.WeatherCode,
    CurrentParams.Temperature,
    CurrentParams.RelativeHumidity,
    CurrentParams.ApparentTemperature,
  ],
});
```

#### 2. Series, días y selectores

Antes:

```typescript
const { currentDay, forecast } = useWeather();

const max = currentDay?.temperatureMax?.value ?? null;
const firstHourTemp = forecast?.[0]?.hourly?.[0]?.temperature?.value ?? null;
```

Después:

```typescript
import {
  selectDayView,
  selectFuture,
  useWeather,
} from "@i-giann/open-meteo-wrapper";

const { data } = useWeather();

const today = data?.daily
  ? selectDayView(data.daily, "2025-01-01", data.utcOffsetSeconds)
  : null;
const max = today?.values.temperature_2m_max?.[0] ?? null;

const future = data?.hourly
  ? selectFuture(data.hourly, Date.now(), data.utcOffsetSeconds)
  : null;
const firstHourTemp = future?.values.temperature_2m?.[0] ?? null;
```

Para el punto actual de una serie o de una respuesta completa también puedes usar `selectCurrent(data)` o `getCurrentSeriesPoint(serie, nowMs, offsetSeconds)`.

#### 3. Unidades y timestamps

Antes:

```typescript
const unit = currentDay.temperatureMax?.unit;
const day = currentDay.day?.value; // Date
```

Después:

```typescript
const unit = data?.daily?.units.temperature_2m_max;
const dayEpochSeconds = data?.daily?.time[0]; // number (epoch seconds)
```

`utcOffsetSeconds` es el offset fijo del request. Si necesitas una fecha local con horario de verano, convierte el epoch con `data.timezone` en tu aplicación.

#### 4. `current` y `currentHour` en `useWeather`

Antes:

```typescript
const { currentHour } = useWeather();
const temperature = currentHour?.temperature?.value;
```

Después:

```typescript
const { current, currentHour } = useWeather();
const currentTemperature = current?.temperature_2m ?? null; // number | null
const hourTemperature = currentHour?.values.temperature_2m ?? null;
```

#### 5. Persistencia del store

No requiere cambios de código, pero después de actualizar el almacenamiento local anterior se migra a la versión `3` descartando `data`, `fetchParams` y `lastFetchTime`. El primer render no tiene datos: vuelve a llamar a `fetchWeather` (o deja que tu efecto inicial lo haga) para refetchear. Solo `autoRefresh` se conserva.

#### 6. `timezone` por defecto

Antes:

```typescript
await fetchWeather({ latitude: -23.55, longitude: -46.63 });
// timezone implícito: "America/Sao_Paulo"
```

Después:

```typescript
// El valor por defecto ahora es "auto" (según las coordenadas).
await fetchWeather({ latitude: -23.55, longitude: -46.63 });

// Si necesitas el comportamiento anterior, indícalo:
await fetchWeather({
  latitude: -23.55,
  longitude: -46.63,
  timezone: "America/Sao_Paulo",
});
```

#### 7. `minutely_15`

Antes no existía. Ahora es opt-in y los rangos se cuentan en pasos de 15 minutos (96 = 1 día):

```typescript
import {
  fetchWeather,
  Minutely15Params,
  WeatherQueryMode,
} from "@i-giann/open-meteo-wrapper";

const result = await fetchWeather({
  latitude: -34.6,
  longitude: -58.4,
  minutely_15: [Minutely15Params.Precipitation, Minutely15Params.Temperature],
  mode: WeatherQueryMode.ForecastLength,
  past_minutely_15: 96,
  forecast_minutely_15: 96,
});
```

La disponibilidad de datos nativos de 15 minutos depende de la ubicación y de los `models` solicitados; donde solo hay datos horarios, Open-Meteo interpola a 15 minutos.

### Compatibilidad

| Aspecto                        | v1.2.1                               | v2.0.0                                           |
| ------------------------------ | ------------------------------------ | ------------------------------------------------ |
| **Contrato de respuesta**      | `StructureWeatherData`               | `WeatherResponse` (breaking)                     |
| **`useWeather`**               | `currentDay`, `pastDays`, `forecast` | `current`, `currentHour` y selectores (breaking) |
| **Persistencia del store**     | datos y parámetros guardados         | versión `3`, solo `autoRefresh` (breaking)       |
| **Default de `timezone`**      | `"America/Sao_Paulo"`                | `"auto"` (breaking si dependías del anterior)    |
| **`minutely_15`**              | ❌                                   | ✅                                               |
| **Selectores puros**           | ❌                                   | ✅                                               |
| **`isFetchError`**             | ❌                                   | ✅                                               |
| **Validación previa estricta** | parcial                              | ✅ completa                                      |

## v1.1.1 → v1.2.0

### ¿Qué cambió?

v1.2.0 es una versión **no breaking** con nuevas capacidades y mejoras internas:

- `UvRiskLevels` y `WeatherDescriptions` ahora se exportan como **valores reales en runtime** (además de sus tipos). También se exportan los tipos `CellSelection`, `TemperatureUnit`, `WindSpeedUnit` y `PrecipitationUnit`.
- `fetchWeather` acepta parámetros opcionales adicionales: `models`, `cell_selection`, `elevation`, `temperature_unit`, `wind_speed_unit`, `precipitation_unit`, `past_hours`, `forecast_hours`, `past_minutely_15`, `forecast_minutely_15`, `start_hour`, `end_hour`, `start_minutely_15` y `end_minutely_15`.
- Los parámetros exclusivos de cada modo están tipados con `never` en el modo opuesto (`forecast_length` vs `time_interval`).
- Antes de llamar a la API se validan rangos, fechas, horas, unidades, `cell_selection`, `elevation` y `models`. Un parámetro inválido devuelve un `FetchError` con `status: 400`, `type: "warning"` y `errorType: "api_error"` sin realizar la petición HTTP.
- `useWeather` usa selectores atómicos (evita re-renders por cambios no seleccionados del store) y recalcula `currentHour` en cada cambio de hora local.
- `getCurrentHourWeather` acepta un instante de referencia opcional `nowMs`.
- La documentación (`docs/` y `CHANGELOG.md`) se incluye en el paquete publicado.

### ¿Requiere cambios en mi código?

No. Los valores por defecto se mantienen (`timezone: "America/Sao_Paulo"`, `timeformat=unixtime` fijo y los mismos parámetros `hourly`/`daily`/`current` predeterminados). Puedes actualizar sin modificar tu código:

```bash
npm install @i-giann/open-meteo-wrapper@latest
```

Si deseas aprovechar las novedades, puedes usar los nuevos parámetros y enums:

```typescript
import {
  fetchWeather,
  WeatherQueryMode,
  WeatherDescriptions,
  HourlyParams,
} from "@i-giann/open-meteo-wrapper";

const result = await fetchWeather({
  latitude: 40.7128,
  longitude: -74.006,
  mode: WeatherQueryMode.ForecastLength,
  hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
  forecast_hours: 12,
  models: ["ecmwf_ifs025"],
  cell_selection: "nearest",
  elevation: 120,
  temperature_unit: "fahrenheit",
  wind_speed_unit: "mph",
  precipitation_unit: "inch",
});

if ("error" in result) {
  console.error(result.error);
} else {
  console.log(WeatherDescriptions.clear_sky);
  console.log(result);
}
```

### Ejemplo de validación

```typescript
const result = await fetchWeather({
  latitude: 40.7128,
  longitude: -74.006,
  past_days: 93, // fuera del rango 0-92
});

if ("error" in result) {
  // status: 400, type: "warning", errorType: "api_error"
  console.error(result.error, result.info);
}
```

### Compatibilidad

| Aspecto                              | v1.1.1 | v1.2.0 |
| ------------------------------------ | ------ | ------ |
| **API existente (`fetchWeather`)**   | ✅     | ✅     |
| **Valores por defecto**              | ✅     | ✅     |
| **Nuevos parámetros opcionales**     | ❌     | ✅     |
| **Enums UV/WMO en runtime**          | ❌     | ✅     |
| **`currentHour` en cambios de hora** | ❌     | ✅     |
| **Docs incluidas en el paquete**     | ❌     | ✅     |

## v1.0.0 → v1.0.1

### ¿Qué cambió?

En v1.0.1, se exportan los enums (`HourlyParams`, `DailyParams`, `MessageType`, `ErrorType`) como **valores reales en runtime**, no solo como tipos TypeScript.

### ¿Por qué importa?

En v1.0.0, los enums se exportaban como type-only exports, lo que causaba errores en runtime:

```typescript
// ❌ v1.0.0 - FALLA EN RUNTIME
import { HourlyParams } from "@i-giann/open-meteo-wrapper";

fetchWeather({
  hourly: [HourlyParams.Temperature], // ReferenceError: HourlyParams is not defined
});
```

En v1.0.1, los enums funcionan correctamente:

```typescript
// ✅ v1.0.1 - FUNCIONA
import { HourlyParams } from "@i-giann/open-meteo-wrapper";

fetchWeather({
  hourly: [HourlyParams.Temperature], // ✓ Funciona perfectamente
});
```

### Cómo actualizar

1. **Actualiza el paquete:**

```bash
npm update @i-giann/open-meteo-wrapper
# o
npm install @i-giann/open-meteo-wrapper@latest
```

2. **Actualiza tu código para usar enums**:

```typescript
import {
  fetchWeather,
  HourlyParams,
  DailyParams,
} from "@i-giann/open-meteo-wrapper";

fetchWeather({
  latitude: 40.7128,
  longitude: -74.006,
  hourly: [HourlyParams.Temperature, HourlyParams.Precipitation],
  daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
});
```

### Beneficios de actualizar

| Aspecto                              | v1.0.0        | v1.0.1        |
| ------------------------------------ | ------------- | ------------- |
| **Enums en runtime**                 | ❌ No         | ✅ Sí         |
| **Type safety**                      | ⚠️ Parcial    | ✅ Completo   |
| **Autocomplete IDE**                 | ⚠️ Solo tipos | ✅ Completo   |
| **Validación en tiempo compilación** | ❌ No         | ✅ Sí         |
| **Errores en runtime**               | ❌ Posibles   | ✅ Imposibles |

### Compatibilidad

⚠️ **Se requiere actualización de código para evitar errores en runtime.**

- Migra `hourly` y `daily` para usar `HourlyParams` y `DailyParams`.
- Evita usar strings literales en ejemplos y código nuevo.
- La forma recomendada y soportada es con enums exportados.

### Enums disponibles

#### `HourlyParams`

```typescript
import { HourlyParams } from "@i-giann/open-meteo-wrapper";

// Todos estos están disponibles como autocomplete:
HourlyParams.Temperature;
HourlyParams.RelativeHumidity;
HourlyParams.DewPoint;
HourlyParams.ApparentTemperature;
HourlyParams.PrecipitationProbability;
HourlyParams.Precipitation;
HourlyParams.Rain;
HourlyParams.Snowfall;
HourlyParams.SnowDepth;
HourlyParams.WeatherCode;
HourlyParams.PressureMsl;
HourlyParams.CloudCover;
HourlyParams.Visibility;
HourlyParams.WindSpeed;
HourlyParams.WindDirection;
HourlyParams.UvIndex;
HourlyParams.IsDay;
```

#### `DailyParams`

```typescript
import { DailyParams } from "@i-giann/open-meteo-wrapper";

DailyParams.TemperatureMax;
DailyParams.TemperatureMin;
DailyParams.Sunrise;
DailyParams.Sunset;
DailyParams.DaylightDuration;
```

#### `MessageType`

```typescript
import { MessageType } from "@i-giann/open-meteo-wrapper";

MessageType.SUCCESS; // "success"
MessageType.ERROR; // "error"
MessageType.WARNING; // "warning"
MessageType.INFO; // "info"
```

#### `ErrorType`

```typescript
import { ErrorType } from "@i-giann/open-meteo-wrapper";

ErrorType.NETWORK_ERROR; // "network_error"
ErrorType.API_ERROR; // "api_error"
ErrorType.DATA_ERROR; // "data_error"
ErrorType.UNKNOWN_ERROR; // "unknown_error"
```

### Ejemplos de migración

#### Ejemplo 1: Hook de React

```typescript
import {
  useWeather,
  HourlyParams,
  DailyParams,
} from "@i-giann/open-meteo-wrapper";

useEffect(() => {
  fetchWeather({
    latitude: 40.7128,
    longitude: -74.006,
    hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
    daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
  });
}, []);
```

#### Ejemplo 2: Servicio puro

```typescript
import { fetchWeather, HourlyParams } from "@i-giann/open-meteo-wrapper";

const result = await fetchWeather({
  latitude: 40.7128,
  longitude: -74.006,
  hourly: [HourlyParams.Temperature, HourlyParams.Precipitation],
});
```

#### Ejemplo 3: Manejo de errores

```typescript
// ❌ Antes (sin tipos para ErrorType)
if ("error" in result) {
  console.error(`Error: ${result.error}`);
}

// ✅ Después (con tipos de error)
import { ErrorType } from "@i-giann/open-meteo-wrapper";

if ("error" in result) {
  if (result.errorType === ErrorType.NETWORK_ERROR) {
    console.error("Problema de conexión");
  } else if (result.errorType === ErrorType.API_ERROR) {
    console.error("Error de la API de Open-Meteo");
  }
}
```

### Preguntas frecuentes

**P: ¿Es obligatorio actualizar a v1.0.1?**

R: Sí, es la versión recomendada para evitar errores en runtime y usar enums correctamente en `hourly` y `daily`.

**P: ¿Perderé compatibilidad si actualizo?**

R: Debes migrar a enums en `hourly` y `daily` para evitar errores en runtime y mantener tipado correcto.

**P: ¿Hay cambios de API?**

R: No cambian las funciones públicas, pero sí se corrige el modo de exportación de enums para su uso en runtime.

**P: ¿Debo cambiar todos mis strings literales a enums?**

R: Sí, se recomienda migrar completamente a enums para evitar inconsistencias y errores en runtime.

### Soporte

Si tienes problemas durante la actualización, abre un issue en:
https://github.com/IaconoG/open-meteo-wrapper-npm/issues
