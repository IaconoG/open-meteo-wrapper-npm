import { WeatherData } from "../types/apiTypes";
import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";

describe("OpenMeteoAdapter - bloques ausentes", () => {
  const adapter = new OpenMeteoAdapter();

  it("tolera una respuesta solo con current", () => {
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
      current: { time: 0, interval: 900, temperature_2m: 10 },
    };

    const result = adapter.adapt(raw, 0, 0);

    expect(result.currentDay).toEqual({});
    expect(result.pastDay).toEqual([]);
    expect(result.forecast).toEqual([]);
    expect(result.current?.temperature?.value).toBe(10);
    expect(result.current?.time?.value.toISOString()).toBe(
      "1970-01-01T00:00:00.000Z",
    );
  });

  it("tolera daily sin hourly", () => {
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
      daily: {
        time: [0],
        temperature_2m_max: [25],
        temperature_2m_min: [10],
      },
    };

    const result = adapter.adapt(raw, 0, 0);

    expect(result.currentDay.temperatureMax?.value).toBe(25);
    expect(result.currentDay.hourly).toHaveLength(24);
    expect(result.currentDay.hourly?.[0].hour?.value.toISOString()).toBe(
      "1970-01-01T00:00:00.000Z",
    );
  });
});
