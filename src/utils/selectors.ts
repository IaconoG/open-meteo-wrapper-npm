import {
  SeriesResolution,
  TimeSeries,
  WeatherPoint,
  WindData,
} from "../types/weatherTypes";

const SECONDS_PER_DAY = 24 * 60 * 60;
const SECONDS_PER_HOUR = 60 * 60;
const SECONDS_PER_MINUTE = 60;

const MINUTELY_15_INTERVAL_SECONDS = 15 * SECONDS_PER_MINUTE;

export interface LocalDaySlice {
  dayKey: number;
  startEpochSeconds: number;
  endEpochSeconds: number;
  indices: number[];
}

export function getLocalDayKey(
  epochSeconds: number,
  offsetSeconds: number,
): number {
  return Math.floor((epochSeconds + offsetSeconds) / SECONDS_PER_DAY);
}

export function getSeriesLocalDays<TValues>(
  series: TimeSeries<TValues>,
  offsetSeconds: number,
): LocalDaySlice[] {
  const indicesByDay = new Map<number, number[]>();

  for (let index = 0; index < series.time.length; index++) {
    const epochSeconds = series.time[index];
    if (!Number.isFinite(epochSeconds)) continue;

    const dayKey = getLocalDayKey(epochSeconds, offsetSeconds);
    const dayIndices = indicesByDay.get(dayKey);
    if (dayIndices) {
      dayIndices.push(index);
    } else {
      indicesByDay.set(dayKey, [index]);
    }
  }

  return Array.from(indicesByDay.entries())
    .sort(([a], [b]) => a - b)
    .map(([dayKey, indices]) => {
      const startEpochSeconds = dayKey * SECONDS_PER_DAY - offsetSeconds;
      return {
        dayKey,
        startEpochSeconds,
        endEpochSeconds: startEpochSeconds + SECONDS_PER_DAY,
        indices,
      };
    });
}

export function getSeriesDayIndices<TValues>(
  series: TimeSeries<TValues>,
  offsetSeconds: number,
  dayKey: number,
): number[] {
  const day = getSeriesLocalDays(series, offsetSeconds).find(
    (candidate) => candidate.dayKey === dayKey,
  );
  return day ? day.indices : [];
}

export function getSeriesPoint<TValues>(
  series: TimeSeries<TValues>,
  index: number,
): WeatherPoint<TValues> | null {
  const time = series.time[index];
  if (time === undefined) return null;

  const values: Record<string, number | null> = {};
  for (const [key, array] of Object.entries(series.values)) {
    if (!Array.isArray(array)) continue;
    const value = array[index];
    values[key] = value === undefined ? null : value;
  }

  return {
    time,
    values: values as WeatherPoint<TValues>["values"],
  };
}

export function getResolutionIntervalSeconds(
  resolution: SeriesResolution,
): number | undefined {
  if (resolution === "minutely_15") return MINUTELY_15_INTERVAL_SECONDS;
  if (resolution === "hourly") return SECONDS_PER_HOUR;
  return undefined;
}

function getBucketKey(
  epochSeconds: number,
  offsetSeconds: number,
  intervalSeconds: number,
): number {
  return Math.floor((epochSeconds + offsetSeconds) / intervalSeconds);
}

export function findSeriesIndexForNow<TValues>(
  series: TimeSeries<TValues>,
  nowMs: number,
  offsetSeconds: number,
): number | null {
  const nowSeconds = Math.floor(nowMs / 1000);
  const intervalSeconds =
    series.intervalSeconds ?? getResolutionIntervalSeconds(series.resolution);

  if (intervalSeconds === undefined) {
    const targetDayKey = getLocalDayKey(nowSeconds, offsetSeconds);
    for (let index = 0; index < series.time.length; index++) {
      if (getLocalDayKey(series.time[index], offsetSeconds) === targetDayKey) {
        return index;
      }
    }
    return null;
  }

  const targetBucket = getBucketKey(nowSeconds, offsetSeconds, intervalSeconds);
  for (let index = 0; index < series.time.length; index++) {
    if (
      getBucketKey(series.time[index], offsetSeconds, intervalSeconds) ===
      targetBucket
    ) {
      return index;
    }
  }

  return null;
}

export function getCurrentSeriesPoint<TValues>(
  series: TimeSeries<TValues>,
  nowMs: number,
  offsetSeconds: number,
): WeatherPoint<TValues> | null {
  const index = findSeriesIndexForNow(series, nowMs, offsetSeconds);
  return index === null ? null : getSeriesPoint(series, index);
}

export function getWindAt<TValues>(
  series: TimeSeries<TValues>,
  index: number,
): WindData | undefined {
  const values = series.values as Record<
    string,
    Array<number | null> | undefined
  >;
  const speed = values.wind_speed_10m?.[index];
  const direction = values.wind_direction_10m?.[index];
  const gusts = values.wind_gusts_10m?.[index];

  const wind: WindData = {};
  if (typeof speed === "number" && Number.isFinite(speed)) {
    wind.speed = speed;
  }
  if (typeof direction === "number" && Number.isFinite(direction)) {
    wind.direction = direction;
  }
  if (typeof gusts === "number" && Number.isFinite(gusts)) {
    wind.gusts = gusts;
  }

  return Object.keys(wind).length > 0 ? wind : undefined;
}
