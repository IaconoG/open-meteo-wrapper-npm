# @i-giann/open-meteo-wrapper

> TypeScript wrapper for the [Open-Meteo](https://open-meteo.com/) weather API — React hook + reusable services, typed forecast/current/minutely series, Zustand cache.

[![npm](https://img.shields.io/npm/v/%40i-giann/open-meteo-wrapper)](https://www.npmjs.com/package/@i-giann/open-meteo-wrapper)
[![license](https://img.shields.io/npm/l/%40i-giann/open-meteo-wrapper)](./LICENSE)
[![types](https://img.shields.io/badge/types-TypeScript-3178C6)](https://www.npmjs.com/package/@i-giann/open-meteo-wrapper)

Un wrapper completo para la API de Open-Meteo que proporciona un cliente Open-Meteo en TypeScript, el React hook `useWeather` y servicios reutilizables para obtener datos meteorológicos y de forecast.

## 🎯 Por qué / Qué obtienes

- **Typed Open-Meteo client**: cliente tipado con validación previa de parámetros y errores estructurados.
- **`useWeather` hook**: React hook con selectores atómicos, auto-refresh y caché con Zustand.
- **Series completas**: `minutely_15`, `hourly` y `daily` alineados en epoch seconds con huecos reales como `null`, más el bloque plano `current`.
- **No silent unit conversion**: unidades crudas de Open-Meteo por bloque, sin conversiones silenciosas.
- **ESM + CJS + types**: salida dual con declaraciones TypeScript incluidas.

## 🌟 Características

- ✅ **Hook de React optimizado** con caché automático
- ✅ **Servicio puro** sin dependencias de React
- ✅ **TypeScript completo** con tipos seguros
- ✅ **Dos modos de consulta**: `forecast_length` y `time_interval`
- ✅ **Datos cada 15 minutos** mediante `minutely_15`
- ✅ **Series alineadas** en epoch seconds con huecos reales como `null`
- ✅ **Unidades crudas de Open-Meteo** por bloque, sin conversiones silenciosas
- ✅ **Caché inteligente** para optimizar las llamadas a la API
- ✅ **Manejo de errores robusto**
- ✅ **Auto-refresh programable**
- ✅ **Selectores atómicos** en el hook y `currentHour` actualizado en cada cambio de hora local
- ✅ **Selectores puros exportados** (`selectDayView`, `selectCurrent`, `selectPast`, `selectFuture`)
- ✅ **Guard `isFetchError`** para discriminar `WeatherResponse` de `FetchError`
- ✅ **Validación previa de parámetros** con errores estructurados
- ✅ **Enums exportados en runtime** (parámetros, modos, errores, riesgo UV y descripciones WMO)
- ✅ **Zero configuración** - funciona out-of-the-box

## 📦 Instalación

```bash
npm install @i-giann/open-meteo-wrapper
pnpm add @i-giann/open-meteo-wrapper
yarn add @i-giann/open-meteo-wrapper
```

## 🚀 Uso Rápido

### Con React Hook (Recomendado - Type Safe)

```typescript
import { useEffect } from "react";
import {
  useWeather,
  CurrentParams,
  HourlyParams,
  DailyParams,
} from "@i-giann/open-meteo-wrapper";

function WeatherComponent() {
  const { data, isLoading, error, fetchWeather } = useWeather();

  useEffect(() => {
    fetchWeather({
      latitude: 40.7128,
      longitude: -74.006,
      current: [CurrentParams.Temperature, CurrentParams.WeatherCode],
      hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
      daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
    });
  }, [fetchWeather]);

  if (isLoading) return <div>Cargando...</div>;
  if (error) return <div>Error: {error.error}</div>;

  return (
    <div>
      <h1>Clima Actual</h1>
      <p>
        Temperatura: {data?.current?.temperature_2m ?? "—"}{" "}
        {data?.currentUnits?.temperature_2m}
      </p>
    </div>
  );
}
```

### Con Servicio Puro (Type Safe)

```typescript
import {
  fetchWeather,
  HourlyParams,
  DailyParams,
  Minutely15Params,
} from "@i-giann/open-meteo-wrapper";

async function getWeatherData() {
  const result = await fetchWeather({
    latitude: 40.7128,
    longitude: -74.006,
    minutely_15: [Minutely15Params.Temperature, Minutely15Params.Precipitation],
    hourly: [HourlyParams.Temperature, HourlyParams.RelativeHumidity],
    daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
  });

  if ("error" in result) {
    console.error("Error:", result.error);
    return;
  }

  console.log("Datos meteorológicos:", result);
}
```

### Con Time Interval

```typescript
import {
  fetchWeather,
  WeatherQueryMode,
  CurrentParams,
  HourlyParams,
  DailyParams,
} from "@i-giann/open-meteo-wrapper";

const result = await fetchWeather({
  latitude: 40.7128,
  longitude: -74.006,
  mode: WeatherQueryMode.TimeInterval,
  start_date: "2025-01-01",
  end_date: "2025-01-07",
  current: [CurrentParams.WeatherCode, CurrentParams.Temperature],
  hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
  daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
});
```

## 📋 API Reference

### useWeather Hook

```typescript
const {
  data, // WeatherResponse | null
  current, // CurrentWeather | null
  currentHour, // WeatherPoint<HourlyValues> | null
  isLoading, // Estado de carga
  error, // FetchError | null
  fetchWeather, // Función para obtener datos
  setAutoRefresh, // Configurar auto-refresh
  clearError, // Limpiar errores
} = useWeather();
```

`current` expone el bloque `current` del contrato v2 (solo si se solicitó). `currentHour` es el punto de la serie
horaria correspondiente a la hora local actual; incluye `time` (epoch seconds) y `values` alineados. Se recalcula
automáticamente al cambiar la hora local (usando `utcOffsetSeconds` de los datos). El hook usa selectores atómicos
para no re-renderizar ante cambios de campos que no consume (por ejemplo, `lastFetchTime` o `fetchParams`). El store
tampoco persiste `data` en el navegador; solo la configuración `autoRefresh`.

Para vistas derivadas por día, hora actual, pasado o futuro usa los selectores puros:

```typescript
import {
  selectCurrent,
  selectDayView,
  selectFuture,
  selectPast,
} from "@i-giann/open-meteo-wrapper";

const hourly = data?.hourly;
if (!hourly) return;

const today = selectDayView(hourly, "2025-01-01", data.utcOffsetSeconds);
const current = selectCurrent(data);
const nowMs = Date.now();
const past = selectPast(hourly, nowMs, data.utcOffsetSeconds);
const future = selectFuture(hourly, nowMs, data.utcOffsetSeconds);
```

Consulta la [referencia de selectores](./docs/api-reference/selectors.md) para las variantes y los selectores de
bajo nivel.

### fetchWeather Service

```typescript
const result = await fetchWeather({
  latitude: number,           // Latitud (requerido, -90 a 90)
  longitude: number,          // Longitud (requerido, -180 a 180)
  minutely_15?: Minutely15Params[], // Variables cada 15 minutos (sin valor por defecto)
  hourly?: HourlyParams[],    // Variables por hora (por defecto: temperature_2m, weather_code)
  daily?: DailyParams[],      // Variables diarias (por defecto: temperature_2m_max, temperature_2m_min)
  current?: CurrentParams[],  // Variables current (sin valor por defecto)
  timezone?: string,          // Zona horaria (por defecto: auto)
  mode?: WeatherQueryMode,    // forecast_length (por defecto) o time_interval

  // Comunes opcionales
  models?: string[],          // Identificadores de modelos de Open-Meteo
  cell_selection?: CellSelection,       // land | sea | nearest
  elevation?: number,                   // Elevación para downscaling estadístico
  temperature_unit?: TemperatureUnit,   // celsius | fahrenheit
  wind_speed_unit?: WindSpeedUnit,      // kmh | ms | mph | kn
  precipitation_unit?: PrecipitationUnit, // mm | inch

  // Solo modo forecast_length (valor por defecto)
  past_days?: number,         // Entero 0-92 (por defecto: 0)
  forecast_days?: number,     // Entero 0-16 (por defecto: 7)
  past_hours?: number,        // Entero 1-2208
  forecast_hours?: number,    // Entero 1-384
  past_minutely_15?: number,  // Entero 0-8832 (pasos de 15 min)
  forecast_minutely_15?: number, // Entero 0-1536 (pasos de 15 min)

  // Solo modo time_interval
  start_date?: string,        // Requerido: YYYY-MM-DD
  end_date?: string,          // Requerido: YYYY-MM-DD
  start_hour?: string,        // Opcional: YYYY-MM-DDTHH:mm
  end_hour?: string,          // Opcional: YYYY-MM-DDTHH:mm
  start_minutely_15?: string, // Opcional: YYYY-MM-DDTHH:mm
  end_minutely_15?: string,   // Opcional: YYYY-MM-DDTHH:mm
});
```

`fetchWeather` acepta además un segundo argumento opcional `options` con `client` y `adapter` para inyectar
implementaciones personalizadas (útil en tests o para cambiar el proveedor).

La consulta siempre envía `timeformat=unixtime` de forma interna. Antes de llamar a la API se validan `latitude`,
`longitude`, `timezone`, `mode`, los rangos de días/horas/pasos, fechas y horas, unidades, `cell_selection`,
`models`, `elevation`, las variables de `minutely_15`, `hourly`, `daily` y `current`, y que `minutely_15` incluya
variables si se pide un rango `minutely_15`; si algo es inválido, `fetchWeather` devuelve un `FetchError` con
`status: 400`, `type: "warning"` y `errorType: "api_error"` sin realizar la petición HTTP.

El resultado exitoso es `WeatherResponse`:

- `minutely15`, `hourly` y `daily` son `TimeSeries` con `resolution`, `intervalSeconds` (`900` para `minutely_15`
  y `3600` para `hourly`; `daily` no lo incluye), `time` (epoch seconds), `values` alineados 1:1 y `units` crudas
  de Open-Meteo.
- Un hueco de la API se conserva como `null` y una variable no solicitada no aparece.
- `current` es un bloque plano con `time` y solo existe si se solicita explícitamente; sus valores faltantes son
  `null`.
- `currentUnits` contiene las unidades crudas de las variables current solicitadas.
- `elevation` solo aparece si la API la devuelve.
- `utcOffsetSeconds` es el offset de la zona resuelto por Open-Meteo al momento del request y se mantiene fijo
  en toda la respuesta, incluso si el rango cruza un cambio de horario de verano. Los selectores usan ese offset
  fijo para agrupar por día local.

El `timezone` por defecto es `"auto"`, que Open-Meteo resuelve a partir de las coordenadas.

## 🎯 Parámetros Disponibles

### Parámetros cada 15 minutos (Minutely15Params)

- `Minutely15Params.Temperature` (`temperature_2m`) - Temperatura a 2m
- `Minutely15Params.RelativeHumidity` (`relative_humidity_2m`) - Humedad relativa
- `Minutely15Params.DewPoint` (`dew_point_2m`) - Punto de rocío
- `Minutely15Params.ApparentTemperature` (`apparent_temperature`) - Sensación térmica
- `Minutely15Params.PrecipitationProbability` (`precipitation_probability`) - Probabilidad de precipitación
- `Minutely15Params.Precipitation` (`precipitation`) - Precipitación
- `Minutely15Params.Rain` (`rain`) - Lluvia
- `Minutely15Params.Showers` (`showers`) - Chubascos
- `Minutely15Params.Snowfall` (`snowfall`) - Nieve
- `Minutely15Params.SnowDepth` (`snow_depth`) - Profundidad de nieve
- `Minutely15Params.WeatherCode` (`weather_code`) - Código meteorológico WMO
- `Minutely15Params.PressureMsl` (`pressure_msl`) - Presión al nivel del mar
- `Minutely15Params.SurfacePressure` (`surface_pressure`) - Presión superficial
- `Minutely15Params.CloudCover` (`cloud_cover`) - Cobertura de nubes
- `Minutely15Params.Visibility` (`visibility`) - Visibilidad
- `Minutely15Params.WindSpeed` (`wind_speed_10m`) - Velocidad del viento
- `Minutely15Params.WindDirection` (`wind_direction_10m`) - Dirección del viento
- `Minutely15Params.WindGusts` (`wind_gusts_10m`) - Ráfagas de viento
- `Minutely15Params.UvIndex` (`uv_index`) - Índice UV
- `Minutely15Params.IsDay` (`is_day`) - Indicador de día/noche

#### Disponibilidad y límites de `minutely_15`

- Los datos nativos de 15 minutos solo están disponibles para modelos de alta resolución: NOAA RRFS en
  Norteamérica y DWD ICON-D2 / ICON-D2 RUC y Météo-France AROME en partes de Europa central. La disponibilidad
  depende de la ubicación y de los `models` solicitados.
- Donde el modelo solo publica datos horarios, Open-Meteo interpola a intervalos de 15 minutos; esos valores no
  son observaciones nativas de 15 minutos.
- `minutely_15` no se solicita por defecto y no tiene variables por defecto. Si se indica un rango
  `past_minutely_15`/`forecast_minutely_15` o `start_minutely_15`/`end_minutely_15`, hay que incluir al menos una
  variable.
- `past_minutely_15` y `forecast_minutely_15` se cuentan en pasos de 15 minutos (96 pasos = 1 día), con máximos
  de 8832 y 1536 respectivamente.
- `utcOffsetSeconds` es un offset fijo por request: los cambios de horario de verano dentro del rango no se
  aplican al agrupamiento por día local.

### Parámetros Horarios (HourlyParams)

- `HourlyParams.Temperature` (`temperature_2m`) - Temperatura a 2m
- `HourlyParams.RelativeHumidity` (`relative_humidity_2m`) - Humedad relativa
- `HourlyParams.DewPoint` (`dew_point_2m`) - Punto de rocío
- `HourlyParams.ApparentTemperature` (`apparent_temperature`) - Sensación térmica
- `HourlyParams.PrecipitationProbability` (`precipitation_probability`) - Probabilidad de precipitación
- `HourlyParams.Precipitation` (`precipitation`) - Precipitación
- `HourlyParams.Rain` (`rain`) - Lluvia
- `HourlyParams.Showers` (`showers`) - Chubascos
- `HourlyParams.Snowfall` (`snowfall`) - Nieve
- `HourlyParams.SnowDepth` (`snow_depth`) - Profundidad de nieve
- `HourlyParams.WeatherCode` (`weather_code`) - Código meteorológico WMO
- `HourlyParams.PressureMsl` (`pressure_msl`) - Presión al nivel del mar
- `HourlyParams.SurfacePressure` (`surface_pressure`) - Presión superficial
- `HourlyParams.CloudCover` (`cloud_cover`) - Cobertura de nubes
- `HourlyParams.Visibility` (`visibility`) - Visibilidad
- `HourlyParams.WindSpeed` (`wind_speed_10m`) - Velocidad del viento
- `HourlyParams.WindDirection` (`wind_direction_10m`) - Dirección del viento
- `HourlyParams.WindGusts` (`wind_gusts_10m`) - Ráfagas de viento
- `HourlyParams.UvIndex` (`uv_index`) - Índice UV
- `HourlyParams.IsDay` (`is_day`) - Indicador de día/noche

### Parámetros Diarios (DailyParams)

- `DailyParams.TemperatureMax` (`temperature_2m_max`) - Temperatura máxima
- `DailyParams.TemperatureMin` (`temperature_2m_min`) - Temperatura mínima
- `DailyParams.ApparentTemperatureMax` (`apparent_temperature_max`) - Sensación térmica máxima
- `DailyParams.ApparentTemperatureMin` (`apparent_temperature_min`) - Sensación térmica mínima
- `DailyParams.PrecipitationSum` (`precipitation_sum`) - Precipitación acumulada
- `DailyParams.RainSum` (`rain_sum`) - Lluvia acumulada
- `DailyParams.SnowfallSum` (`snowfall_sum`) - Nieve acumulada
- `DailyParams.PrecipitationHours` (`precipitation_hours`) - Horas con precipitación
- `DailyParams.WeatherCode` (`weather_code`) - Código meteorológico diario
- `DailyParams.Sunrise` (`sunrise`) - Hora de salida del sol
- `DailyParams.Sunset` (`sunset`) - Hora de puesta del sol
- `DailyParams.DaylightDuration` (`daylight_duration`) - Duración del día
- `DailyParams.SunshineDuration` (`sunshine_duration`) - Duración del sol
- `DailyParams.WindSpeed10mMax` (`wind_speed_10m_max`) - Velocidad máxima del viento
- `DailyParams.WindGusts10mMax` (`wind_gusts_10m_max`) - Ráfagas máximas
- `DailyParams.WindDirection10mDominant` (`wind_direction_10m_dominant`) - Dirección dominante del viento
- `DailyParams.ShortwaveRadiationSum` (`shortwave_radiation_sum`) - Radiación de onda corta acumulada
- `DailyParams.Et0ReferenceEvapotranspiration` (`et0_fao_evapotranspiration`) - Evapotranspiración de referencia ET₀
- `DailyParams.UvIndexMax` (`uv_index_max`) - Índice UV máximo
- `DailyParams.UvIndexClearSkyMax` (`uv_index_clear_sky_max`) - Índice UV máximo con cielo despejado

### Parámetros Current (CurrentParams)

- `CurrentParams.WeatherCode` (`weather_code`) - Código meteorológico actual
- `CurrentParams.WindSpeed` (`wind_speed_10m`) - Velocidad actual del viento
- `CurrentParams.WindDirection` (`wind_direction_10m`) - Dirección actual del viento
- `CurrentParams.WindGusts` (`wind_gusts_10m`) - Ráfagas actuales
- `CurrentParams.CloudCover` (`cloud_cover`) - Cobertura de nubes
- `CurrentParams.Temperature` (`temperature_2m`) - Temperatura actual
- `CurrentParams.RelativeHumidity` (`relative_humidity_2m`) - Humedad relativa actual
- `CurrentParams.ApparentTemperature` (`apparent_temperature`) - Sensación térmica actual
- `CurrentParams.IsDay` (`is_day`) - Indicador de día/noche
- `CurrentParams.Precipitation` (`precipitation`) - Precipitación actual
- `CurrentParams.Rain` (`rain`) - Lluvia actual
- `CurrentParams.Snowfall` (`snowfall`) - Nieve actual
- `CurrentParams.Showers` (`showers`) - Chubascos actuales
- `CurrentParams.SurfacePressure` (`surface_pressure`) - Presión superficial actual
- `CurrentParams.PressureMsl` (`pressure_msl`) - Presión al nivel del mar actual

### Modos y errores

- `WeatherQueryMode.ForecastLength` (`forecast_length`) y `WeatherQueryMode.TimeInterval` (`time_interval`).
- `MessageType`: `SUCCESS` (`success`), `ERROR` (`error`), `WARNING` (`warning`), `INFO` (`info`).
- `ErrorType`: `NETWORK_ERROR` (`network_error`), `API_ERROR` (`api_error`), `DATA_ERROR` (`data_error`), `UNKNOWN_ERROR` (`unknown_error`).
- `UvRiskLevels`: `UNKNOWN` (`Desconocido`), `LOW` (`Bajo`), `MODERATE` (`Moderado`), `HIGH` (`Alto`).
- `WeatherDescriptions`: descripciones WMO en español (por ejemplo `WeatherDescriptions.clear_sky` = `"Cielo despejado"`). Consulta la lista completa en [docs/types.md](./docs/types.md#weatherdescriptions-y-uvrisklevels).

## 🔧 Configuración Avanzada

### Auto-refresh

```typescript
const { setAutoRefresh } = useWeather();
setAutoRefresh(true); // Actualización automática a medianoche
```

### Caché personalizado

El store incluye caché inteligente de 10 minutos por defecto. El store persiste solo `autoRefresh` (versión `3`
del almacenamiento); `data`, `fetchParams` y `lastFetchTime` no se guardan, así que después de recargar hay que
volver a llamar a `fetchWeather`.

## ✅ Best Practices

### 1. Usa enums para type safety

✅ **Correcto** - Con autocomplete y tipado estricto:

```typescript
import { fetchWeather, HourlyParams } from "@i-giann/open-meteo-wrapper";

fetchWeather({
  latitude: 40.7128,
  longitude: -74.006,
  hourly: [HourlyParams.Temperature, HourlyParams.Precipitation],
});
```

### 2. Manejo de errores

```typescript
import { fetchWeather, isFetchError } from "@i-giann/open-meteo-wrapper";

const result = await fetchWeather({ latitude: 0, longitude: 0 });

if (isFetchError(result)) {
  console.error(`${result.type}: ${result.error}`);
  return;
}

console.log("Datos obtenidos:", result);
```

`isFetchError` también discrimina `FetchError` de `WeatherResponse` sin lanzar excepciones; `"error" in result`
sigue funcionando.

### 3. Parámetros opcionales

```typescript
fetchWeather({
  latitude: 40.7128,
  longitude: -74.006,
  timezone: "America/New_York", // Por defecto: auto
  past_days: 1, // Datos históricos
  forecast_days: 7, // Pronóstico a futuro
  past_minutely_15: 1, // Pasos de 15 min pasados (96 = 1 día)
  forecast_minutely_15: 1, // Pasos de 15 min de pronóstico (96 = 1 día)
  minutely_15: [Minutely15Params.Precipitation],
});
```

### 4. Elegir el modo adecuado

```typescript
import { fetchWeather, WeatherQueryMode } from "@i-giann/open-meteo-wrapper";

fetchWeather({
  latitude: 40.7128,
  longitude: -74.006,
  mode: WeatherQueryMode.ForecastLength,
  past_days: 0,
  forecast_days: 7,
});

fetchWeather({
  latitude: 40.7128,
  longitude: -74.006,
  mode: WeatherQueryMode.TimeInterval,
  start_date: "2025-01-01",
  end_date: "2025-01-07",
});
```

## 🌍 Ejemplos Completos

Visita la carpeta `docs/` (incluida en el paquete publicado) para ejemplos completos y casos de uso avanzados:

- [Guía de uso](./docs/usage.md)
- [Tipos y modelos](./docs/types.md)
- [Constantes, unidades y valores por defecto](./docs/constants.md)
- [Referencia de `fetchWeather`](./docs/api-reference/fetchWeather.md)
- [Referencia de `useWeather`](./docs/api-reference/useWeather.md)
- [Referencia de `useWeatherStore`](./docs/api-reference/useWeatherStore.md)
- [Referencia de selectores puros](./docs/api-reference/selectors.md)
- [Guía de actualización](./docs/UPGRADE_GUIDE.md)
- [Historial de cambios](./CHANGELOG.md)
- [Paquete en npm](https://www.npmjs.com/package/@i-giann/open-meteo-wrapper)
- [Issues en GitHub](https://github.com/IaconoG/open-meteo-wrapper-npm/issues)

## 📄 Licencia

MIT

## 🤝 Contribuciones

¡Las contribuciones son bienvenidas! Por favor, abre un [issue](https://github.com/IaconoG/open-meteo-wrapper-npm/issues) o pull request. Consulta también el [paquete en npm](https://www.npmjs.com/package/@i-giann/open-meteo-wrapper).
