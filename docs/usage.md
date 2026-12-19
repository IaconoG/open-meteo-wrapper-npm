# Uso de Open Meteo Wrapper

## Información sobre el hook `useWeather`

`useWeather` nos permite obtener datos meteorológicos de la API Open-Meteo. El hook utiliza un almacenamiento global con Zustand para almacenar los datos meteorológicos. Utilizando `useWeather`, podemos acceder a los datos meteorológicos y a la función `fetchWeather` para obtener nuevos datos.

### Uso Avanzado con `useWeather` (Type Safe con Enums)

```typescript
import { useWeather, HourlyParams, DailyParams } from "@i-giann/open-meteo-wrapper";

function WeatherComponent() {
  const { data, isLoading, error, fetchWeather } = useWeather();

  const handleFetchWeather = async () => {
    await fetchWeather({
      latitude: 40.7128,
      longitude: -74.006,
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
          <p>Temperatura: {data.currentDay.temperatureMax?.value}°C</p>
          <p>Condición: {data.currentDay.weatherDescription?.value}</p>
        </div>
      )}
    </div>
  );
}
```

## Información sobre el servicio `fetchWeather`

`fetchWeather` es un servicio que permite obtener datos meteorológicos de la API Open-Meteo. Acepta parámetros como `latitude`, `longitude`, `hourly`, `daily`, `current`, `timezone`, `mode`, `past_days`, `forecast_days`, `past_hours`, `forecast_hours`, `past_minutely_15`, `forecast_minutely_15`, `start_date`, `end_date`, `start_hour`, `end_hour`, `start_minutely_15`, `end_minutely_15`, `models`, `cell_selection`, `elevation`, `temperature_unit`, `wind_speed_unit` y `precipitation_unit`. Los parámetros de rango disponibles dependen del modo (`forecast_length` o `time_interval`); consulta la referencia de [`fetchWeather`](./api-reference/fetchWeather.md) para los límites y la validación.
El servicio devuelve un objeto `StructureWeatherData` con valores `{ value, unit }` o un `FetchError` si la consulta no es válida o la API falla.

### Uso Avanzado con `fetchWeather` (Type Safe con Enums)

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

Salida esperada:

```json
{
  "latitude": 40.7128,
  "longitude": -74.006,
  "timezone": "America/Sao_Paulo",
  "currentDay": {
    "day": { "value": "2026-12-18T03:00:00.000Z", "unit": "iso8601" },
    "temperatureMax": { "value": 25, "unit": "ºC" },
    "temperatureMin": { "value": 18, "unit": "ºC" },
    "hourly": [
      {
        "hour": { "value": "2026-12-18T03:00:00.000Z", "unit": "iso8601" },
        "temperature": { "value": 22, "unit": "ºC" },
        "weatherCode": { "value": 0, "unit": "wmo code" },
        "weatherDescription": { "value": "Cielo despejado", "unit": "text" }
      }
    ]
  },
  "pastDay": [],
  "forecast": []
}
```

> Las fechas del ejemplo son instantes absolutos; las propiedades numéricas y textuales siempre se envuelven en `{ value, unit }`.

#### Ejemplo 2: Parámetros opcionales con enums

```typescript
import {
  fetchWeather,
  HourlyParams,
  DailyParams,
} from "@i-giann/open-meteo-wrapper";

async function getWeatherWithOptions() {
  const weatherData = await fetchWeather({
    latitude: 40.7128,
    longitude: -74.006,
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
    timezone: "America/New_York",
    past_days: 1,
  });

  if ("error" in weatherData) {
    console.error("Error:", weatherData.error);
    return;
  }

  console.log(weatherData);
}

getWeatherWithOptions();
```

Salida esperada:

```json
{
  "latitude": 40.7128,
  "longitude": -74.006,
  "timezone": "America/New_York",
  "currentDay": {
    "day": { "value": "2026-12-18T05:00:00.000Z", "unit": "iso8601" },
    "temperatureMax": { "value": 15, "unit": "ºC" },
    "temperatureMin": { "value": 5, "unit": "ºC" },
    "hourly": [
      {
        "hour": { "value": "2026-12-18T05:00:00.000Z", "unit": "iso8601" },
        "temperature": { "value": 10, "unit": "ºC" },
        "precipitation": { "value": 0, "unit": "mm" },
        "relativeHumidity": { "value": 65, "unit": "%" },
        "wind": {
          "speed": { "value": 8, "unit": "km/h" },
          "direction": { "value": 180, "unit": "°" }
        }
      }
    ]
  },
  "pastDay": [],
  "forecast": []
}
```
