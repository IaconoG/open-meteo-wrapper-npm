# @i-giann/open-meteo-wrapper

Un wrapper completo para la API de Open-Meteo que proporciona hooks de React y servicios reutilizables para obtener datos meteorológicos.

## 🌟 Características

- ✅ **Hook de React optimizado** con caché automático
- ✅ **Servicio puro** sin dependencias de React
- ✅ **TypeScript completo** con tipos seguros
- ✅ **Dos modos de consulta**: `forecast_length` y `time_interval`
- ✅ **Caché inteligente** para optimizar las llamadas a la API
- ✅ **Manejo de errores robusto**
- ✅ **Auto-refresh programable**
- ✅ **Selectores atómicos** en el hook y `currentHour` actualizado en cada cambio de hora local
- ✅ **Validación previa de parámetros** con errores estructurados
- ✅ **Enums exportados en runtime** (parámetros, modos, errores, riesgo UV y descripciones WMO)
- ✅ **Zero configuración** - funciona out-of-the-box

## 📦 Instalación

```bash
npm install @i-giann/open-meteo-wrapper
```

## 🚀 Uso Rápido

### Con React Hook (Recomendado - Type Safe)

```typescript
import { useEffect } from "react";
import { useWeather, HourlyParams, DailyParams } from "@i-giann/open-meteo-wrapper";

function WeatherComponent() {
  const { data, isLoading, error, fetchWeather } = useWeather();

  useEffect(() => {
    fetchWeather({
      latitude: 40.7128,
      longitude: -74.006,
      hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
      daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
    });
  }, []);

  if (isLoading) return <div>Cargando...</div>;
  if (error) return <div>Error: {error.error}</div>;

  return (
    <div>
      <h1>Clima Actual</h1>
      <p>Temperatura: {data?.currentDay?.temperatureMax?.value}°C</p>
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
} from "@i-giann/open-meteo-wrapper";

async function getWeatherData() {
  const result = await fetchWeather({
    latitude: 40.7128,
    longitude: -74.006,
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
  data, // Datos meteorológicos estructurados
  currentDay, // Datos del día actual
  pastDays, // Datos de días pasados
  forecast, // Pronóstico futuro
  currentHour, // Datos de la hora actual
  isLoading, // Estado de carga
  error, // Error si existe
  fetchWeather, // Función para obtener datos
  setAutoRefresh, // Configurar auto-refresh
  clearError, // Limpiar errores
} = useWeather();
```

`currentHour` se recalcula automáticamente al cambiar la hora local (usando `utcOffsetSeconds` de los datos). El hook usa selectores atómicos para no re-renderizar ante cambios de campos que no consume (por ejemplo, `lastFetchTime`).

### fetchWeather Service

```typescript
const result = await fetchWeather({
  latitude: number,           // Latitud (requerido)
  longitude: number,          // Longitud (requerido)
  hourly?: HourlyParams[],    // Parámetros por hora (por defecto: temperature_2m, weather_code)
  daily?: DailyParams[],      // Parámetros diarios (por defecto: temperature_2m_max, temperature_2m_min)
  current?: CurrentParams[],  // Parámetros current (por defecto: weather_code, temperature_2m, relative_humidity_2m, apparent_temperature)
  timezone?: string,          // Zona horaria (por defecto: America/Sao_Paulo)
  mode?: WeatherQueryMode,    // forecast_length (por defecto) o time_interval

  // Comunes opcionales
  models?: string[],          // Identificadores de modelos de Open-Meteo
  cell_selection?: CellSelection,       // land | sea | nearest
  elevation?: number,                   // Elevación para downscaling estadístico
  temperature_unit?: TemperatureUnit,   // celsius | fahrenheit
  wind_speed_unit?: WindSpeedUnit,      // kmh | ms | mph | kn
  precipitation_unit?: PrecipitationUnit, // mm | inch

  // Solo modo forecast_length (valor por defecto)
  past_days?: number,         // Entero 0-92
  forecast_days?: number,     // Entero 0-16
  past_hours?: number,        // Entero > 0
  forecast_hours?: number,    // Entero > 0
  past_minutely_15?: number,  // Entero > 0
  forecast_minutely_15?: number, // Entero > 0

  // Solo modo time_interval
  start_date?: string,        // Requerido: YYYY-MM-DD
  end_date?: string,          // Requerido: YYYY-MM-DD
  start_hour?: string,        // Opcional: YYYY-MM-DDTHH:mm
  end_hour?: string,          // Opcional: YYYY-MM-DDTHH:mm
  start_minutely_15?: string, // Opcional: YYYY-MM-DDTHH:mm
  end_minutely_15?: string,   // Opcional: YYYY-MM-DDTHH:mm
});
```

La consulta siempre envía `timeformat=unixtime` de forma interna. Antes de llamar a la API se validan los rangos, fechas, horas, unidades, `cell_selection`, `models` y `elevation`; si algo es inválido, `fetchWeather` devuelve un `FetchError` con `status: 400`, `type: "warning"` y `errorType: "api_error"` sin realizar la petición HTTP.

Cuando se usa `time_interval`, el servicio consulta la API con `start_date` y `end_date` y mantiene la forma de retorno actual. En ese caso, `currentDay` sigue apuntando al primer día del intervalo y `pastDay` queda vacío. En modo `forecast_length` (predeterminado), `currentDay` corresponde al día índice `past_days` y `forecast` a los días posteriores.

## 🎯 Parámetros Disponibles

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
- `WeatherDescriptions`: descripciones WMO en español (por ejemplo `WeatherDescriptions.clear_sky` = `"Cielo despejado"`). Consulta la lista completa en [docs/types.md](./docs/types.md#weatherdescriptions).

## 🔧 Configuración Avanzada

### Auto-refresh

```typescript
const { setAutoRefresh } = useWeather();
setAutoRefresh(true); // Actualización automática a medianoche
```

### Caché personalizado

El hook incluye caché inteligente de 10 minutos por defecto.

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
const result = await fetchWeather({ latitude: 0, longitude: 0 });

if ("error" in result) {
  console.error(`${result.type}: ${result.error}`);
  return;
}

console.log("Datos obtenidos:", result);
```

### 3. Parámetros opcionales

```typescript
fetchWeather({
  latitude: 40.7128,
  longitude: -74.006,
  timezone: "America/New_York", // Por defecto: America/Sao_Paulo
  past_days: 1, // Datos históricos
  forecast_days: 7, // Pronóstico a futuro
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
- [Guía de actualización](./docs/UPGRADE_GUIDE.md)
- [Historial de cambios](./CHANGELOG.md)

## 📄 Licencia

MIT

## 🤝 Contribuciones

¡Las contribuciones son bienvenidas! Por favor, abre un issue o pull request.
