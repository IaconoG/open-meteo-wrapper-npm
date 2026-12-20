import { WeatherData } from "../types/apiTypes";
import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import { DailyParams, HourlyParams } from "../types/weatherTypes";

const epochSeconds = (iso: string): number => Date.parse(iso) / 1000;

describe("OpenMeteoAdapter - timezone handling", () => {
  it("deriva el offset de la zona horaria y conserva timestamps absolutos", () => {
    const raw = {
      latitude: 1,
      longitude: 2,
      timezone: "America/Sao_Paulo",
      hourly_units: { time: "unixtime", temperature_2m: "°C" },
      hourly: {
        time: ["2026-02-01T00:00:00-03:00", "2026-02-01T01:00:00-03:00"],
        temperature_2m: [12, 13],
      },
      daily_units: { time: "unixtime", temperature_2m_max: "°C" },
      daily: {
        time: ["2026-02-01"],
        temperature_2m_max: [14],
      },
    } as WeatherData;

    const result = new OpenMeteoAdapter().adapt(raw, {
      latitude: 1,
      longitude: 2,
      hourly: [HourlyParams.Temperature],
      daily: [DailyParams.TemperatureMax],
    });

    expect(result.utcOffsetSeconds).toBe(-10800);
    expect(result.hourly?.time).toEqual([
      epochSeconds("2026-02-01T00:00:00-03:00"),
      epochSeconds("2026-02-01T01:00:00-03:00"),
    ]);
    expect(result.hourly?.values.temperature_2m).toEqual([12, 13]);
    expect(result.daily?.time).toEqual([epochSeconds("2026-02-01T03:00:00Z")]);
    expect(result.daily?.values.temperature_2m_max).toEqual([14]);
  });

  it("resuelve strings de hora local con el offset del request", () => {
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "America/Sao_Paulo",
      utc_offset_seconds: -10800,
      hourly_units: { time: "unixtime", temperature_2m: "°C" },
      hourly: {
        time: ["2026-02-01T00:00", "2026-02-01T01:00"],
        temperature_2m: [12, 13],
      },
    };

    const result = new OpenMeteoAdapter().adapt(raw, {
      latitude: 1,
      longitude: 2,
      hourly: [HourlyParams.Temperature],
    });

    expect(result.hourly?.time).toEqual([
      epochSeconds("2026-02-01T03:00:00Z"),
      epochSeconds("2026-02-01T04:00:00Z"),
    ]);
  });

  it("no convierte timestamps inválidos y mantiene la alineación", () => {
    const valid = epochSeconds("2026-02-01T00:00:00Z");
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
      hourly_units: { time: "unixtime", temperature_2m: "°C" },
      hourly: {
        time: [valid, "not-a-date", valid + 3600],
        temperature_2m: [12, 99, 13],
      },
    };

    const result = new OpenMeteoAdapter().adapt(raw, {
      latitude: 1,
      longitude: 2,
      hourly: [HourlyParams.Temperature],
    });

    expect(result.hourly?.time).toEqual([valid, valid + 3600]);
    expect(result.hourly?.values.temperature_2m).toEqual([12, 13]);
  });
});
