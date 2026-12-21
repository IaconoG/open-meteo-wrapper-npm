import { WeatherData } from "../types/apiTypes";

export const MINUTELY_15_INTERVAL_SECONDS = 900;
export const MINUTELY_15_START_EPOCH_SECONDS = 1797574500;

/**
 * Respuesta con la forma real de Open-Meteo en `timeformat=unixtime` para un
 * bloque `minutely_15`, incluyendo huecos reales (`null`) y unidades crudas.
 */
export const minutely15Response: WeatherData = {
  latitude: -34.622143,
  longitude: -58.40909,
  generationtime_ms: 0.4,
  utc_offset_seconds: -10800,
  timezone: "America/Argentina/Buenos_Aires",
  timezone_abbreviation: "GMT-3",
  elevation: 23,
  minutely_15_units: {
    time: "unixtime",
    temperature_2m: "°C",
    precipitation: "mm",
    weather_code: "wmo code",
    visibility: "m",
    wind_speed_10m: "km/h",
    wind_direction_10m: "°",
    wind_gusts_10m: "km/h",
    uv_index: "",
    is_day: "",
  },
  minutely_15: {
    time: [
      MINUTELY_15_START_EPOCH_SECONDS,
      MINUTELY_15_START_EPOCH_SECONDS + MINUTELY_15_INTERVAL_SECONDS,
      MINUTELY_15_START_EPOCH_SECONDS + 2 * MINUTELY_15_INTERVAL_SECONDS,
      MINUTELY_15_START_EPOCH_SECONDS + 3 * MINUTELY_15_INTERVAL_SECONDS,
    ],
    temperature_2m: [20.3, null, 20.7, 21.1],
    precipitation: [0, 0.2, null, 0],
    weather_code: [2, 51, 51, 2],
    visibility: [4820, null, 5000, 6100],
    wind_speed_10m: [9.8, null, 11.2, 12.1],
    wind_direction_10m: [150, 160, 165, 170],
    wind_gusts_10m: [22.3, 20.1, null, 24],
    uv_index: [0, 0, 0.1, 0.2],
    is_day: [0, 0, 0, 0],
  },
};

export default minutely15Response;
