# Guía de Tipos para la API de Clima

Este documento describe el contrato v2 de `@i-giann/open-meteo-wrapper`: los parámetros de consulta, los enums
exportados y la forma normalizada de `WeatherResponse`.

## Contrato de respuesta

`fetchWeather` devuelve `Promise<WeatherResponse | FetchError>`:

- `WeatherResponse` contiene solo los bloques solicitados que la API devolvió.
- Cada bloque (`minutely15`, `hourly`, `daily`) es una `TimeSeries` con `time` y `values` alineados 1:1.
- `time` son instantes absolutos en **epoch seconds**. El cliente siempre envía `timeformat=unixtime`.
- `utcOffsetSeconds` es el offset de la zona horaria resuelto por Open-Meteo al momento del request y se mantiene
  fijo en toda la respuesta. Los cambios de horario de verano dentro del rango solicitado no se aplican; para
  conversiones locales con DST usa `timezone` en tu aplicación.
- Un valor ausente en la API se representa como `null`; nunca se rellena ni se fabrica.
- Una variable no solicitada no aparece en `values` ni en `units`.
- Las unidades son las crudas de Open-Meteo (`minutely_15_units`, `hourly_units`, `daily_units`,
  `current_units`). No hay conversiones silenciosas ni una constante `UNITS`.
- `current` solo existe si se solicita explícitamente con `current` y la API devuelve el bloque. No tiene valores
  por defecto.

## Fetch Weather types

### FetchWeatherProps

`FetchWeatherProps` es una unión discriminada por `mode`:

- `ForecastLengthFetchWeatherProps`: modo `forecast_length` (por defecto).
- `TimeIntervalFetchWeatherProps`: modo `time_interval`.

#### Campos comunes

<!-- prettier-ignore-start -->
| Propiedad | Tipo | Opcional | Descripción |
| --------- | ---- | -------- | ----------- |
| `latitude` | number | No | Latitud entre -90 y 90. |
| `longitude` | number | No | Longitud entre -180 y 180. |
| `minutely_15` | Minutely15Params[] | Sí | Variables del bloque `minutely_15`. No se solicita por defecto. |
| `hourly` | HourlyParams[] | Sí | Variables por hora. Por defecto `temperature_2m`, `weather_code`. |
| `daily` | DailyParams[] | Sí | Variables diarias. Por defecto `temperature_2m_max`, `temperature_2m_min`. |
| `current` | CurrentParams[] | Sí | Variables del bloque `current`. Sin valor por defecto. |
| `timezone` | string | Sí | Zona horaria de la consulta. Por defecto `auto`. |
| `models` | string[] | Sí | Identificadores de modelos de Open-Meteo. |
| `cell_selection` | CellSelection | Sí | `land`, `sea` o `nearest`. |
| `elevation` | number | Sí | Elevación para el downscaling estadístico. |
| `temperature_unit` | TemperatureUnit | Sí | `celsius` o `fahrenheit`. |
| `wind_speed_unit` | WindSpeedUnit | Sí | `kmh`, `ms`, `mph` o `kn`. |
| `precipitation_unit` | PrecipitationUnit | Sí | `mm` o `inch`. |
<!-- prettier-ignore-end -->

#### Modo `forecast_length`

<!-- prettier-ignore-start -->
| Propiedad | Tipo | Opcional | Descripción |
| --------- | ---- | -------- | ----------- |
| `mode` | WeatherQueryMode.ForecastLength | Sí | Modo por defecto. |
| `past_days` | number | Sí | Días pasados (entero entre 0 y 92). Por defecto 0. |
| `forecast_days` | number | Sí | Días de pronóstico (entero entre 0 y 16). Por defecto 7. |
| `past_hours` | number | Sí | Horas pasadas (entero entre 1 y 2208). |
| `forecast_hours` | number | Sí | Horas de pronóstico (entero entre 1 y 384). |
| `past_minutely_15` | number | Sí | Pasos de 15 minutos pasados (entero entre 0 y 8832). |
| `forecast_minutely_15` | number | Sí | Pasos de 15 minutos de pronóstico (entero entre 0 y 1536). |
<!-- prettier-ignore-end -->

#### Modo `time_interval`

<!-- prettier-ignore-start -->
| Propiedad | Tipo | Opcional | Descripción |
| --------- | ---- | -------- | ----------- |
| `mode` | WeatherQueryMode.TimeInterval | No | Activa el modo por intervalo. |
| `start_date` | string | No | Fecha de inicio `YYYY-MM-DD`. |
| `end_date` | string | No | Fecha de fin `YYYY-MM-DD`. |
| `start_hour` | string | Sí | Inicio por hora `YYYY-MM-DDTHH:mm`. |
| `end_hour` | string | Sí | Fin por hora `YYYY-MM-DDTHH:mm`. |
| `start_minutely_15` | string | Sí | Inicio 15-minutal `YYYY-MM-DDTHH:mm`. |
| `end_minutely_15` | string | Sí | Fin 15-minutal `YYYY-MM-DDTHH:mm`. |
<!-- prettier-ignore-end -->

### Validación

`fetchWeather` valida los parámetros antes de llamar a la API. Si algo es inválido devuelve un `FetchError` con
`status: 400`, `type: "warning"` y `errorType: "api_error"`, sin realizar la solicitud HTTP.

- `latitude` y `longitude`: números finitos dentro de sus rangos.
- `timezone`: cadena no vacía.
- `mode`: `forecast_length` o `time_interval`.
- `past_days`: entero entre 0 y 92.
- `forecast_days`: entero entre 0 y 16.
- `past_hours` (1-2208) y `forecast_hours` (1-384): enteros en ese rango.
- `past_minutely_15` (0-8832) y `forecast_minutely_15` (0-1536): enteros en ese rango.
- `start_date` y `end_date`: fechas existentes `YYYY-MM-DD`, con `start_date <= end_date`.
- `start_hour`, `end_hour`, `start_minutely_15` y `end_minutely_15`: fechas y horas válidas
  `YYYY-MM-DDTHH:mm`, dentro de `start_date`/`end_date` y con inicio no posterior al fin cuando ambos están
  presentes.
- Si se especifica un rango `minutely_15`, `minutely_15` debe incluir al menos una variable.
- `models`: arreglo no vacío de identificadores no vacíos.
- `elevation`: número finito.
- `cell_selection`, `temperature_unit`, `wind_speed_unit` y `precipitation_unit`: valores permitidos por sus tipos.
- `minutely_15`, `hourly`, `daily` y `current`: arreglos de variables válidas de sus enums.

### Opciones de `fetchWeather`

```typescript
fetchWeather(
  params: FetchWeatherProps,
  options?: {
    client?: IWeatherApiClient;
    adapter?: IWeatherAdapter;
  },
): Promise<WeatherResponse | FetchError>;
```

`client` y `adapter` permiten inyectar implementaciones personalizadas del cliente HTTP y del adaptador de
respuesta. Si se omiten, se usan `OpenMeteoClient` y `OpenMeteoAdapter`. Las interfaces `IWeatherApiClient` e
`IWeatherAdapter` no se exportan desde el entrypoint principal; se aceptan de forma estructural.

### CellSelection y unidades

```typescript
export type CellSelection = "land" | "sea" | "nearest";
export type TemperatureUnit = "celsius" | "fahrenheit";
export type WindSpeedUnit = "kmh" | "ms" | "mph" | "kn";
export type PrecipitationUnit = "mm" | "inch";
```

## Enums de parámetros

### Minutely15Params

Variables disponibles para `minutely_15`. Open-Meteo devuelve estos datos cada 15 minutos.

| Propiedad                  | Valor Open-Meteo            |
| -------------------------- | --------------------------- |
| `Temperature`              | `temperature_2m`            |
| `RelativeHumidity`         | `relative_humidity_2m`      |
| `DewPoint`                 | `dew_point_2m`              |
| `ApparentTemperature`      | `apparent_temperature`      |
| `PrecipitationProbability` | `precipitation_probability` |
| `Precipitation`            | `precipitation`             |
| `Rain`                     | `rain`                      |
| `Showers`                  | `showers`                   |
| `Snowfall`                 | `snowfall`                  |
| `SnowDepth`                | `snow_depth`                |
| `WeatherCode`              | `weather_code`              |
| `PressureMsl`              | `pressure_msl`              |
| `SurfacePressure`          | `surface_pressure`          |
| `CloudCover`               | `cloud_cover`               |
| `Visibility`               | `visibility`                |
| `WindSpeed`                | `wind_speed_10m`            |
| `WindDirection`            | `wind_direction_10m`        |
| `WindGusts`                | `wind_gusts_10m`            |
| `UvIndex`                  | `uv_index`                  |
| `IsDay`                    | `is_day`                    |

`minutely_15` no se solicita por defecto y no tiene variables por defecto. Los rangos
`past_minutely_15`/`forecast_minutely_15` y `start_minutely_15`/`end_minutely_15` se expresan en pasos de
15 minutos (96 = 1 día) y requieren al menos una variable en `minutely_15`.

La disponibilidad de datos nativos de 15 minutos depende de la ubicación y de los `models` solicitados: NOAA RRFS
cubre Norteamérica y DWD ICON-D2 / ICON-D2 RUC y Météo-France AROME cubren partes de Europa central. Donde el
modelo solo publica datos horarios, Open-Meteo interpola a intervalos de 15 minutos; esos valores no son
observaciones nativas. El offset `utcOffsetSeconds` es fijo por request, por lo que los cambios de horario de
verano dentro del rango no se reflejan en el agrupamiento por día local.

### HourlyParams

Variables disponibles para `hourly`.

| Propiedad                  | Valor Open-Meteo            |
| -------------------------- | --------------------------- |
| `Temperature`              | `temperature_2m`            |
| `RelativeHumidity`         | `relative_humidity_2m`      |
| `DewPoint`                 | `dew_point_2m`              |
| `ApparentTemperature`      | `apparent_temperature`      |
| `PrecipitationProbability` | `precipitation_probability` |
| `Precipitation`            | `precipitation`             |
| `Rain`                     | `rain`                      |
| `Showers`                  | `showers`                   |
| `Snowfall`                 | `snowfall`                  |
| `SnowDepth`                | `snow_depth`                |
| `WeatherCode`              | `weather_code`              |
| `PressureMsl`              | `pressure_msl`              |
| `SurfacePressure`          | `surface_pressure`          |
| `CloudCover`               | `cloud_cover`               |
| `Visibility`               | `visibility`                |
| `WindSpeed`                | `wind_speed_10m`            |
| `WindDirection`            | `wind_direction_10m`        |
| `WindGusts`                | `wind_gusts_10m`            |
| `UvIndex`                  | `uv_index`                  |
| `IsDay`                    | `is_day`                    |

### DailyParams

Variables disponibles para `daily`.

| Propiedad                        | Valor Open-Meteo              |
| -------------------------------- | ----------------------------- |
| `TemperatureMax`                 | `temperature_2m_max`          |
| `TemperatureMin`                 | `temperature_2m_min`          |
| `ApparentTemperatureMax`         | `apparent_temperature_max`    |
| `ApparentTemperatureMin`         | `apparent_temperature_min`    |
| `PrecipitationSum`               | `precipitation_sum`           |
| `RainSum`                        | `rain_sum`                    |
| `SnowfallSum`                    | `snowfall_sum`                |
| `PrecipitationHours`             | `precipitation_hours`         |
| `WeatherCode`                    | `weather_code`                |
| `Sunrise`                        | `sunrise`                     |
| `Sunset`                         | `sunset`                      |
| `DaylightDuration`               | `daylight_duration`           |
| `SunshineDuration`               | `sunshine_duration`           |
| `WindSpeed10mMax`                | `wind_speed_10m_max`          |
| `WindGusts10mMax`                | `wind_gusts_10m_max`          |
| `WindDirection10mDominant`       | `wind_direction_10m_dominant` |
| `ShortwaveRadiationSum`          | `shortwave_radiation_sum`     |
| `Et0ReferenceEvapotranspiration` | `et0_fao_evapotranspiration`  |
| `UvIndexMax`                     | `uv_index_max`                |
| `UvIndexClearSkyMax`             | `uv_index_clear_sky_max`      |

### CurrentParams

Variables disponibles para `current`.

| Propiedad             | Valor Open-Meteo       |
| --------------------- | ---------------------- |
| `WeatherCode`         | `weather_code`         |
| `WindSpeed`           | `wind_speed_10m`       |
| `WindDirection`       | `wind_direction_10m`   |
| `WindGusts`           | `wind_gusts_10m`       |
| `CloudCover`          | `cloud_cover`          |
| `Temperature`         | `temperature_2m`       |
| `RelativeHumidity`    | `relative_humidity_2m` |
| `ApparentTemperature` | `apparent_temperature` |
| `IsDay`               | `is_day`               |
| `Precipitation`       | `precipitation`        |
| `Rain`                | `rain`                 |
| `Snowfall`            | `snowfall`             |
| `Showers`             | `showers`              |
| `SurfacePressure`     | `surface_pressure`     |
| `PressureMsl`         | `pressure_msl`         |

## Tipos de respuesta

### WeatherResponse

`WeatherResponse`: resultado normalizado de una consulta exitosa.

<!-- prettier-ignore-start -->
| Propiedad | Tipo | Opcional | Descripción |
| --------- | ---- | -------- | ----------- |
| `latitude` | number | No | Latitud devuelta por Open-Meteo. |
| `longitude` | number | No | Longitud devuelta por Open-Meteo. |
| `timezone` | string | No | Zona horaria de la respuesta. |
| `utcOffsetSeconds` | number | No | Offset fijo de la zona horaria en segundos, resuelto al momento del request. |
| `elevation` | number | Sí | Elevación devuelta por la API. |
| `current` | CurrentWeather | Sí | Bloque actual, solo si se solicitó y existe. |
| `currentUnits` | CurrentUnits | Sí | Unidades crudas del bloque actual. |
| `minutely15` | TimeSeries<Minutely15Values> | Sí | Serie de 15 minutos, solo si se solicitó y existe. |
| `hourly` | TimeSeries<HourlyValues> | Sí | Serie horaria, solo si se solicitó y existe. |
| `daily` | TimeSeries<DailyValues> | Sí | Serie diaria, solo si se solicitó y existe. |
<!-- prettier-ignore-end -->

### TimeSeries

```typescript
export type SeriesResolution = "minutely_15" | "hourly" | "daily";

export type SeriesValues<TValues> = Partial<{
  [K in keyof TValues]: Array<number | null>;
}>;

export type SeriesUnits<TValues> = Partial<
  Record<keyof TValues & string, string>
>;

export interface TimeSeries<TValues> {
  resolution: SeriesResolution;
  intervalSeconds?: number;
  time: number[];
  values: SeriesValues<TValues>;
  units: SeriesUnits<TValues>;
}
```

- `time`: epoch seconds, ordenados como los devuelve la API.
- `values`: cada variable solicitada es un arreglo de la misma longitud que `time`; los huecos son `null`.
- `units`: unidad cruda por variable solicitada. Puede ser una cadena vacía (por ejemplo `uv_index`).
- `intervalSeconds`: `900` para `minutely_15` y `3600` para `hourly`; `daily` no lo incluye.

### Valores por resolución

`Minutely15Values`, `HourlyValues` y `DailyValues` definen las claves numéricas disponibles. Los valores de la API
se conservan sin conversiones: por ejemplo `visibility` en metros, `daylight_duration` en segundos y
`precipitation` en milímetros según la unidad solicitada.

| Tipo               | Claves                                  |
| ------------------ | --------------------------------------- |
| `Minutely15Values` | Las 20 variables de `Minutely15Params`. |
| `HourlyValues`     | Las 20 variables de `HourlyParams`.     |
| `DailyValues`      | Las 20 variables de `DailyParams`.      |

### CurrentWeather

Bloque plano con `time` en epoch seconds. Solo incluye las variables solicitadas; si la API no devuelve una
variable solicitada, su valor es `null`.

```typescript
export interface CurrentWeather {
  time: number;
  intervalSeconds?: number;
  weather_code?: number | null;
  wind_speed_10m?: number | null;
  wind_direction_10m?: number | null;
  wind_gusts_10m?: number | null;
  cloud_cover?: number | null;
  temperature_2m?: number | null;
  relative_humidity_2m?: number | null;
  apparent_temperature?: number | null;
  is_day?: number | null;
  precipitation?: number | null;
  rain?: number | null;
  snowfall?: number | null;
  showers?: number | null;
  surface_pressure?: number | null;
  pressure_msl?: number | null;
}
```

`CurrentUnits` es `Partial<Record<CurrentParams | "time" | "interval", string>>` y solo incluye las claves
solicitadas más `time`/`interval` cuando la API las devuelve.

### WeatherPoint y WindData

```typescript
export type WeatherPointValues<TValues> = Partial<{
  [K in keyof TValues]: TValues[K] | null;
}>;

export interface WeatherPoint<TValues> {
  time: number;
  values: WeatherPointValues<TValues>;
}

export interface WindData {
  speed?: number;
  direction?: number;
  gusts?: number;
}
```

`WeatherPoint` conserva la alineación temporal de una serie en un índice. `WindData` solo incluye las
propiedades que la API aportó; `speed` no se fabrica si no existe.

### FetchError

`FetchError`: estructura de error devuelta por `fetchWeather`.

| Propiedad   | Tipo        | Opcional | Descripción                                                                              |
| ----------- | ----------- | -------- | ---------------------------------------------------------------------------------------- |
| `error`     | string      | No       | Descripción del error.                                                                   |
| `status`    | number      | Sí       | Código de estado HTTP del error.                                                         |
| `type`      | MessageType | No       | Tipo de mensaje del error.                                                               |
| `errorType` | ErrorType   | No       | Tipo de error.                                                                           |
| `info`      | string      | Sí       | Información adicional; en errores de la API incluye el `reason` devuelto por Open-Meteo. |

### WeatherDescriptions y UvRiskLevels

`WeatherDescriptions` y `UvRiskLevels` se exportan como enums runtime.

```typescript
export enum UvRiskLevels {
  UNKNOWN = "Desconocido",
  LOW = "Bajo",
  MODERATE = "Moderado",
  HIGH = "Alto",
}
```

`WeatherDescriptions` contiene las descripciones en español de los códigos WMO, desde `clear_sky` hasta
`thunderstorm_heavy_hail`. Consulta la lista completa en el código fuente o en la referencia de constantes.

## Ejemplos

### Consulta con `minutely_15` y `current`

```typescript
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
  Minutely15Params,
  WeatherQueryMode,
  fetchWeather,
} from "@i-giann/open-meteo-wrapper";

const result = await fetchWeather({
  latitude: -34.6,
  longitude: -58.4,
  minutely_15: [
    Minutely15Params.Temperature,
    Minutely15Params.Precipitation,
    Minutely15Params.Visibility,
  ],
  hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
  daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
  current: [CurrentParams.Temperature, CurrentParams.WeatherCode],
  timezone: "America/Argentina/Buenos_Aires",
  mode: WeatherQueryMode.ForecastLength,
  past_minutely_15: 1,
  forecast_minutely_15: 1,
});
```

### Respuesta normalizada

```typescript
import type { WeatherResponse } from "@i-giann/open-meteo-wrapper";

const exampleWeatherResponse: WeatherResponse = {
  latitude: -34.6,
  longitude: -58.4,
  timezone: "America/Argentina/Buenos_Aires",
  utcOffsetSeconds: -10800,
  elevation: 23,
  current: {
    time: 1797574500,
    intervalSeconds: 900,
    temperature_2m: 19.3,
    weather_code: 81,
  },
  currentUnits: {
    time: "unixtime",
    interval: "seconds",
    temperature_2m: "°C",
    weather_code: "wmo code",
  },
  minutely15: {
    resolution: "minutely_15",
    intervalSeconds: 900,
    time: [1797574500, 1797575400],
    values: {
      temperature_2m: [20.3, null],
      precipitation: [0, 0.2],
      visibility: [4820, 5000],
    },
    units: {
      temperature_2m: "°C",
      precipitation: "mm",
      visibility: "m",
    },
  },
  hourly: {
    resolution: "hourly",
    intervalSeconds: 3600,
    time: [1797562800, 1797566400],
    values: {
      temperature_2m: [21.4, 23.2],
      weather_code: [1, 2],
    },
    units: {
      temperature_2m: "°C",
      weather_code: "wmo code",
    },
  },
  daily: {
    resolution: "daily",
    time: [1797562800],
    values: {
      temperature_2m_max: [28.5],
      temperature_2m_min: [18.2],
    },
    units: {
      temperature_2m_max: "°C",
      temperature_2m_min: "°C",
    },
  },
};
```
