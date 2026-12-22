# API Reference - Open Meteo Wrapper

## Services

### `fetchWeather`

El servicio `fetchWeather` permite obtener datos meteorológicos de la API Open-Meteo de manera programática. Es útil
cuando se necesita obtener datos sin utilizar hooks.

#### Parámetros

<!-- prettier-ignore-start -->
| Nombre | Tipo | Descripción |
| ------ | ---- | ----------- |
| `latitude` | `number` | Latitud de la ubicación (entre -90 y 90). |
| `longitude` | `number` | Longitud de la ubicación (entre -180 y 180). |
| `minutely_15` | `Minutely15Params[]` | (Opcional) Variables cada 15 minutos. Sin valor por defecto. |
| `hourly` | `HourlyParams[]` | (Opcional) Variables por hora. Valor por defecto: `temperature_2m`, `weather_code`. |
| `daily` | `DailyParams[]` | (Opcional) Variables diarias. Valor por defecto: `temperature_2m_max`, `temperature_2m_min`. |
| `current` | `CurrentParams[]` | (Opcional) Variables actuales. Sin valor por defecto; el bloque solo se devuelve si se solicita. |
| `timezone` | `string` | (Opcional) Zona horaria. Valor por defecto: `auto` (resuelta por Open-Meteo según las coordenadas). |
| `mode` | `WeatherQueryMode` | (Opcional) Modo de consulta. Valor por defecto: `forecast_length`. |
| `past_days` | `number` | (Opcional) Días pasados (entero 0-92). Valor por defecto: `0`. Válido en modo `forecast_length`. |
| `forecast_days` | `number` | (Opcional) Días de pronóstico (entero 0-16). Valor por defecto: `7`. Válido en modo `forecast_length`. |
| `past_hours` | `number` | (Opcional) Horas pasadas (entero 1-2208). Válido en modo `forecast_length`. |
| `forecast_hours` | `number` | (Opcional) Horas de pronóstico (entero 1-384). Válido en modo `forecast_length`. |
| `past_minutely_15` | `number` | (Opcional) Pasos de 15 minutos pasados (entero 0-8832). Válido en modo `forecast_length`. |
| `forecast_minutely_15` | `number` | (Opcional) Pasos de 15 minutos de pronóstico (entero 0-1536). Válido en modo `forecast_length`. |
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

`timeformat` no se expone: el cliente siempre solicita `timeformat=unixtime`. Los timestamps de las series y de
`current.time` son epoch seconds.

Las unidades se devuelven crudas desde Open-Meteo en `minutely15.units`, `hourly.units`, `daily.units` y
`currentUnits`. El adaptador no convierte valores ni mantiene una tabla `UNITS`.

#### Opciones

`fetchWeather` acepta un segundo argumento opcional `options`:

```typescript
fetchWeather(
  params: FetchWeatherProps,
  options?: {
    client?: IWeatherApiClient;
    adapter?: IWeatherAdapter;
  },
): Promise<WeatherResponse | FetchError>;
```

- `client`: implementación de `IWeatherApiClient` para reemplazar el cliente HTTP (`OpenMeteoClient`) que realiza la
  petición.
- `adapter`: implementación de `IWeatherAdapter` para reemplazar el adaptador (`OpenMeteoAdapter`) que normaliza la
  respuesta cruda.

Ambas interfaces se usan de forma estructural y no se exportan desde el entrypoint principal. Si se omiten, se usan
`OpenMeteoClient` y `OpenMeteoAdapter`. Es útil para tests o para inyectar un proveedor distinto.

#### Modos de consulta

- `forecast_length`: usa `past_days` y `forecast_days` (o `past_hours`, `forecast_hours`,
  `past_minutely_15`, `forecast_minutely_15`) para delimitar la consulta.
- `time_interval`: usa `start_date` y `end_date` (obligatorias) para pedir un rango exacto, con soporte opcional
  para `start_hour`/`end_hour` y `start_minutely_15`/`end_minutely_15`.

Si no se especifica `mode`, se asume `forecast_length`. Los parámetros exclusivos de un modo no se envían en el
otro.

#### Validación

Antes de realizar la solicitud HTTP se validan:

- `latitude` y `longitude` como números finitos dentro de sus rangos.
- `timezone` no vacío, `mode` permitido, `models` no vacío, `elevation` finito, unidades y `cell_selection`.
- `past_days` (0-92) y `forecast_days` (0-16).
- `past_hours` (1-2208) y `forecast_hours` (1-384).
- `past_minutely_15` (0-8832) y `forecast_minutely_15` (0-1536).
- Fechas y horas del modo `time_interval`, incluyendo `start_date <= end_date`, el orden inicio/fin, y que
  `start_hour`/`end_hour` y `start_minutely_15`/`end_minutely_15` caigan dentro de `start_date`/`end_date`.
- `minutely_15`, `hourly`, `daily` y `current` como arreglos de variables válidas de sus enums.
- Que `minutely_15` tenga variables cuando se especifica un rango `minutely_15`.

Si un parámetro es inválido, `fetchWeather` devuelve un `FetchError` con `status: 400`, `type: "warning"`,
`errorType: "api_error"` y el detalle en `info`, sin llamar a la API.

#### Disponibilidad de `minutely_15`

- Los datos nativos de 15 minutos dependen de la ubicación y de los `models` solicitados: NOAA RRFS cubre
  Norteamérica; DWD ICON-D2 / ICON-D2 RUC y Météo-France AROME cubren partes de Europa central.
- Donde el modelo solo publica datos horarios, Open-Meteo interpola a intervalos de 15 minutos; esos valores no
  son observaciones nativas de 15 minutos.
- `past_minutely_15` y `forecast_minutely_15` se cuentan en pasos de 15 minutos (96 = 1 día), con máximos de 8832
  y 1536. Si se especifica un rango `minutely_15`, `minutely_15` debe incluir al menos una variable.
- `utcOffsetSeconds` es fijo por request: los cambios de horario de verano dentro del rango no se aplican al
  agrupamiento por día local.

#### Retorno

El servicio devuelve `Promise<WeatherResponse | FetchError>`.

`WeatherResponse` contiene solo los bloques solicitados que la API devolvió:

- `minutely15`, `hourly` y `daily` son `TimeSeries` con `resolution`, `intervalSeconds` (`900` para `minutely_15`
  y `3600` para `hourly`; `daily` no lo incluye), `time` (epoch seconds), `values` alineados 1:1 y `units` crudas.
- Un hueco real de la API se conserva como `null`; una variable no solicitada no aparece.
- `current` es un bloque plano con `time` y solo existe si se solicita. Sus valores faltantes son `null` y
  `currentUnits` incluye las unidades de las variables solicitadas.
- `elevation` solo aparece si la API lo devuelve.
- `utcOffsetSeconds` es el offset fijo resuelto al momento del request; los cambios de DST dentro del rango no se
  aplican al agrupamiento por día local.

#### Ejemplo de uso

```typescript
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
  Minutely15Params,
  fetchWeather,
} from "@i-giann/open-meteo-wrapper";

const result = await fetchWeather({
  latitude: 40.7128,
  longitude: -74.006,
  minutely_15: [Minutely15Params.Temperature, Minutely15Params.Precipitation],
  hourly: [HourlyParams.Temperature, HourlyParams.Precipitation],
  daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
  current: [CurrentParams.Temperature, CurrentParams.WeatherCode],
});

if ("error" in result) {
  console.error("Error:", result.error);
} else {
  console.log(result.minutely15?.time);
  console.log(result.hourly?.values.temperature_2m);
  console.log(result.current?.temperature_2m);
}
```

```typescript
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
  WeatherQueryMode,
  fetchWeather,
} from "@i-giann/open-meteo-wrapper";
import type { WeatherResponse } from "@i-giann/open-meteo-wrapper";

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

if (!("error" in result)) {
  const data: WeatherResponse = result;
  console.log(data);
}
```

> **Nota:** si solo se pasan `latitude` y `longitude`, se usan `hourly` y `daily` por defecto. `current` y
> `minutely_15` no se solicitan si no se indican. El modo por defecto es `forecast_length`.

### Ejemplo con más parámetros

```typescript
import {
  DailyParams,
  HourlyParams,
  WeatherQueryMode,
  fetchWeather,
} from "@i-giann/open-meteo-wrapper";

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
} else {
  console.log(result);
}
```
