import { WeatherData } from "../types/apiTypes";
import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import { HourlyParams } from "../types/weatherTypes";

const epochSeconds = (iso: string): number => Date.parse(iso) / 1000;

describe("OpenMeteoAdapter - horas faltantes", () => {
  it("conserva solo los timestamps presentes y alinea valores faltantes como null", () => {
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
        time: [
          epochSeconds("2026-02-01T01:00:00Z"),
          epochSeconds("2026-02-01T05:00:00Z"),
        ],
        temperature_2m: [10],
        weather_code: [0, 0],
      },
    };

    const result = new OpenMeteoAdapter().adapt(raw, {
      latitude: 1,
      longitude: 2,
      hourly: [
        HourlyParams.Temperature,
        HourlyParams.WeatherCode,
        HourlyParams.RelativeHumidity,
      ],
    });

    expect(result.hourly?.time).toEqual([
      epochSeconds("2026-02-01T01:00:00Z"),
      epochSeconds("2026-02-01T05:00:00Z"),
    ]);
    expect(result.hourly?.values).toEqual({
      temperature_2m: [10, null],
      weather_code: [0, 0],
      relative_humidity_2m: [null, null],
    });
    expect(result.hourly?.units).toEqual({
      temperature_2m: "°C",
      weather_code: "wmo code",
    });
    expect(result).not.toHaveProperty("currentDay");
  });
});
