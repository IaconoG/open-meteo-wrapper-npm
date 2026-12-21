import { WeatherData } from "../types/apiTypes";
import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
} from "../types/weatherTypes";

describe("OpenMeteoAdapter - bloques ausentes", () => {
  const adapter = new OpenMeteoAdapter();

  it("expone current solo si se solicita y marca como null los valores faltantes", () => {
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
      current_units: {
        time: "unixtime",
        interval: "seconds",
        temperature_2m: "°C",
        weather_code: "wmo code",
      },
      current: { time: 0, interval: 900, temperature_2m: 10 },
    };

    const result = adapter.adapt(raw, {
      latitude: 1,
      longitude: 2,
      current: [
        CurrentParams.Temperature,
        CurrentParams.WeatherCode,
        CurrentParams.RelativeHumidity,
      ],
    });

    expect(result.current).toEqual({
      time: 0,
      intervalSeconds: 900,
      temperature_2m: 10,
      weather_code: null,
      relative_humidity_2m: null,
    });
    expect(result.currentUnits).toEqual({
      time: "unixtime",
      interval: "seconds",
      temperature_2m: "°C",
      weather_code: "wmo code",
    });
    expect(result.hourly).toBeUndefined();
    expect(result.daily).toBeUndefined();
    expect(result.minutely15).toBeUndefined();
  });

  it("tolera daily sin hourly", () => {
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
        time: [0],
        temperature_2m_max: [25],
        temperature_2m_min: [10],
      },
    };

    const result = adapter.adapt(raw, {
      latitude: 1,
      longitude: 2,
      daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
    });

    expect(result.daily?.time).toEqual([0]);
    expect(result.daily?.values).toEqual({
      temperature_2m_max: [25],
      temperature_2m_min: [10],
    });
    expect(result.hourly).toBeUndefined();
    expect(result).not.toHaveProperty("currentDay");
  });

  it("omite bloques solicitados cuando la API no los devuelve", () => {
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
    };

    const result = adapter.adapt(raw, {
      latitude: 1,
      longitude: 2,
      hourly: [HourlyParams.Temperature],
      daily: [DailyParams.TemperatureMax],
      current: [CurrentParams.Temperature],
    });

    expect(result).toEqual({
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utcOffsetSeconds: 0,
    });
  });
});
