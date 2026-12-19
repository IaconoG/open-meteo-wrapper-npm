# Constantes

Las constantes de este documento viven en `src/utils/constants.ts` y son **internas**: no se exportan desde el entrypoint público (`src/index.ts`) del paquete. Se documentan como referencia de los valores por defecto y las unidades que usa el adaptador.

## BASE_URL

`BASE_URL`: URL base para las solicitudes de datos meteorológicos.

| Clave    | Valor                                  | Descripción                                            |
| -------- | -------------------------------------- | ------------------------------------------------------ |
| BASE_URL | https://api.open-meteo.com/v1/forecast | URL base para las solicitudes de datos meteorológicos. |

```typescript
export const BASE_URL = "https://api.open-meteo.com/v1/forecast";
```

## WEATHER_CONSTANTS

`WEATHER_CONSTANTS`: Objeto que contiene los valores por defecto y límites de las solicitudes meteorológicas.

| Clave                  | Valor                                                                              | Descripción                                    |
| ---------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------- |
| DEFAULT_TIMEZONE       | "America/Sao_Paulo"                                                                | Zona horaria por defecto.                      |
| DEFAULT_HOURLY_PARAMS  | ["temperature_2m", "weather_code"]                                                 | Parámetros predeterminados por hora.           |
| DEFAULT_DAILY_PARAMS   | ["temperature_2m_max", "temperature_2m_min"]                                       | Parámetros predeterminados por día.            |
| DEFAULT_CURRENT_PARAMS | ["weather_code", "temperature_2m", "relative_humidity_2m", "apparent_temperature"] | Parámetros predeterminados para current.       |
| DEFAULT_PAST_DAYS      | 0                                                                                  | Días pasados por defecto.                      |
| DEFAULT_FORECAST_DAYS  | 7                                                                                  | Días de pronóstico por defecto.                |
| DEFAULT_CACHE_DURATION | 600000                                                                             | Duración de caché por defecto (10 minutos).    |
| REQUEST_TIMEOUT        | 10000                                                                              | Timeout de las solicitudes HTTP (10 segundos). |

```typescript
export const WEATHER_CONSTANTS = { ... } as const;
```

## UV_RISK_CONFIG

`UV_RISK_CONFIG`: Configuración de niveles de riesgo UV según la OMS.

- `RANGES`: rangos de índice UV por nivel (`LOW`: 0-2, `MODERATE`: 3-7, `HIGH`: 8 o más).
- `DESCRIPTIONS`: recomendaciones por nivel de riesgo.

| Nivel      | Descripción                                                                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `UNKNOWN`  | No se puede determinar el riesgo de exposición.                                                                                                 |
| `LOW`      | Puedes disfrutar de estar afuera con seguridad.                                                                                                 |
| `MODERATE` | Busca sombra durante las horas del mediodía. Ponte una remera, utiliza protector solar y un sombrero.                                           |
| `HIGH`     | Evita estar afuera durante las horas del mediodía. Asegúrate de buscar sombra. La remera, el protector solar y el sombrero son imprescindibles. |

```typescript
export const UV_RISK_CONFIG = {
  RANGES: { ... },
  DESCRIPTIONS: { ... },
} as const;
```

## WMO_WEATHER_CODES

`WMO_WEATHER_CODES`: Mapeo de códigos meteorológicos WMO a su descripción (`WeatherDescriptions`).

| Código | Descripción                                   | Traducción                       |
| ------ | --------------------------------------------- | -------------------------------- |
| 0      | `WeatherDescriptions.clear_sky`               | Cielo despejado                  |
| 1      | `WeatherDescriptions.mainly_clear`            | Mayormente despejado             |
| 2      | `WeatherDescriptions.partly_cloudy`           | Parcialmente nublado             |
| 3      | `WeatherDescriptions.overcast`                | Mayormente nublado               |
| 45     | `WeatherDescriptions.fog`                     | Niebla                           |
| 48     | `WeatherDescriptions.depositing_rime_fog`     | Niebla con escarcha              |
| 51     | `WeatherDescriptions.drizzle_light`           | Llovizna ligera                  |
| 53     | `WeatherDescriptions.drizzle_moderate`        | Llovizna moderada                |
| 55     | `WeatherDescriptions.drizzle_dense`           | Llovizna densa                   |
| 56     | `WeatherDescriptions.freezing_drizzle_light`  | Llovizna helada ligera           |
| 57     | `WeatherDescriptions.freezing_drizzle_dense`  | Llovizna helada densa            |
| 61     | `WeatherDescriptions.rain_slight`             | Lluvia ligera                    |
| 63     | `WeatherDescriptions.rain_moderate`           | Lluvia moderada                  |
| 65     | `WeatherDescriptions.rain_heavy`              | Lluvia intensa                   |
| 66     | `WeatherDescriptions.freezing_rain_light`     | Lluvia helada ligera             |
| 67     | `WeatherDescriptions.freezing_rain_heavy`     | Lluvia helada intensa            |
| 71     | `WeatherDescriptions.snowfall_slight`         | Nevada ligera                    |
| 73     | `WeatherDescriptions.snowfall_moderate`       | Nevada moderada                  |
| 75     | `WeatherDescriptions.snowfall_heavy`          | Nevada intensa                   |
| 77     | `WeatherDescriptions.snow_grains`             | Precipitación de granos de nieve |
| 80     | `WeatherDescriptions.rain_showers_slight`     | Chubascos ligeros                |
| 81     | `WeatherDescriptions.rain_showers_moderate`   | Chubascos moderados              |
| 82     | `WeatherDescriptions.rain_showers_violent`    | Chubascos violentos              |
| 85     | `WeatherDescriptions.snow_showers_slight`     | Chubascos de nieve ligeros       |
| 86     | `WeatherDescriptions.snow_showers_heavy`      | Chubascos de nieve intensos      |
| 95     | `WeatherDescriptions.thunderstorm`            | Tormenta                         |
| 96     | `WeatherDescriptions.thunderstorm_hail`       | Tormenta con granizo             |
| 97     | `WeatherDescriptions.thunderstorm_heavy`      | Tormenta fuerte                  |
| 99     | `WeatherDescriptions.thunderstorm_heavy_hail` | Tormenta fuerte con granizo      |

```typescript
export const WMO_WEATHER_CODES: Record<number, WeatherDescriptions> = {
  ...
};
```

> Nota: Para conocer con más detalle las descripciones del tipo `WeatherDescriptions`, consulta la [documentación](./types.md#weatherdescriptions).

## UNITS

`UNITS`: Objeto que mapea las claves de los parámetros meteorológicos a las unidades que emite el adaptador.

| Clave                       | Unidad   |
| --------------------------- | -------- |
| time                        | iso8601  |
| hour                        | iso8601  |
| temperature_2m              | ºC       |
| temperature_2m_max          | ºC       |
| temperature_2m_min          | ºC       |
| apparent_temperature_max    | ºC       |
| apparent_temperature_min    | ºC       |
| dew_point_2m                | ºC       |
| apparent_temperature        | ºC       |
| relative_humidity_2m        | %        |
| precipitation_probability   | %        |
| precipitation               | mm       |
| rain                        | mm       |
| snowfall                    | cm       |
| snow_depth                  | m        |
| precipitation_sum           | mm       |
| rain_sum                    | mm       |
| snowfall_sum                | cm       |
| precipitation_hours         | h        |
| pressure_msl                | hPa      |
| wind_speed_10m              | km/h     |
| wind_direction_10m          | °        |
| wind_gusts_10m              | km/h     |
| wind_speed_10m_max          | km/h     |
| wind_gusts_10m_max          | km/h     |
| wind_direction_10m_dominant | °        |
| surface_pressure            | hPa      |
| cloud_cover                 | %        |
| visibility                  | km       |
| weather_code                | wmo code |
| showers                     | mm       |
| sunrise                     | iso8601  |
| sunset                      | iso8601  |
| daylight_duration           | h        |
| sunshine_duration           | h        |
| shortwave_radiation_sum     | MJ/m²    |
| et0_fao_evapotranspiration  | mm       |
| uv_index_max                | index    |
| uv_index_clear_sky_max      | index    |
| uv_index                    | index    |
| is_day                      | flag     |

```typescript
export const UNITS = { ... } as const;
```

> Nota: Open-Meteo devuelve `daylight_duration` y `sunshine_duration` en segundos y `visibility` en metros. El adaptador los convierte a horas y kilómetros respectivamente, por lo que los valores del modelo de dominio usan las unidades de esta tabla. Los parámetros `temperature_unit`, `wind_speed_unit` y `precipitation_unit` se reenvían a la API, pero el adaptador mantiene las etiquetas de unidad definidas en `UNITS`; esta limitación se revisa junto con las unidades canónicas en la versión 2.0.0.
