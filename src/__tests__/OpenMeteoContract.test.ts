import { OpenMeteoClient } from "../services/api/OpenMeteoClient";
import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
  Minutely15Params,
} from "../types/weatherTypes";
import { WeatherData } from "../types/apiTypes";

const originalFetch = global.fetch;

describe("Open-Meteo contract - et0", () => {
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("envía et0_fao_evapotranspiration en daily", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        latitude: 1,
        longitude: 2,
        timezone: "UTC",
        hourly: { time: [] },
        daily: { time: [] },
      }),
    });

    const client = new OpenMeteoClient();
    await client.fetchRaw({
      latitude: 1,
      longitude: 2,
      hourly: [],
      daily: [DailyParams.Et0ReferenceEvapotranspiration],
      timezone: "UTC",
      past_days: 0,
      forecast_days: 1,
    });

    const url = new URL((global.fetch as jest.Mock).mock.calls[0][0]);
    expect(url.searchParams.get("daily")).toBe("et0_fao_evapotranspiration");
    expect(url.searchParams.get("daily")).not.toContain("et0_reference");
  });

  it("mapea et0_fao_evapotranspiration al modelo de dominio con unidad cruda", () => {
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
      daily_units: {
        time: "unixtime",
        et0_fao_evapotranspiration: "mm",
        temperature_2m_max: "°C",
      },
      daily: {
        time: [0],
        et0_fao_evapotranspiration: [3.2],
        temperature_2m_max: [25],
      },
    };

    const result = new OpenMeteoAdapter().adapt(raw, {
      latitude: 1,
      longitude: 2,
      daily: [DailyParams.Et0ReferenceEvapotranspiration],
    });

    expect(result.daily?.values.et0_fao_evapotranspiration).toEqual([3.2]);
    expect(result.daily?.units.et0_fao_evapotranspiration).toBe("mm");
  });

  it("no tiene valores duplicados en los enums de variables", () => {
    const enums: string[][] = [
      Object.values(DailyParams),
      Object.values(HourlyParams),
      Object.values(CurrentParams),
      Object.values(Minutely15Params),
    ];

    for (const values of enums) {
      expect(new Set(values).size).toBe(values.length);
    }
  });
});
