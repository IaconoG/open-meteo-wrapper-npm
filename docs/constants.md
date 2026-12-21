# Constantes

Las constantes de este documento viven en `src/utils/constants.ts` y son **internas**: no se exportan desde el entrypoint público (`src/index.ts`) del paquete. Se documentan como referencia de los valores por defecto que usa el servicio.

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

| Clave                  | Valor                                        | Descripción                                    |
| ---------------------- | -------------------------------------------- | ---------------------------------------------- |
| DEFAULT_TIMEZONE       | "auto"                                       | Zona horaria automática según las coordenadas. |
| DEFAULT_HOURLY_PARAMS  | ["temperature_2m", "weather_code"]           | Parámetros predeterminados por hora.           |
| DEFAULT_DAILY_PARAMS   | ["temperature_2m_max", "temperature_2m_min"] | Parámetros predeterminados por día.            |
| DEFAULT_PAST_DAYS      | 0                                            | Días pasados por defecto.                      |
| DEFAULT_FORECAST_DAYS  | 7                                            | Días de pronóstico por defecto.                |
| DEFAULT_CACHE_DURATION | 600000                                       | Duración de caché por defecto (10 minutos).    |
| REQUEST_TIMEOUT        | 10000                                        | Timeout de las solicitudes HTTP (10 segundos). |

```typescript
export const WEATHER_CONSTANTS = { ... } as const;
```

`current` y `minutely_15` no tienen parámetros por defecto: solo se solicitan cuando el consumidor los incluye en la
consulta. Si no se indica `timezone`, se envía `auto` y Open-Meteo resuelve la zona a partir de las coordenadas.
El offset resultante (`utcOffsetSeconds`) es el de la zona al momento del request y se mantiene fijo en toda la
respuesta; los cambios de horario de verano dentro del rango solicitado no se aplican al agrupamiento por día
local.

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

> Nota: Para conocer con más detalle las descripciones del tipo `WeatherDescriptions`, consulta la [documentación](./types.md#weatherdescriptions-y-uvrisklevels).

## Unidades

No existe una constante `UNITS`. El adaptador expone las unidades crudas que devuelve Open-Meteo para cada bloque
solicitado:

- `minutely15.units` desde `minutely_15_units`.
- `hourly.units` desde `hourly_units`.
- `daily.units` desde `daily_units`.
- `currentUnits` desde `current_units`, limitado a las variables solicitadas más `time`/`interval`.

Los valores no se convierten de forma silenciosa. Por ejemplo, `visibility` se expone en metros y
`daylight_duration` en segundos, tal como los devuelve la API. Los parámetros `temperature_unit`,
`wind_speed_unit` y `precipitation_unit` se reenvían a Open-Meteo y las etiquetas de unidad reflejan la respuesta
real.

`minutely_15` depende de la ubicación y de los `models` solicitados. Los datos nativos de 15 minutos provienen de
NOAA RRFS (Norteamérica) y de DWD ICON-D2 / ICON-D2 RUC y Météo-France AROME (partes de Europa central); donde solo
hay datos horarios, Open-Meteo interpola a 15 minutos.
