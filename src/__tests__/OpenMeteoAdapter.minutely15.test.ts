import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import { WeatherData } from "../types/apiTypes";
import {
  minutely15Response,
  MINUTELY_15_INTERVAL_SECONDS,
  MINUTELY_15_START_EPOCH_SECONDS,
} from "../__tests-utils__/minutely15Response";
import { Minutely15Params } from "../types/weatherTypes";

const epochSeconds = (iso: string): number => Date.parse(iso) / 1000;

describe("OpenMeteoAdapter - minutely_15", () => {
  it("adapta el bloque minutely_15 con resolución, intervalo, valores alineados y unidades crudas", () => {
    const result = new OpenMeteoAdapter().adapt(minutely15Response, {
      latitude: -34.622143,
      longitude: -58.40909,
      minutely_15: Object.values(Minutely15Params),
    });

    expect(result.minutely15?.resolution).toBe("minutely_15");
    expect(result.minutely15?.intervalSeconds).toBe(
      MINUTELY_15_INTERVAL_SECONDS,
    );
    expect(result.minutely15?.time).toEqual([
      MINUTELY_15_START_EPOCH_SECONDS,
      MINUTELY_15_START_EPOCH_SECONDS + MINUTELY_15_INTERVAL_SECONDS,
      MINUTELY_15_START_EPOCH_SECONDS + 2 * MINUTELY_15_INTERVAL_SECONDS,
      MINUTELY_15_START_EPOCH_SECONDS + 3 * MINUTELY_15_INTERVAL_SECONDS,
    ]);
    expect(result.minutely15?.values.temperature_2m).toEqual([
      20.3,
      null,
      20.7,
      21.1,
    ]);
    expect(result.minutely15?.values.precipitation).toEqual([0, 0.2, null, 0]);
    expect(result.minutely15?.values.visibility).toEqual([
      4820,
      null,
      5000,
      6100,
    ]);
    expect(result.minutely15?.values.wind_speed_10m).toEqual([
      9.8,
      null,
      11.2,
      12.1,
    ]);
    expect(result.minutely15?.units).toEqual({
      temperature_2m: "°C",
      precipitation: "mm",
      weather_code: "wmo code",
      visibility: "m",
      wind_speed_10m: "km/h",
      wind_direction_10m: "°",
      wind_gusts_10m: "km/h",
      uv_index: "",
      is_day: "",
    });
    expect(result.hourly).toBeUndefined();
    expect(result.daily).toBeUndefined();
    expect(result.current).toBeUndefined();
  });

  it("solo expone las variables minutely_15 solicitadas", () => {
    const result = new OpenMeteoAdapter().adapt(minutely15Response, {
      latitude: -34.622143,
      longitude: -58.40909,
      minutely_15: [
        Minutely15Params.Temperature,
        Minutely15Params.Precipitation,
      ],
    });

    expect(Object.keys(result.minutely15?.values ?? {})).toEqual([
      "temperature_2m",
      "precipitation",
    ]);
    expect(result.minutely15?.units).toEqual({
      temperature_2m: "°C",
      precipitation: "mm",
    });
    expect(result.minutely15?.values).not.toHaveProperty("visibility");
  });

  it("mantiene null alineado cuando falta la variable o el bloque", () => {
    const raw: WeatherData = {
      latitude: 1,
      longitude: 2,
      timezone: "UTC",
      utc_offset_seconds: 0,
      minutely_15_units: { time: "unixtime", temperature_2m: "°C" },
      minutely_15: {
        time: [0, 900],
        temperature_2m: [10, 11],
      },
    };

    const adapter = new OpenMeteoAdapter();
    const partial = adapter.adapt(raw, {
      latitude: 1,
      longitude: 2,
      minutely_15: [
        Minutely15Params.Temperature,
        Minutely15Params.Precipitation,
      ],
    });
    const missingBlock = adapter.adapt(
      {
        latitude: 1,
        longitude: 2,
        timezone: "UTC",
        utc_offset_seconds: 0,
      },
      {
        latitude: 1,
        longitude: 2,
        minutely_15: [Minutely15Params.Temperature],
      },
    );

    expect(partial.minutely15?.values).toEqual({
      temperature_2m: [10, 11],
      precipitation: [null, null],
    });
    expect(partial.minutely15?.units).toEqual({ temperature_2m: "°C" });
    expect(missingBlock.minutely15).toBeUndefined();
  });

  it("interpreta horas locales minutely_15 con el offset del request", () => {
    const raw: WeatherData = {
      latitude: -34.6,
      longitude: -58.4,
      timezone: "America/Argentina/Buenos_Aires",
      utc_offset_seconds: -10800,
      minutely_15_units: { time: "unixtime", temperature_2m: "°C" },
      minutely_15: {
        time: ["2026-12-18T06:15", "2026-12-18T06:30"],
        temperature_2m: [20, 20.5],
      },
    };

    const result = new OpenMeteoAdapter().adapt(raw, {
      latitude: -34.6,
      longitude: -58.4,
      minutely_15: [Minutely15Params.Temperature],
    });

    expect(result.minutely15?.time).toEqual([
      epochSeconds("2026-12-18T09:15:00Z"),
      epochSeconds("2026-12-18T09:30:00Z"),
    ]);
  });
});
