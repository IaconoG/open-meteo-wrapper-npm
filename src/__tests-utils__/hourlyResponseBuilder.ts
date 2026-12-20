import { WeatherData } from "../types/apiTypes";

const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = 86400;

interface HourlyResponseOptions {
  days: number;
  offsetSeconds?: number;
  timezone?: string;
  startDate?: { year: number; month: number; day: number };
}

/**
 * Genera una respuesta con la forma real de Open-Meteo en `timeformat=unixtime`
 * para probar agrupamiento multi-día y rendimiento.
 */
export function buildHourlyResponse({
  days,
  offsetSeconds = 0,
  timezone = "UTC",
  startDate = { year: 2026, month: 12, day: 1 },
}: HourlyResponseOptions): WeatherData {
  const localMidnightEpoch =
    Date.UTC(startDate.year, startDate.month - 1, startDate.day) / 1000 -
    offsetSeconds;

  const totalHours = days * 24;
  const time = Array.from(
    { length: totalHours },
    (_, index) => localMidnightEpoch + index * SECONDS_PER_HOUR,
  );

  const dailyTime = Array.from(
    { length: days },
    (_, day) => localMidnightEpoch + day * SECONDS_PER_DAY,
  );

  const temperatures = Array.from(
    { length: totalHours },
    (_, index) => index % 24,
  );

  return {
    latitude: -34.6,
    longitude: -58.4,
    timezone,
    utc_offset_seconds: offsetSeconds,
    hourly_units: {
      time: "unixtime",
      temperature_2m: "°C",
      weather_code: "wmo code",
      wind_speed_10m: "km/h",
      uv_index: "",
    },
    hourly: {
      time,
      temperature_2m: temperatures,
      weather_code: temperatures.map(() => 0),
      wind_speed_10m: temperatures.map((value) => value / 2),
      uv_index: temperatures.map((value) => value % 8),
    },
    daily_units: {
      time: "unixtime",
      temperature_2m_max: "°C",
      temperature_2m_min: "°C",
      sunrise: "unixtime",
      sunset: "unixtime",
    },
    daily: {
      time: dailyTime,
      temperature_2m_max: dailyTime.map((_, day) => 20 + day),
      temperature_2m_min: dailyTime.map((_, day) => 10 + day),
      sunrise: dailyTime.map((epoch) => epoch + 6 * SECONDS_PER_HOUR),
      sunset: dailyTime.map((epoch) => epoch + 18 * SECONDS_PER_HOUR),
    },
  };
}
