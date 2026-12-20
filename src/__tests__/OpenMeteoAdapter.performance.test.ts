import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import { buildHourlyResponse } from "../__tests-utils__/hourlyResponseBuilder";
import {
  DailyParams,
  HourlyParams,
  WeatherQueryMode,
} from "../types/weatherTypes";

describe("OpenMeteoAdapter - rendimiento", () => {
  it("adapta 24 días de hourly en tiempo lineal y sin Intl", () => {
    const raw = buildHourlyResponse({
      days: 24,
      offsetSeconds: -10800,
      timezone: "America/Argentina/Buenos_Aires",
    });
    const adapter = new OpenMeteoAdapter();
    const toLocaleStringSpy = jest.spyOn(Date.prototype, "toLocaleString");

    const start = performance.now();
    const result = adapter.adapt(raw, {
      latitude: raw.latitude,
      longitude: raw.longitude,
      mode: WeatherQueryMode.ForecastLength,
      hourly: [
        HourlyParams.Temperature,
        HourlyParams.WeatherCode,
        HourlyParams.WindSpeed,
        HourlyParams.UvIndex,
      ],
      daily: [
        DailyParams.TemperatureMax,
        DailyParams.TemperatureMin,
        DailyParams.Sunrise,
        DailyParams.Sunset,
      ],
      past_days: 7,
      forecast_days: 16,
    });
    const elapsed = performance.now() - start;

    expect(result.hourly?.time).toHaveLength(24 * 24);
    expect(result.hourly?.values.temperature_2m).toHaveLength(24 * 24);
    expect(result.hourly?.values.temperature_2m?.[0]).toBe(0);
    expect(result.hourly?.values.temperature_2m?.[575]).toBe(23);
    expect(result.daily?.time).toHaveLength(24);
    expect(result.daily?.values.temperature_2m_max?.[23]).toBe(43);
    expect(toLocaleStringSpy).not.toHaveBeenCalled();
    expect(elapsed).toBeLessThan(1000);

    toLocaleStringSpy.mockRestore();
  });

  it("adapta 17 días hourly dentro del umbral", () => {
    const raw = buildHourlyResponse({ days: 17 });
    const adapter = new OpenMeteoAdapter();

    const start = performance.now();
    const result = adapter.adapt(raw, {
      latitude: raw.latitude,
      longitude: raw.longitude,
      mode: WeatherQueryMode.ForecastLength,
      hourly: [
        HourlyParams.Temperature,
        HourlyParams.WeatherCode,
        HourlyParams.WindSpeed,
        HourlyParams.UvIndex,
      ],
      daily: [
        DailyParams.TemperatureMax,
        DailyParams.TemperatureMin,
        DailyParams.Sunrise,
        DailyParams.Sunset,
      ],
      forecast_days: 16,
    });
    const elapsed = performance.now() - start;

    expect(result.hourly?.time).toHaveLength(17 * 24);
    expect(result.daily?.time).toHaveLength(17);
    expect(elapsed).toBeLessThan(500);
  });
});
