import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import { buildHourlyResponse } from "../__tests-utils__/hourlyResponseBuilder";
import { WeatherQueryMode } from "../types/weatherTypes";

describe("OpenMeteoAdapter - rendimiento", () => {
  it("agrupa 24 días de hourly en tiempo lineal y sin Intl", () => {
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
      past_days: 7,
      forecast_days: 16,
    });
    const elapsed = performance.now() - start;

    expect(result.pastDay).toHaveLength(7);
    expect(result.currentDay.hourly).toHaveLength(24);
    expect(result.forecast).toHaveLength(16);
    expect(result.currentDay.hourly?.[0].temperature?.value).toBe(0);
    expect(result.forecast[15].hourly?.[23].temperature?.value).toBe(23);
    expect(toLocaleStringSpy).not.toHaveBeenCalled();
    expect(elapsed).toBeLessThan(1000);

    toLocaleStringSpy.mockRestore();
  });

  it("agrupa 17 días hourly dentro del umbral", () => {
    const raw = buildHourlyResponse({ days: 17 });
    const adapter = new OpenMeteoAdapter();

    const start = performance.now();
    const result = adapter.adapt(raw, {
      latitude: raw.latitude,
      longitude: raw.longitude,
      mode: WeatherQueryMode.ForecastLength,
      forecast_days: 16,
    });
    const elapsed = performance.now() - start;

    expect(result.forecast).toHaveLength(16);
    expect(elapsed).toBeLessThan(500);
  });
});
