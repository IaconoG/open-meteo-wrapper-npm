# Uso de Open Meteo Wrapper

## Información sobre el hook `useWeather`

`useWeather` permite obtener datos meteorológicos de la API Open-Meteo. El hook utiliza un almacenamiento global con
Zustand y expone `data`, `current`, `currentHour`, el estado de la solicitud, la acción `fetchWeather` y las acciones
`setAutoRefresh` y `clearError`.

### Uso avanzado con `useWeather` (Type Safe con Enums)

```typescript
import {
  useWeather,
  CurrentParams,
  HourlyParams,
  DailyParams,
} from "@i-giann/open-meteo-wrapper";

function WeatherComponent() {
  const { data, isLoading, error, fetchWeather } = useWeather();

  const handleFetchWeather = async () => {
    await fetchWeather({
      latitude: 40.7128,
      longitude: -74.006,
      current: [CurrentParams.Temperature, CurrentParams.WeatherCode],
      hourly: [
        HourlyParams.Temperature,
        HourlyParams.Precipitation,
        HourlyParams.WindSpeed,
      ],
      daily: [
        DailyParams.TemperatureMax,
        DailyParams.TemperatureMin,
        DailyParams.Sunrise,
        DailyParams.Sunset,
      ],
    });
  };

  return (
    <div>
      <button onClick={handleFetchWeather} disabled={isLoading}>
        {isLoading ? "Cargando..." : "Obtener Clima"}
      </button>
      {error && (
        <div style={{ color: "red" }}>
          Error ({error.type}): {error.error}
        </div>
      )}
      {data && (
        <div>
          <p>
            Temperatura actual: {data.current?.temperature_2m ?? "—"}{" "}
            {data.currentUnits?.temperature_2m}
          </p>
          <p>
            Código meteorológico: {data.current?.weather_code ?? "—"}
          </p>
        </div>
      )}
    </div>
  );
}
```

## Información sobre el servicio `fetchWeather`

`fetchWeather` permite obtener datos meteorológicos de la API Open-Meteo. Acepta `latitude`, `longitude`,
`minutely_15`, `hourly`, `daily`, `current`, `timezone`, `mode`, los rangos de `forecast_length`, los rangos de
`time_interval`, `models`, `cell_selection`, `elevation`, `temperature_unit`, `wind_speed_unit` y
`precipitation_unit`. Acepta además un segundo argumento opcional `options` con `client` y `adapter` para inyectar
implementaciones personalizadas (por ejemplo, en tests). Consulta la referencia de
[`fetchWeather`](./api-reference/fetchWeather.md) para los límites, las opciones y la validación.

El servicio devuelve un `WeatherResponse` o un `FetchError` si la consulta no es válida o la API falla. En
`WeatherResponse`, las series `minutely15`, `hourly` y `daily` son `TimeSeries` con `resolution`, `intervalSeconds`
(cuando aplica), `time` en epoch seconds, `values` alineados 1:1 (con `null` en los huecos reales) y `units` crudas
de Open-Meteo. `current` es un bloque plano con `time` y solo existe si se solicita.

`minutely_15` no se pide por defecto y su disponibilidad depende de la ubicación y de los `models` solicitados: los
datos nativos de 15 minutos provienen de NOAA RRFS en Norteamérica y de DWD ICON-D2 / ICON-D2 RUC y Météo-France
AROME en partes de Europa central; donde solo hay datos horarios, Open-Meteo interpola a 15 minutos. Los rangos
`past_minutely_15`/`forecast_minutely_15` se cuentan en pasos de 15 minutos (96 = 1 día). El offset
`utcOffsetSeconds` es fijo por request y no aplica cambios de horario de verano dentro del rango.

### Uso avanzado con `fetchWeather` (Type Safe con Enums)

Estos ejemplos muestran cómo configurar parámetros opcionales y la estructura de la salida esperada.

#### Ejemplo 1: Parámetros básicos

```typescript
import {
  fetchWeather,
  HourlyParams,
  DailyParams,
} from "@i-giann/open-meteo-wrapper";

async function getBasicWeather() {
  const weatherData = await fetchWeather({
    latitude: 40.7128,
    longitude: -74.006,
    hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
    daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
  });

  if ("error" in weatherData) {
    console.error("Error:", weatherData.error);
    return;
  }

  console.log(weatherData);
}

getBasicWeather();
```

Salida esperada (resumida):

```json
{
  "latitude": 40.7128,
  "longitude": -74.006,
  "timezone": "America/New_York",
  "utcOffsetSeconds": -18000,
  "hourly": {
    "resolution": "hourly",
    "intervalSeconds": 3600,
    "time": [1797562800, 1797566400],
    "values": {
      "temperature_2m": [22, 23],
      "weather_code": [0, 1]
    },
    "units": {
      "temperature_2m": "°C",
      "weather_code": "wmo code"
    }
  },
  "daily": {
    "resolution": "daily",
    "time": [1797562800],
    "values": {
      "temperature_2m_max": [25],
      "temperature_2m_min": [18]
    },
    "units": {
      "temperature_2m_max": "°C",
      "temperature_2m_min": "°C"
    }
  }
}
```

> `time` son instantes absolutos en epoch seconds. Los valores no se envuelven en `{ value, unit }`; las unidades se
> consultan en el objeto `units` de cada serie.

#### Ejemplo 2: Parámetros opcionales con enums

```typescript
import {
  fetchWeather,
  CurrentParams,
  HourlyParams,
  DailyParams,
  Minutely15Params,
} from "@i-giann/open-meteo-wrapper";

async function getWeatherWithOptions() {
  const weatherData = await fetchWeather({
    latitude: 40.7128,
    longitude: -74.006,
    minutely_15: [Minutely15Params.Temperature, Minutely15Params.Precipitation],
    hourly: [
      HourlyParams.Temperature,
      HourlyParams.Precipitation,
      HourlyParams.RelativeHumidity,
      HourlyParams.WindSpeed,
    ],
    daily: [
      DailyParams.TemperatureMax,
      DailyParams.TemperatureMin,
      DailyParams.Sunrise,
      DailyParams.Sunset,
    ],
    current: [CurrentParams.Temperature, CurrentParams.WeatherCode],
    timezone: "America/New_York",
    temperature_unit: "fahrenheit",
    past_days: 1,
    forecast_minutely_15: 96, // 96 pasos de 15 minutos = 1 día
  });

  if ("error" in weatherData) {
    console.error("Error:", weatherData.error);
    return;
  }

  console.log(weatherData);
}

getWeatherWithOptions();
```

Salida esperada (resumida; se omiten algunos bloques):

```json
{
  "latitude": 40.7128,
  "longitude": -74.006,
  "timezone": "America/New_York",
  "utcOffsetSeconds": -18000,
  "current": {
    "time": 1797574500,
    "intervalSeconds": 900,
    "temperature_2m": 10,
    "weather_code": 0
  },
  "currentUnits": {
    "time": "unixtime",
    "interval": "seconds",
    "temperature_2m": "°F",
    "weather_code": "wmo code"
  },
  "minutely15": {
    "resolution": "minutely_15",
    "intervalSeconds": 900,
    "time": [1797574500, 1797575400],
    "values": {
      "temperature_2m": [10, 10.2],
      "precipitation": [0, 0.1]
    },
    "units": {
      "temperature_2m": "°F",
      "precipitation": "mm"
    }
  },
  "hourly": {
    "resolution": "hourly",
    "intervalSeconds": 3600,
    "time": [1797562800],
    "values": {
      "temperature_2m": [10],
      "precipitation": [0],
      "relative_humidity_2m": [65],
      "wind_speed_10m": [8]
    },
    "units": {
      "temperature_2m": "°F",
      "precipitation": "mm",
      "relative_humidity_2m": "%",
      "wind_speed_10m": "km/h"
    }
  }
}
```

> Las unidades del ejemplo son ilustrativas: el adaptador refleja las unidades crudas que devuelve Open-Meteo para
> la consulta. Los bloques no solicitados no aparecen en la respuesta.
