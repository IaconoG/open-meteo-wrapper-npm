import { WeatherData } from "../types/apiTypes";

/**
 * Respuesta real capturada de Open-Meteo con `timeformat=unixtime`.
 * Parámetros: Buenos Aires, forecast_days=1, hourly temperature/weather_code/
 * wind_speed/uv_index, daily max/min/sunrise/sunset/daylight, current.
 */
export const buenosAiresUnixtimeResponse: WeatherData = {
  latitude: -34.622143,
  longitude: -58.40909,
  generationtime_ms: 0.5164146423339844,
  utc_offset_seconds: -10800,
  timezone: "America/Argentina/Buenos_Aires",
  timezone_abbreviation: "GMT-3",
  elevation: 23,
  current_units: {
    time: "unixtime",
    interval: "seconds",
    temperature_2m: "°C",
    weather_code: "wmo code",
    wind_speed_10m: "km/h",
  },
  current: {
    time: 1797574500,
    interval: 900,
    temperature_2m: 19.3,
    weather_code: 81,
    wind_speed_10m: 10,
  },
  hourly_units: {
    time: "unixtime",
    temperature_2m: "°C",
    weather_code: "wmo code",
    wind_speed_10m: "km/h",
    uv_index: "",
  },
  hourly: {
    time: [
      1797562800, 1797566400, 1797570000, 1797573600, 1797577200, 1797580800,
      1797584400, 1797588000, 1797591600, 1797595200, 1797598800, 1797602400,
      1797606000, 1797609600, 1797613200, 1797616800, 1797620400, 1797624000,
      1797627600, 1797631200, 1797634800, 1797638400, 1797642000, 1797645600,
    ],
    temperature_2m: [
      21.4, 20.1, 19.5, 19.5, 18.8, 18.9, 19, 19.9, 21.3, 22.7, 24.4, 25.7,
      25.7, 26.7, 27.7, 28.1, 28.3, 27.9, 26.7, 25.2, 23.9, 23.6, 23.5, 23.2,
    ],
    weather_code: [
      51, 81, 81, 80, 95, 53, 51, 3, 3, 3, 0, 3, 3, 51, 51, 51, 2, 3, 3, 3, 2,
      1, 0, 0,
    ],
    wind_speed_10m: [
      10.9, 3.3, 13.6, 11.4, 9.7, 9, 5.6, 4.6, 4.9, 6.9, 5.9, 4.2, 2.5, 2.2,
      4.3, 4, 3.4, 3.5, 6.9, 11.3, 12.5, 13, 13.9, 13.1,
    ],
    uv_index: [
      0, 0, 0, 0, 0, 0, 0, 0.4, 1.1, 1.7, 2.15, 5.75, 7.6, 7.9, 8.6, 7.6, 6.25,
      4.3, 2.35, 0.9, 0.1, 0, 0, 0,
    ],
  },
  daily_units: {
    time: "unixtime",
    temperature_2m_max: "°C",
    temperature_2m_min: "°C",
    sunrise: "unixtime",
    sunset: "unixtime",
    daylight_duration: "s",
  },
  daily: {
    time: [1797562800],
    temperature_2m_max: [28.3],
    temperature_2m_min: [18.6],
    sunrise: [1797582964],
    sunset: [1797635076],
    daylight_duration: [52093.65],
  },
};

export default buenosAiresUnixtimeResponse;
