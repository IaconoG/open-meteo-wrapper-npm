# API Reference - Open Meteo Wrapper

## Services

### `fetchWeather`

El servicio `fetchWeather` permite obtener datos meteorológicos de la API Open-Meteo de manera programática. Este servicio es útil cuando se necesita obtener datos meteorológicos sin utilizar hooks.

#### Parámetros:

El servicio recibe un objeto con los siguientes parámetros:

<!-- prettier-ignore-start -->
| Nombre | Tipo | Descripción |
| ------ | ---- | ----------- |
| `latitude` | `number` | Latitud de la ubicación de la que se desean obtener los datos meteorológicos. |
| `longitude` | `number` | Longitud de la ubicación de la que se desean obtener los datos meteorológicos. |
| `hourly` | `HourlyParams[]` | (Opcional) Parámetros por hora. Valor por defecto: `temperature_2m`, `weather_code`. |
| `daily` | `DailyParams[]` | (Opcional) Parámetros por día. Valor por defecto: `temperature_2m_max`, `temperature_2m_min`. |
| `current` | `CurrentParams[]` | (Opcional) Parámetros current. Valor por defecto: `weather_code`, `temperature_2m`, `relative_humidity_2m`, `apparent_temperature`. |
| `timezone` | `string` | (Opcional) Zona horaria. Valor por defecto: `America/Sao_Paulo`. |
| `mode` | `WeatherQueryMode` | (Opcional) Modo de consulta. Valor por defecto: `forecast_length`. |
| `past_days` | `number` | (Opcional) Días pasados (entero 0-92). Válido en modo `forecast_length`. |
| `forecast_days` | `number` | (Opcional) Días de pronóstico (entero 0-16). Válido en modo `forecast_length`. |
| `past_hours` | `number` | (Opcional) Horas pasadas (entero > 0). Válido en modo `forecast_length`. |
| `forecast_hours` | `number` | (Opcional) Horas de pronóstico (entero > 0). Válido en modo `forecast_length`. |
| `past_minutely_15` | `number` | (Opcional) Días de datos 15-minutales pasados (entero > 0). Válido en modo `forecast_length`. |
| `forecast_minutely_15` | `number` | (Opcional) Días de datos 15-minutales de pronóstico (entero > 0). Válido en modo `forecast_length`. |
| `start_date` | `string` | (Requerido en `time_interval`) Fecha de inicio `YYYY-MM-DD`. |
| `end_date` | `string` | (Requerido en `time_interval`) Fecha de fin `YYYY-MM-DD`. |
| `start_hour` | `string` | (Opcional) Inicio del intervalo por hora `YYYY-MM-DDTHH:mm`. Válido en modo `time_interval`. |
| `end_hour` | `string` | (Opcional) Fin del intervalo por hora `YYYY-MM-DDTHH:mm`. Válido en modo `time_interval`. |
| `start_minutely_15` | `string` | (Opcional) Inicio del intervalo 15-minutal `YYYY-MM-DDTHH:mm`. Válido en modo `time_interval`. |
| `end_minutely_15` | `string` | (Opcional) Fin del intervalo 15-minutal `YYYY-MM-DDTHH:mm`. Válido en modo `time_interval`. |
| `models` | `string[]` | (Opcional) Identificadores de modelos de Open-Meteo. |
| `cell_selection` | `CellSelection` | (Opcional) Preferencia de celda: `land`, `sea` o `nearest`. |
| `elevation` | `number` | (Opcional) Elevación para el downscaling estadístico. |
| `temperature_unit` | `TemperatureUnit` | (Opcional) `celsius` o `fahrenheit`. |
| `wind_speed_unit` | `WindSpeedUnit` | (Opcional) `kmh`, `ms`, `mph` o `kn`. |
| `precipitation_unit` | `PrecipitationUnit` | (Opcional) `mm` o `inch`. |
<!-- prettier-ignore-end -->

`timeformat` no se expone: el cliente siempre solicita `timeformat=unixtime` para recibir timestamps absolutos. Las unidades personalizadas se reenvían a la API, pero las etiquetas `unit` del modelo de dominio siguen las constantes `UNITS` (ver [constantes](../constants.md#units)).

#### Modos de consulta

- `forecast_length`: mantiene la compatibilidad histórica con `past_days` y `forecast_days`, además de `past_hours`, `forecast_hours`, `past_minutely_15` y `forecast_minutely_15`.
- `time_interval`: usa `start_date` y `end_date` (obligatorias) para pedir un rango exacto a Open-Meteo, con soporte opcional para `start_hour`/`end_hour` y `start_minutely_15`/`end_minutely_15`.

Si no se especifica `mode`, se asume `forecast_length`. Los parámetros exclusivos de un modo no se envían en el otro.

#### Validación

Antes de realizar la solicitud HTTP, el cliente valida rangos (`past_days` 0-92, `forecast_days` 0-16), fechas y horas del intervalo, enteros positivos, `models` no vacío, unidades y `cell_selection`. Si un parámetro es inválido, `fetchWeather` devuelve un `FetchError` con `status: 400`, `type: "warning"`, `errorType: "api_error"` y el detalle en `info`, sin llamar a la API.

#### Retorno:

El servicio devuelve una promesa que resuelve en un objeto `StructureWeatherData` o en un `FetchError`.

#### Ejemplo de uso:

```javascript
import {
  fetchWeather,
  HourlyParams,
  DailyParams,
} from "@i-giann/open-meteo-wrapper";

const getWeatherData = async () => {
  try {
    const result = await fetchWeather({
      latitude: 40.7128,
      longitude: -74.006,
      hourly: [HourlyParams.Temperature, HourlyParams.Precipitation],
      daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
    });

    if ("error" in result) {
      console.error("Error:", result.error);
      return;
    }

    console.log(result);
  } catch (error) {
    console.error("Error fetching weather data:", error);
  }
};

getWeatherData();
```

```typescript
import {
  fetchWeather,
  WeatherQueryMode,
  CurrentParams,
  HourlyParams,
  DailyParams,
  StructureWeatherData,
} from "@i-giann/open-meteo-wrapper";

const getWeatherData = async (): Promise<void> => {
  try {
    const result = await fetchWeather({
      latitude: 40.7128,
      longitude: -74.006,
      mode: WeatherQueryMode.TimeInterval,
      start_date: "2025-01-01",
      end_date: "2025-01-07",
      start_hour: "2025-01-01T06:00",
      end_hour: "2025-01-07T18:00",
      current: [CurrentParams.WeatherCode, CurrentParams.Temperature],
      hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
      daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
    });

    if ("error" in result) {
      console.error("Error fetching weather data:", result.error);
      return;
    }

    const data: StructureWeatherData = result;
    console.log(data);
  } catch (error) {
    console.error("Error fetching weather data:", error);
  }
};

getWeatherData();
```

> **Nota:** En ambos ejemplos, si solo se pasan la latitud y longitud, se utilizarán parámetros predefinidos para obtener los datos meteorológicos. El modo por defecto es `forecast_length`.

### Ejemplo de uso con más parámetros (Recomendado - Type Safe):

```typescript
import {
  fetchWeather,
  HourlyParams,
  DailyParams,
  WeatherQueryMode,
  StructureWeatherData,
} from "@i-giann/open-meteo-wrapper";

const getWeatherData = async (): Promise<void> => {
  try {
    const result = await fetchWeather({
      latitude: 40.7128,
      longitude: -74.006,
      hourly: [
        HourlyParams.Temperature,
        HourlyParams.Precipitation,
        HourlyParams.RelativeHumidity,
        HourlyParams.WindSpeed,
        HourlyParams.WeatherCode,
      ],
      daily: [
        DailyParams.TemperatureMax,
        DailyParams.TemperatureMin,
        DailyParams.Sunrise,
        DailyParams.Sunset,
      ],
      timezone: "America/New_York",
      mode: WeatherQueryMode.ForecastLength,
      past_days: 2,
      forecast_days: 7,
      forecast_hours: 24,
      models: ["ecmwf_ifs025"],
      cell_selection: "nearest",
      elevation: 120,
      temperature_unit: "fahrenheit",
      wind_speed_unit: "mph",
      precipitation_unit: "inch",
    });

    if ("error" in result) {
      console.error("Error fetching weather data:", result.error);
      return;
    }

    const data: StructureWeatherData = result;
    console.log(data);
  } catch (error) {
    console.error("Error fetching weather data:", error);
  }
};

getWeatherData();
```
