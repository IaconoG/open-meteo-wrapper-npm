import { OpenMeteoClient } from "../services/api/OpenMeteoClient";
import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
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

  it("mapea et0_fao_evapotranspiration al modelo de dominio", () => {
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
      daily: {
        time: [0],
        et0_fao_evapotranspiration: [3.2],
        temperature_2m_max: [25],
        temperature_2m_min: [10],
      },
    };

    const result = new OpenMeteoAdapter().adapt(raw, 0, 0);

    expect(result.currentDay.et0ReferenceEvapotranspiration).toEqual({
      value: 3.2,
      unit: "mm",
    });
  });

  it("no tiene valores duplicados en los enums de variables", () => {
    const enums: string[][] = [
      Object.values(DailyParams),
      Object.values(HourlyParams),
      Object.values(CurrentParams),
    ];

    for (const values of enums) {
      expect(new Set(values).size).toBe(values.length);
    }
  });
});
