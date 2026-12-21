import { WeatherData } from "../types/apiTypes";
import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import { buenosAiresUnixtimeResponse } from "../__tests-utils__/openMeteoBuenosAires";
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
} from "../types/weatherTypes";
import { getSeriesLocalDays } from "../utils/selectors";

const epochSeconds = (iso: string): number => Date.parse(iso) / 1000;

describe("OpenMeteoAdapter - timestamps absolutos", () => {
  const adapter = new OpenMeteoAdapter();

  it("interpreta epoch unixtime de Buenos Aires y conserva unidades crudas", () => {
    const result = adapter.adapt(buenosAiresUnixtimeResponse, {
      latitude: -34.6,
      longitude: -58.4,
      current: [
        CurrentParams.Temperature,
        CurrentParams.WeatherCode,
        CurrentParams.WindSpeed,
      ],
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
        DailyParams.DaylightDuration,
      ],
    });

    expect(result.utcOffsetSeconds).toBe(-10800);
    expect(result.hourly?.time).toHaveLength(24);
    expect(result.hourly?.time[0]).toBe(1797562800);
    expect(result.hourly?.time[23]).toBe(1797562800 + 23 * 3600);
    expect(result.hourly?.values.temperature_2m?.[0]).toBe(21.4);
    expect(result.hourly?.values.temperature_2m?.[23]).toBe(23.2);
    expect(result.hourly?.units.temperature_2m).toBe("°C");
    expect(result.hourly?.units.uv_index).toBe("");

    expect(result.daily?.values.sunrise).toEqual([1797582964]);
    expect(result.daily?.values.sunset).toEqual([1797635076]);
    expect(result.daily?.values.daylight_duration).toEqual([52093.65]);
    expect(result.daily?.units.daylight_duration).toBe("s");

    expect(result.current).toEqual({
      time: 1797574500,
      intervalSeconds: 900,
      temperature_2m: 19.3,
      weather_code: 81,
      wind_speed_10m: 10,
    });
    expect(result.currentUnits).toEqual({
      time: "unixtime",
      interval: "seconds",
      temperature_2m: "°C",
      weather_code: "wmo code",
      wind_speed_10m: "km/h",
    });

    const localDays = getSeriesLocalDays(
      result.hourly!,
      result.utcOffsetSeconds,
    );
    expect(localDays).toHaveLength(1);
    expect(localDays[0].startEpochSeconds).toBe(
      epochSeconds("2026-12-18T03:00:00Z"),
    );
    expect(localDays[0].indices).toHaveLength(24);
  });

  it("parsea wall-clock sin offset con el offset del request y no con el del runtime", () => {
    const raw: WeatherData = {
      latitude: -34.6,
      longitude: -58.4,
      timezone: "UTC",
      utc_offset_seconds: 0,
      hourly_units: { time: "unixtime", temperature_2m: "°C" },
      hourly: {
        time: ["2026-12-18T00:00", "2026-12-18T01:00", "2026-12-18T02:00"],
        temperature_2m: [20.5, 20.1, 19.8],
      },
      daily_units: {
        time: "unixtime",
        temperature_2m_max: "°C",
        temperature_2m_min: "°C",
      },
      daily: {
        time: ["2026-12-18"],
        temperature_2m_max: [30],
        temperature_2m_min: [20],
      },
      current: { time: "2026-12-18T04:15", temperature_2m: 21 },
    };

    const result = adapter.adapt(raw, {
      latitude: -34.6,
      longitude: -58.4,
      current: [CurrentParams.Temperature],
      hourly: [HourlyParams.Temperature],
      daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
    });

    expect(result.utcOffsetSeconds).toBe(0);
    expect(result.hourly?.time).toEqual([
      epochSeconds("2026-12-18T00:00:00Z"),
      epochSeconds("2026-12-18T01:00:00Z"),
      epochSeconds("2026-12-18T02:00:00Z"),
    ]);
    expect(result.hourly?.values.temperature_2m).toEqual([20.5, 20.1, 19.8]);
    expect(result.daily?.time).toEqual([epochSeconds("2026-12-18T00:00:00Z")]);
    expect(result.current?.time).toBe(epochSeconds("2026-12-18T04:15:00Z"));
    expect(result.current?.temperature_2m).toBe(21);
  });
});
