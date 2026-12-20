import { WeatherData } from "../types/apiTypes";

const DAY_START_EPOCH_SECONDS = Date.UTC(2026, 1, 1) / 1000;
const SECONDS_PER_HOUR = 3600;

const hourlyTimes = Array.from(
  { length: 24 },
  (_, hour) => DAY_START_EPOCH_SECONDS + hour * SECONDS_PER_HOUR,
);
const hourlyTemps = Array.from({ length: 24 }, (_, hour) => hour);
const weatherCodes = Array.from({ length: 24 }, () => 0);

export const fullHourlyResponse: WeatherData = {
  latitude: 10,
  longitude: 20,
  timezone: "UTC",
  utc_offset_seconds: 0,
  elevation: 10,
  hourly_units: {
    time: "unixtime",
    temperature_2m: "°C",
    weather_code: "wmo code",
  },
  hourly: {
    time: hourlyTimes,
    temperature_2m: hourlyTemps,
    weather_code: weatherCodes,
  },
  daily_units: {
    time: "unixtime",
    temperature_2m_max: "°C",
    temperature_2m_min: "°C",
  },
  daily: {
    time: [DAY_START_EPOCH_SECONDS],
    temperature_2m_max: [23],
    temperature_2m_min: [0],
  },
};

export default fullHourlyResponse;
