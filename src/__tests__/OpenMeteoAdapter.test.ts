import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import { WeatherData } from "../types/apiTypes";
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
  WeatherQueryMode,
} from "../types/weatherTypes";

const epochSeconds = (iso: string): number => Date.parse(iso) / 1000;

describe("OpenMeteoAdapter", () => {
  it("adapta series con timestamps epoch en segundos, valores alineados y unidades crudas", () => {
    const hourlyStart = epochSeconds("2026-02-01T00:00:00Z");
    const dailyStart = epochSeconds("2026-02-01T00:00:00Z");
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
      hourly_units: {
        time: "unixtime",
        temperature_2m: "°C",
        weather_code: "wmo code",
      },
      hourly: {
        time: [hourlyStart, hourlyStart + 3600],
        temperature_2m: [10, 11],
        weather_code: [0, 1],
      },
      daily_units: {
        time: "unixtime",
        temperature_2m_max: "°C",
        temperature_2m_min: "°C",
      },
      daily: {
        time: [dailyStart],
        temperature_2m_max: [12],
        temperature_2m_min: [8],
      },
    };

    const result = new OpenMeteoAdapter().adapt(raw, {
      latitude: 1,
      longitude: 2,
      hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
      daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
    });

    expect(result.latitude).toBe(1);
    expect(result.longitude).toBe(2);
    expect(result.timezone).toBe("UTC");
    expect(result.utcOffsetSeconds).toBe(0);
    expect(result.hourly).toEqual({
      resolution: "hourly",
      intervalSeconds: 3600,
      time: [hourlyStart, hourlyStart + 3600],
      values: {
        temperature_2m: [10, 11],
        weather_code: [0, 1],
      },
      units: {
        temperature_2m: "°C",
        weather_code: "wmo code",
      },
    });
    expect(result.daily).toEqual({
      resolution: "daily",
      time: [dailyStart],
      values: {
        temperature_2m_max: [12],
        temperature_2m_min: [8],
      },
      units: {
        temperature_2m_max: "°C",
        temperature_2m_min: "°C",
      },
    });
    expect(result.daily).not.toHaveProperty("intervalSeconds");
    expect(result.current).toBeUndefined();
    expect(result.minutely15).toBeUndefined();
  });

  it("respeta el modo time_interval y solo expone los bloques presentes", () => {
    const dayOne = epochSeconds("2025-01-01T00:00:00Z");
    const dayTwo = epochSeconds("2025-01-02T00:00:00Z");
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
      daily_units: {
        time: "unixtime",
        temperature_2m_max: "°C",
        temperature_2m_min: "°C",
      },
      daily: {
        time: [dayOne, dayTwo],
        temperature_2m_max: [12, 13],
        temperature_2m_min: [8, 9],
      },
    };

    const result = new OpenMeteoAdapter().adapt(raw, {
      latitude: 1,
      longitude: 2,
      mode: WeatherQueryMode.TimeInterval,
      start_date: "2025-01-01",
      end_date: "2025-01-02",
      daily: [DailyParams.TemperatureMax],
    });

    expect(result.daily?.resolution).toBe("daily");
    expect(result.daily?.time).toEqual([dayOne, dayTwo]);
    expect(result.daily?.values).toEqual({ temperature_2m_max: [12, 13] });
    expect(result.hourly).toBeUndefined();
    expect(result.current).toBeUndefined();
    expect(result).not.toHaveProperty("pastDay");
    expect(result).not.toHaveProperty("currentDay");
    expect(result).not.toHaveProperty("forecast");
  });

  it("omite current cuando no se solicita aunque la respuesta lo contenga", () => {
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
      current_units: { time: "unixtime", temperature_2m: "°C" },
      current: { time: 0, temperature_2m: 11 },
    };

    const result = new OpenMeteoAdapter().adapt(raw, {
      latitude: 1,
      longitude: 2,
      current: [CurrentParams.Temperature],
    });
    const withoutCurrent = new OpenMeteoAdapter().adapt(raw, {
      latitude: 1,
      longitude: 2,
    });

    expect(result.current).toEqual({ time: 0, temperature_2m: 11 });
    expect(result.currentUnits).toEqual({
      time: "unixtime",
      temperature_2m: "°C",
    });
    expect(withoutCurrent.current).toBeUndefined();
    expect(withoutCurrent.currentUnits).toBeUndefined();
  });

  it("omite bloques no solicitados aunque la respuesta los contenga", () => {
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
      hourly_units: { time: "unixtime", temperature_2m: "°C" },
      hourly: { time: [0], temperature_2m: [11] },
      daily_units: { time: "unixtime", temperature_2m_max: "°C" },
      daily: { time: [0], temperature_2m_max: [15] },
      minutely_15_units: { time: "unixtime", temperature_2m: "°C" },
      minutely_15: { time: [0], temperature_2m: [10] },
      current_units: { time: "unixtime", temperature_2m: "°C" },
      current: { time: 0, temperature_2m: 10 },
    };

    const result = new OpenMeteoAdapter().adapt(raw, {
      latitude: 1,
      longitude: 2,
      hourly: [HourlyParams.Temperature],
    });

    expect(result.hourly).toBeDefined();
    expect(result.daily).toBeUndefined();
    expect(result.minutely15).toBeUndefined();
    expect(result.current).toBeUndefined();
    expect(result.currentUnits).toBeUndefined();
  });
});
