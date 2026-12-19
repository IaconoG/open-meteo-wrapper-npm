# Guía de Tipos para la API de Clima

Este documento describe los tipos utilizados en la API de clima, proporcionando estructura y contexto para cada uno de
ellos.

## Tipos de valores

Los valores meteorológicos del modelo de dominio se representan con objetos que incluyen su unidad:

```typescript
export interface WeatherValue {
  value: number;
  unit: string;
}

export interface DateValue {
  value: Date;
  unit: string;
}

export interface TextValue {
  value: string;
  unit: string;
}
```

## Fetch Weather types

### FetchWeatherProps

`FetchWeatherProps`: Unión discriminada por `mode` con los parámetros necesarios para obtener los datos
meteorológicos.

<!-- prettier-ignore-start -->
| Propiedad | Tipo | Opcional | Descripción |
| --------- | ---- | -------- | ----------- |
| `latitude` | number | No | Latitud de la ubicación. |
| `longitude` | number | No | Longitud de la ubicación. |
| `hourly` | HourlyParams[] | Sí | Parámetros para los datos por hora. Por defecto `temperature_2m`, `weather_code`. |
| `daily` | DailyParams[] | Sí | Parámetros para los datos diarios. Por defecto `temperature_2m_max`, `temperature_2m_min`. |
| `current` | CurrentParams[] | Sí | Parámetros para el bloque `current`. Por defecto `weather_code`, `temperature_2m`, `relative_humidity_2m`, `apparent_temperature`. |
| `timezone` | string | Sí | Zona horaria de la ubicación. Por defecto `America/Sao_Paulo`. |
| `mode` | WeatherQueryMode | Sí | Modo de consulta: `forecast_length` o `time_interval`. Por defecto `forecast_length`. |
| `models` | string[] | Sí | Identificadores de modelos de Open-Meteo a consultar. |
| `cell_selection` | CellSelection | Sí | Preferencia de selección de celda: `land`, `sea` o `nearest`. |
| `elevation` | number | Sí | Elevación usada para el downscaling estadístico. |
| `temperature_unit` | TemperatureUnit | Sí | Unidad de temperatura: `celsius` o `fahrenheit`. |
| `wind_speed_unit` | WindSpeedUnit | Sí | Unidad de velocidad del viento: `kmh`, `ms`, `mph` o `kn`. |
| `precipitation_unit` | PrecipitationUnit | Sí | Unidad de precipitación: `mm` o `inch`. |
| `past_days` | number | Sí | Días pasados a incluir (entero entre 0 y 92). Solo en modo `forecast_length`. |
| `forecast_days` | number | Sí | Días de pronóstico a incluir (entero entre 0 y 16). Solo en modo `forecast_length`. |
| `past_hours` | number | Sí | Horas pasadas a incluir (entero mayor que 0). Solo en modo `forecast_length`. |
| `forecast_hours` | number | Sí | Horas de pronóstico a incluir (entero mayor que 0). Solo en modo `forecast_length`. |
| `past_minutely_15` | number | Sí | Días de datos 15-minutales pasados (entero mayor que 0). Solo en modo `forecast_length`. |
| `forecast_minutely_15` | number | Sí | Días de datos 15-minutales de pronóstico (entero mayor que 0). Solo en modo `forecast_length`. |
| `start_date` | string | Requerido en `time_interval` | Fecha de inicio del intervalo en formato `YYYY-MM-DD`. |
| `end_date` | string | Requerido en `time_interval` | Fecha de fin del intervalo en formato `YYYY-MM-DD`. |
| `start_hour` | string | Sí | Inicio del intervalo por hora en formato `YYYY-MM-DDTHH:mm`. Solo en modo `time_interval`. |
| `end_hour` | string | Sí | Fin del intervalo por hora en formato `YYYY-MM-DDTHH:mm`. Solo en modo `time_interval`. |
| `start_minutely_15` | string | Sí | Inicio del intervalo 15-minutal en formato `YYYY-MM-DDTHH:mm`. Solo en modo `time_interval`. |
| `end_minutely_15` | string | Sí | Fin del intervalo 15-minutal en formato `YYYY-MM-DDTHH:mm`. Solo en modo `time_interval`. |
<!-- prettier-ignore-end -->

`timeformat` no se expone como parámetro público: el cliente siempre envía `timeformat=unixtime` para que los
timestamps sean instantes absolutos. La validación de rangos, fechas, horas y unidades devuelve un `FetchError` con
`status: 400` sin realizar la solicitud HTTP.

Limites y formatos validados:

- `past_days`: entero entre 0 y 92.
- `forecast_days`: entero entre 0 y 16.
- `past_hours`, `forecast_hours`, `past_minutely_15`, `forecast_minutely_15`: enteros mayores que 0.
- `start_date` y `end_date`: fechas `YYYY-MM-DD` existentes, con `start_date <= end_date`.
- `start_hour`, `end_hour`, `start_minutely_15`, `end_minutely_15`: fechas y horas `YYYY-MM-DDTHH:mm` válidas, con
  inicio no posterior al fin cuando ambos están presentes.
- `cell_selection`, `temperature_unit`, `wind_speed_unit` y `precipitation_unit`: valores permitidos por sus tipos.

### CellSelection y unidades

```typescript
export type CellSelection = "land" | "sea" | "nearest";
export type TemperatureUnit = "celsius" | "fahrenheit";
export type WindSpeedUnit = "kmh" | "ms" | "mph" | "kn";
export type PrecipitationUnit = "mm" | "inch";
```

### DailyParams

`DailyParams`: Enum con los parámetros disponibles para los datos diarios.

- Por defecto: `TemperatureMax` y `TemperatureMin`.

| Propiedad                        | Descripción                           |
| -------------------------------- | ------------------------------------- |
| `TemperatureMax`                 | Temperatura máxima del día.           |
| `TemperatureMin`                 | Temperatura mínima del día.           |
| `ApparentTemperatureMax`         | Sensación térmica máxima.             |
| `ApparentTemperatureMin`         | Sensación térmica mínima.             |
| `PrecipitationSum`               | Precipitación acumulada.              |
| `RainSum`                        | Lluvia acumulada.                     |
| `SnowfallSum`                    | Nieve acumulada.                      |
| `PrecipitationHours`             | Horas con precipitación.              |
| `WeatherCode`                    | Código meteorológico diario.          |
| `Sunrise`                        | Hora de salida del sol.               |
| `Sunset`                         | Hora de puesta del sol.               |
| `DaylightDuration`               | Duración del día.                     |
| `SunshineDuration`               | Duración del sol.                     |
| `WindSpeed10mMax`                | Velocidad máxima del viento.          |
| `WindGusts10mMax`                | Ráfagas máximas.                      |
| `WindDirection10mDominant`       | Dirección dominante del viento.       |
| `ShortwaveRadiationSum`          | Radiación de onda corta acumulada.    |
| `Et0ReferenceEvapotranspiration` | Evapotranspiración de referencia ET₀. |
| `UvIndexMax`                     | Índice UV máximo.                     |
| `UvIndexClearSkyMax`             | Índice UV máximo con cielo despejado. |

### HourlyParams

`HourlyParams`: Enum con los parámetros disponibles para los datos por hora.

- Por defecto: `Temperature` y `WeatherCode`.

| Propiedad                  | Descripción                           |
| -------------------------- | ------------------------------------- |
| `Temperature`              | Temperatura.                          |
| `RelativeHumidity`         | Humedad relativa.                     |
| `DewPoint`                 | Punto de rocío.                       |
| `ApparentTemperature`      | Sensación térmica.                    |
| `PrecipitationProbability` | Probabilidad de precipitación.        |
| `Precipitation`            | Cantidad de precipitación.            |
| `Rain`                     | Cantidad de lluvia.                   |
| `Showers`                  | Chubascos.                            |
| `Snowfall`                 | Cantidad de nieve.                    |
| `SnowDepth`                | Profundidad de nieve.                 |
| `WeatherCode`              | Código meteorológico.                 |
| `PressureMsl`              | Presión atmosférica al nivel del mar. |
| `SurfacePressure`          | Presión superficial.                  |
| `CloudCover`               | Cobertura de nubes.                   |
| `Visibility`               | Visibilidad.                          |
| `WindSpeed`                | Velocidad del viento.                 |
| `WindDirection`            | Dirección del viento.                 |
| `WindGusts`                | Ráfagas de viento.                    |
| `UvIndex`                  | Índice UV.                            |
| `IsDay`                    | Indica si es de día o de noche.       |

### CurrentParams

`CurrentParams`: Enum con los parámetros disponibles para el bloque `current`.

| Propiedad             | Descripción                      |
| --------------------- | -------------------------------- |
| `WeatherCode`         | Código meteorológico actual.     |
| `WindSpeed`           | Velocidad actual del viento.     |
| `WindDirection`       | Dirección actual del viento.     |
| `WindGusts`           | Ráfagas actuales.                |
| `CloudCover`          | Cobertura de nubes.              |
| `Temperature`         | Temperatura actual.              |
| `RelativeHumidity`    | Humedad relativa actual.         |
| `ApparentTemperature` | Sensación térmica actual.        |
| `IsDay`               | Indicador de día/noche.          |
| `Precipitation`       | Precipitación actual.            |
| `Rain`                | Lluvia actual.                   |
| `Snowfall`            | Nieve actual.                    |
| `Showers`             | Chubascos actuales.              |
| `SurfacePressure`     | Presión superficial actual.      |
| `PressureMsl`         | Presión al nivel del mar actual. |

## Fetch Weather Response types

### StructureWeatherData

`StructureWeatherData`: Objeto que contiene los datos meteorológicos de la API Open-Meteo.

<!-- prettier-ignore-start -->
| Propiedad          | Tipo               | Opcional | Descripción                                                                               |
| ------------------ | ------------------ | -------- | ----------------------------------------------------------------------------------------- |
| `latitude`         | number             | No       | Latitud de la ubicación.                                                                  |
| `longitude`        | number             | No       | Longitud de la ubicación.                                                                 |
| `timezone`         | string             | No       | Zona horaria de la ubicación.                                                             |
| `utcOffsetSeconds` | number             | Sí       | Offset fijo en segundos usado por la API para agrupar los días locales.                   |
| `current`          | CurrentWeatherData | Sí       | Bloque de datos current devuelto por la API Open-Meteo.                                   |
| `currentDay`       | DailyWeatherData   | No       | Datos meteorológicos [`DailyWeatherData`](#dailyweatherdata) del día actual.              |
| `pastDay`          | DailyWeatherData[] | No       | Arreglo de datos meteorológicos [`DailyWeatherData`](#dailyweatherdata) de días pasados.  |
| `forecast`         | DailyWeatherData[] | No       | Arreglo de datos meteorológicos [`DailyWeatherData`](#dailyweatherdata) del pronóstico.   |
<!-- prettier-ignore-end -->

> Nota: Los campos de fecha (`day`, `hour`, `sunrise`, `sunset`, `current.time`) son instantes absolutos (`Date`)
> coherentes con la `timezone` solicitada; `day` corresponde a la medianoche local.
>
> Nota: En modo `time_interval`, `currentDay` corresponde al primer día del intervalo, `forecast` al resto de los días
> y `pastDay` queda vacío. Ver el ejemplo de uso en el [README](../README.md#-uso-rápido).

#### DailyWeatherData

`DailyWeatherData`: Objeto que contiene los datos meteorológicos diarios.

| Propiedad                        | Tipo                | Opcional | Descripción                                         |
| -------------------------------- | ------------------- | -------- | --------------------------------------------------- |
| `day`                            | DateValue           | Sí       | Fecha del día (medianoche local, unidad `iso8601`). |
| `hourly`                         | HourlyWeatherData[] | Sí       | Arreglo de datos meteorológicos por hora del día.   |
| `temperatureMax`                 | WeatherValue        | Sí       | Temperatura máxima del día (`ºC`).                  |
| `temperatureMin`                 | WeatherValue        | Sí       | Temperatura mínima del día (`ºC`).                  |
| `apparentTemperatureMax`         | WeatherValue        | Sí       | Sensación térmica máxima (`ºC`).                    |
| `apparentTemperatureMin`         | WeatherValue        | Sí       | Sensación térmica mínima (`ºC`).                    |
| `precipitationSum`               | WeatherValue        | Sí       | Precipitación acumulada (`mm`).                     |
| `rainSum`                        | WeatherValue        | Sí       | Lluvia acumulada (`mm`).                            |
| `snowfallSum`                    | WeatherValue        | Sí       | Nieve acumulada (`cm`).                             |
| `precipitationHours`             | WeatherValue        | Sí       | Horas con precipitación (`h`).                      |
| `weatherCode`                    | WeatherValue        | Sí       | Código meteorológico diario (`wmo code`).           |
| `weatherDescription`             | TextValue           | Sí       | Descripción del estado del tiempo (`text`).         |
| `sunrise`                        | DateValue           | Sí       | Hora de salida del sol (`iso8601`).                 |
| `sunset`                         | DateValue           | Sí       | Hora de puesta del sol (`iso8601`).                 |
| `daylightDuration`               | WeatherValue        | Sí       | Duración del día en horas (`h`).                    |
| `sunshineDuration`               | WeatherValue        | Sí       | Duración del sol en horas (`h`).                    |
| `windSpeed10mMax`                | WeatherValue        | Sí       | Velocidad máxima del viento (`km/h`).               |
| `windGusts10mMax`                | WeatherValue        | Sí       | Ráfagas máximas (`km/h`).                           |
| `windDirection10mDominant`       | WeatherValue        | Sí       | Dirección dominante del viento (`°`).               |
| `shortwaveRadiationSum`          | WeatherValue        | Sí       | Radiación de onda corta acumulada (`MJ/m²`).        |
| `et0ReferenceEvapotranspiration` | WeatherValue        | Sí       | Evapotranspiración de referencia (`mm`).            |
| `uvIndexMax`                     | WeatherValue        | Sí       | Índice UV máximo (`index`).                         |
| `uvIndexClearSkyMax`             | WeatherValue        | Sí       | Índice UV máximo con cielo despejado (`index`).     |

##### HourlyWeatherData

`HourlyWeatherData`: Objeto que contiene los datos meteorológicos por hora.

| Propiedad                  | Tipo         | Opcional | Descripción                                          |
| -------------------------- | ------------ | -------- | ---------------------------------------------------- |
| `hour`                     | DateValue    | Sí       | Fecha y hora (`iso8601`).                            |
| `temperature`              | WeatherValue | Sí       | Temperatura (`ºC`).                                  |
| `relativeHumidity`         | WeatherValue | Sí       | Humedad relativa (`%`).                              |
| `dewPoint`                 | WeatherValue | Sí       | Punto de rocío (`ºC`).                               |
| `apparentTemperature`      | WeatherValue | Sí       | Sensación térmica (`ºC`).                            |
| `precipitationProbability` | WeatherValue | Sí       | Probabilidad de precipitación (`%`).                 |
| `precipitation`            | WeatherValue | Sí       | Precipitación (`mm`).                                |
| `rain`                     | WeatherValue | Sí       | Lluvia (`mm`).                                       |
| `showers`                  | WeatherValue | Sí       | Chubascos (`mm`).                                    |
| `snowfall`                 | WeatherValue | Sí       | Nieve (`cm`).                                        |
| `snowDepth`                | WeatherValue | Sí       | Profundidad de nieve (`m`).                          |
| `weatherCode`              | WeatherValue | Sí       | Código meteorológico (`wmo code`).                   |
| `weatherDescription`       | TextValue    | Sí       | Descripción del tiempo según el código WMO (`text`). |
| `pressureMsl`              | WeatherValue | Sí       | Presión al nivel del mar (`hPa`).                    |
| `surfacePressure`          | WeatherValue | Sí       | Presión superficial (`hPa`).                         |
| `cloudCover`               | WeatherValue | Sí       | Cobertura de nubes (`%`).                            |
| `visibility`               | WeatherValue | Sí       | Visibilidad (`km`).                                  |
| `wind`                     | WindData     | Sí       | Velocidad y dirección del viento.                    |
| `windGusts`                | WeatherValue | Sí       | Ráfagas de viento (`km/h`).                          |
| `uv`                       | UVData       | Sí       | Índice UV, nivel de riesgo y descripción.            |
| `isDay`                    | WeatherValue | Sí       | Indicador de día/noche (`flag`).                     |

#### CurrentWeatherData

`CurrentWeatherData`: Objeto que contiene los datos actuales devueltos por Open-Meteo.

| Propiedad             | Tipo         | Opcional | Descripción                               |
| --------------------- | ------------ | -------- | ----------------------------------------- |
| `time`                | DateValue    | Sí       | Momento de referencia del bloque current. |
| `weatherCode`         | WeatherValue | Sí       | Código meteorológico actual.              |
| `weatherDescription`  | TextValue    | Sí       | Descripción del tiempo actual.            |
| `windSpeed`           | WeatherValue | Sí       | Velocidad del viento (`km/h`).            |
| `windDirection`       | WeatherValue | Sí       | Dirección del viento (`°`).               |
| `windGusts`           | WeatherValue | Sí       | Ráfagas de viento (`km/h`).               |
| `cloudCover`          | WeatherValue | Sí       | Cobertura nubosa (`%`).                   |
| `temperature`         | WeatherValue | Sí       | Temperatura actual (`ºC`).                |
| `relativeHumidity`    | WeatherValue | Sí       | Humedad relativa (`%`).                   |
| `apparentTemperature` | WeatherValue | Sí       | Sensación térmica (`ºC`).                 |
| `isDay`               | WeatherValue | Sí       | Día o noche (`flag`).                     |
| `precipitation`       | WeatherValue | Sí       | Precipitación actual (`mm`).              |
| `rain`                | WeatherValue | Sí       | Lluvia actual (`mm`).                     |
| `snowfall`            | WeatherValue | Sí       | Nieve actual (`cm`).                      |
| `showers`             | WeatherValue | Sí       | Chubascos actuales (`mm`).                |
| `surfacePressure`     | WeatherValue | Sí       | Presión superficial (`hPa`).              |
| `pressureMsl`         | WeatherValue | Sí       | Presión al nivel del mar (`hPa`).         |

#### WindData

`WindData`: Objeto que contiene la velocidad y dirección del viento.

```typescript
export interface WindData {
  speed: WeatherValue;
  direction?: WeatherValue;
}
```

| Propiedad   | Tipo         | Opcional | Descripción                           |
| ----------- | ------------ | -------- | ------------------------------------- |
| `speed`     | WeatherValue | No       | Velocidad del viento (`km/h`).        |
| `direction` | WeatherValue | Sí       | Dirección del viento en grados (`°`). |

#### UVData

`UVData`: Objeto que contiene el índice UV y su nivel de riesgo.

```typescript
export interface UVData {
  value: number;
  riskLevel: UvRiskLevels;
  description: string;
  unit: string;
}
```

| Propiedad     | Tipo         | Opcional | Descripción                            |
| ------------- | ------------ | -------- | -------------------------------------- |
| `value`       | number       | No       | Valor del índice UV.                   |
| `riskLevel`   | UvRiskLevels | No       | Nivel de riesgo asociado al índice UV. |
| `description` | string       | No       | Descripción del riesgo del índice UV.  |
| `unit`        | string       | No       | Unidad del índice UV (`index`).        |

#### WeatherDescriptions

`WeatherDescriptions`: Enum que contiene las descripciones del tiempo meteorológico según el código WMO.

```typescript
export enum WeatherDescriptions {
  clear_sky = "Cielo despejado",
  mainly_clear = "Mayormente despejado",
  partly_cloudy = "Parcialmente nublado",
  overcast = "Mayormente nublado",
  fog = "Niebla",
  depositing_rime_fog = "Niebla con escarcha",
  drizzle_light = "Llovizna ligera",
  drizzle_moderate = "Llovizna moderada",
  drizzle_dense = "Llovizna densa",
  freezing_drizzle_light = "Llovizna helada ligera",
  freezing_drizzle_dense = "Llovizna helada densa",
  rain_slight = "Lluvia ligera",
  rain_moderate = "Lluvia moderada",
  rain_heavy = "Lluvia intensa",
  freezing_rain_light = "Lluvia helada ligera",
  freezing_rain_heavy = "Lluvia helada intensa",
  snowfall_slight = "Nevada ligera",
  snowfall_moderate = "Nevada moderada",
  snowfall_heavy = "Nevada intensa",
  snow_grains = "Precipitación de granos de nieve",
  rain_showers_slight = "Chubascos ligeros",
  rain_showers_moderate = "Chubascos moderados",
  rain_showers_violent = "Chubascos violentos",
  snow_showers_slight = "Chubascos de nieve ligeros",
  snow_showers_heavy = "Chubascos de nieve intensos",
  thunderstorm = "Tormenta",
  thunderstorm_hail = "Tormenta con granizo",
  thunderstorm_heavy = "Tormenta fuerte",
  thunderstorm_heavy_hail = "Tormenta fuerte con granizo",
}
```

#### UvRiskLevels

`UvRiskLevels`: Enum que contiene los niveles de riesgo asociados al índice UV.

```typescript
export enum UvRiskLevels {
  UNKNOWN = "Desconocido",
  LOW = "Bajo",
  MODERATE = "Moderado",
  HIGH = "Alto",
}
```

#### FetchError

`FetchError`: Estructura de un error de la API.

| Propiedad   | Tipo        | Opcional | Descripción                                                                                             |
| ----------- | ----------- | -------- | ------------------------------------------------------------------------------------------------------- |
| `error`     | string      | No       | Descripción del error.                                                                                  |
| `status`    | number      | Sí       | Código de estado HTTP del error.                                                                        |
| `type`      | MessageType | No       | Tipo de mensaje del error.                                                                              |
| `errorType` | ErrorType   | No       | Tipo de error.                                                                                          |
| `info`      | string      | Sí       | Información adicional sobre el error; en errores de la API incluye el `reason` devuelto por Open-Meteo. |

## Ejemplos

### Ejemplo de `FetchWeatherProps`

```typescript
const exampleFetchWeatherProps: FetchWeatherProps = {
  latitude: 40.7128,
  longitude: -74.006,
  hourly: [
    HourlyParams.Temperature,
    HourlyParams.RelativeHumidity,
    HourlyParams.DewPoint,
    HourlyParams.ApparentTemperature,
    HourlyParams.PrecipitationProbability,
    HourlyParams.Precipitation,
    HourlyParams.Rain,
    HourlyParams.Snowfall,
    HourlyParams.SnowDepth,
    HourlyParams.WeatherCode,
    HourlyParams.PressureMsl,
    HourlyParams.CloudCover,
    HourlyParams.Visibility,
    HourlyParams.WindSpeed,
    HourlyParams.WindDirection,
    HourlyParams.UvIndex,
    HourlyParams.IsDay,
  ],
  daily: [
    DailyParams.TemperatureMax,
    DailyParams.TemperatureMin,
    DailyParams.Sunrise,
    DailyParams.Sunset,
    DailyParams.DaylightDuration,
  ],
  timezone: "America/New_York",
  mode: WeatherQueryMode.ForecastLength,
  past_days: 2,
  forecast_days: 7,
};
```

### Ejemplo de `StructureWeatherData`

```typescript
const exampleWeatherData: StructureWeatherData = {
  latitude: 40.7128,
  longitude: -74.006,
  timezone: "America/New_York",
  utcOffsetSeconds: -18000,
  currentDay: {
    day: {
      value: new Date(),
      unit: "iso8601",
    },
    temperatureMax: {
      value: 15,
      unit: "ºC",
    },
    temperatureMin: {
      value: 10,
      unit: "ºC",
    },
    hourly: [
      {
        hour: {
          value: new Date(),
          unit: "iso8601",
        },
        temperature: {
          value: 15,
          unit: "ºC",
        },
        weatherCode: {
          value: 0,
          unit: "wmo code",
        },
        weatherDescription: {
          value: WeatherDescriptions.clear_sky,
          unit: "text",
        },
        wind: {
          speed: {
            value: 8,
            unit: "km/h",
          },
          direction: {
            value: 180,
            unit: "°",
          },
        },
        uv: {
          value: 5,
          riskLevel: UvRiskLevels.MODERATE,
          description:
            "Busca sombra durante las horas del mediodía. Ponte una remera, utiliza protector solar y un sombrero.",
          unit: "index",
        },
      },
    ],
  },
  pastDay: [
    {
      day: {
        value: new Date(),
        unit: "iso8601",
      },
      temperatureMax: {
        value: 14,
        unit: "ºC",
      },
      temperatureMin: {
        value: 8,
        unit: "ºC",
      },
      hourly: [
        {
          hour: {
            value: new Date(),
            unit: "iso8601",
          },
          temperature: {
            value: 14,
            unit: "ºC",
          },
          weatherCode: {
            value: 2,
            unit: "wmo code",
          },
          weatherDescription: {
            value: WeatherDescriptions.partly_cloudy,
            unit: "text",
          },
        },
      ],
    },
  ],
  forecast: [
    {
      day: {
        value: new Date(),
        unit: "iso8601",
      },
      temperatureMax: {
        value: 16,
        unit: "ºC",
      },
      temperatureMin: {
        value: 12,
        unit: "ºC",
      },
      hourly: [
        {
          hour: {
            value: new Date(),
            unit: "iso8601",
          },
          temperature: {
            value: 16,
            unit: "ºC",
          },
          weatherCode: {
            value: 1,
            unit: "wmo code",
          },
          weatherDescription: {
            value: WeatherDescriptions.mainly_clear,
            unit: "text",
          },
        },
      ],
    },
  ],
};
```
