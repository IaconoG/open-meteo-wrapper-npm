import {
  FetchWeatherProps,
  HourlyValues,
  TimeSeries,
  WeatherPoint,
  WeatherResponse,
} from "../types/weatherTypes";

export const DEFAULT_TEST_PARAMS: FetchWeatherProps = {
  latitude: -34.6,
  longitude: -58.4,
};

export interface HourlyPointInput {
  epochSeconds: number;
  temperature?: number | null;
}

export function buildHourlySeries(
  entries: HourlyPointInput[],
): TimeSeries<HourlyValues> {
  return {
    resolution: "hourly",
    intervalSeconds: 3600,
    time: entries.map((entry) => entry.epochSeconds),
    values: {
      temperature_2m: entries.map((entry) => entry.temperature ?? null),
    },
    units: {
      temperature_2m: "°C",
    },
  };
}

export function buildWeatherPoint(
  epochSeconds: number,
  temperature: number,
): WeatherPoint<HourlyValues> {
  return {
    time: epochSeconds,
    values: {
      temperature_2m: temperature,
    },
  };
}

export function buildWeatherResponse(
  overrides: Partial<WeatherResponse> = {},
): WeatherResponse {
  return {
    latitude: -34.6,
    longitude: -58.4,
    timezone: "America/Argentina/Buenos_Aires",
    utcOffsetSeconds: -10800,
    ...overrides,
  };
}
