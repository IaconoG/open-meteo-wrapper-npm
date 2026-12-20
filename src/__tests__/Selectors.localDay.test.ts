import {
  HourlyValues,
  Minutely15Values,
  TimeSeries,
} from "../types/weatherTypes";
import {
  findSeriesIndexForNow,
  getCurrentSeriesPoint,
  getLocalDayKey,
  getResolutionIntervalSeconds,
  getSeriesDayIndices,
  getSeriesLocalDays,
  getSeriesPoint,
  getWindAt,
} from "../utils/selectors";
import { buildHourlySeries } from "../__tests-utils__/weatherResponseBuilder";

const epochSeconds = (iso: string): number => Date.parse(iso) / 1000;

describe("selectores puros de series", () => {
  it("agrupa por día local usando el offset fijo", () => {
    const series = buildHourlySeries([
      { epochSeconds: epochSeconds("2026-12-18T03:00:00Z"), temperature: 20 },
      { epochSeconds: epochSeconds("2026-12-18T04:00:00Z"), temperature: 19 },
      { epochSeconds: epochSeconds("2026-12-19T03:00:00Z"), temperature: 18 },
    ]);

    const dayKey = getLocalDayKey(epochSeconds("2026-12-18T03:00:00Z"), -10800);
    expect(getLocalDayKey(epochSeconds("2026-12-18T04:00:00Z"), -10800)).toBe(
      dayKey,
    );

    const days = getSeriesLocalDays(series, -10800);
    expect(days).toHaveLength(2);
    expect(days[0]).toEqual({
      dayKey,
      startEpochSeconds: epochSeconds("2026-12-18T03:00:00Z"),
      endEpochSeconds: epochSeconds("2026-12-19T03:00:00Z"),
      indices: [0, 1],
    });
    expect(days[1].indices).toEqual([2]);
    expect(getSeriesDayIndices(series, -10800, dayKey)).toEqual([0, 1]);
  });

  it("devuelve un punto alineado con valores nulos cuando faltan", () => {
    const series = buildHourlySeries([
      { epochSeconds: epochSeconds("2026-12-18T04:00:00Z"), temperature: 21 },
      { epochSeconds: epochSeconds("2026-12-18T05:00:00Z") },
    ]);

    expect(getSeriesPoint(series, 0)).toEqual({
      time: epochSeconds("2026-12-18T04:00:00Z"),
      values: { temperature_2m: 21 },
    });
    expect(getSeriesPoint(series, 1)).toEqual({
      time: epochSeconds("2026-12-18T05:00:00Z"),
      values: { temperature_2m: null },
    });
    expect(getSeriesPoint(series, 2)).toBeNull();
  });

  it("encuentra el índice actual por bucket de resolución y respeta el offset", () => {
    const hourly = buildHourlySeries([
      { epochSeconds: epochSeconds("2026-12-18T03:00:00Z"), temperature: 20 },
      { epochSeconds: epochSeconds("2026-12-18T04:00:00Z"), temperature: 21 },
      { epochSeconds: epochSeconds("2026-12-18T05:00:00Z"), temperature: 22 },
    ]);
    const nowMs = Date.parse("2026-12-18T04:30:00Z");

    expect(findSeriesIndexForNow(hourly, nowMs, 0)).toBe(1);
    expect(
      getCurrentSeriesPoint(hourly, nowMs, -10800)?.values.temperature_2m,
    ).toBe(21);

    const minutely: TimeSeries<Minutely15Values> = {
      resolution: "minutely_15",
      intervalSeconds: 900,
      time: [
        epochSeconds("2026-12-18T04:00:00Z"),
        epochSeconds("2026-12-18T04:15:00Z"),
      ],
      values: { temperature_2m: [20, 21] },
      units: { temperature_2m: "°C" },
    };
    expect(getResolutionIntervalSeconds("minutely_15")).toBe(900);
    expect(getResolutionIntervalSeconds("daily")).toBeUndefined();
    expect(
      getCurrentSeriesPoint(minutely, Date.parse("2026-12-18T04:16:00Z"), 0)
        ?.time,
    ).toBe(epochSeconds("2026-12-18T04:15:00Z"));
  });

  it("no fabrica viento: speed opcional y se omite si no hay datos", () => {
    const series: TimeSeries<HourlyValues> = {
      resolution: "hourly",
      intervalSeconds: 3600,
      time: [0, 3600, 7200],
      values: {
        wind_speed_10m: [null, 10, 12],
        wind_direction_10m: [180, 190, null],
        wind_gusts_10m: [null, null, 30],
      },
      units: {
        wind_speed_10m: "km/h",
        wind_direction_10m: "°",
        wind_gusts_10m: "km/h",
      },
    };

    expect(getWindAt(series, 0)).toEqual({ direction: 180 });
    expect(getWindAt(series, 1)).toEqual({ speed: 10, direction: 190 });
    expect(getWindAt(series, 2)).toEqual({ speed: 12, gusts: 30 });
    expect(getWindAt(series, 99)).toBeUndefined();
  });
});
