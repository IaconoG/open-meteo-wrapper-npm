import { WeatherData } from "../types/apiTypes";
import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import fullHourlyResponse from "../__tests-utils__/fullHourlyResponse";
import { DailyParams, HourlyParams } from "../types/weatherTypes";

describe("OpenMeteoAdapter - integración mínima", () => {
  it("crea la serie horaria alineada con el fixture completo", () => {
    const adapter = new OpenMeteoAdapter();
    const result = adapter.adapt(fullHourlyResponse as WeatherData, {
      latitude: fullHourlyResponse.latitude,
      longitude: fullHourlyResponse.longitude,
      hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
      daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
    });

    expect(result.hourly?.time).toHaveLength(24);
    expect(result.hourly?.values.temperature_2m?.[0]).toBe(0);
    expect(result.hourly?.values.temperature_2m?.[23]).toBe(23);
    expect(result.hourly?.values.weather_code?.[0]).toBe(0);
    expect(result.daily?.values.temperature_2m_max).toEqual([23]);
    expect(result.daily?.values.temperature_2m_min).toEqual([0]);
    expect(result.hourly?.units.temperature_2m).toBe("°C");
    expect(result.current).toBeUndefined();
  });
});
