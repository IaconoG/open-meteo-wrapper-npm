import {
  CurrentWeather,
  HourlyValues,
  Minutely15Values,
  SeriesResolution,
  SeriesUnits,
  SeriesValues,
  TimeSeries,
  WeatherPoint,
  WeatherResponse,
  WindData,
} from "../types/weatherTypes";

const SECONDS_PER_DAY = 24 * 60 * 60;
const SECONDS_PER_HOUR = 60 * 60;
const SECONDS_PER_MINUTE = 60;
const MILLISECONDS_PER_SECOND = 1000;

const MINUTELY_15_INTERVAL_SECONDS = 15 * SECONDS_PER_MINUTE;
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface LocalDaySlice {
  dayKey: number;
  startEpochSeconds: number;
  endEpochSeconds: number;
  indices: number[];
}

export type LocalDayInput = number | Date | string;

export interface LocalDaySeries<TValues> extends TimeSeries<TValues> {
  dayKey: number;
  startEpochSeconds: number;
  endEpochSeconds: number;
}

export type SelectedCurrent =
  CurrentWeather | WeatherPoint<HourlyValues> | WeatherPoint<Minutely15Values>;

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

function sliceSeries<TValues>(
  series: TimeSeries<TValues>,
  indices: readonly number[],
): TimeSeries<TValues> {
  const validIndices = indices.filter(
    (index) => index >= 0 && index < series.time.length,
  );
  const values: Record<string, Array<number | null>> = {};
  for (const [key, array] of Object.entries(series.values)) {
    if (!Array.isArray(array)) continue;
    values[key] = validIndices.map((index) => {
      const value = (array as Array<number | null | undefined>)[index];
      return value === undefined ? null : value;
    });
  }

  const units: Record<string, string> = {};
  for (const [key, unit] of Object.entries(series.units)) {
    if (key in values && typeof unit === "string") {
      units[key] = unit;
    }
  }

  return {
    resolution: series.resolution,
    ...(series.intervalSeconds !== undefined
      ? { intervalSeconds: series.intervalSeconds }
      : {}),
    time: validIndices.map((index) => series.time[index]),
    values: values as unknown as SeriesValues<TValues>,
    units: units as unknown as SeriesUnits<TValues>,
  };
}

function resolveLocalDayKey(
  input: LocalDayInput,
  offsetSeconds: number,
): number | null {
  if (typeof input === "number") {
    return Number.isFinite(input) ? Math.trunc(input) : null;
  }

  if (input instanceof Date) {
    const milliseconds = input.getTime();
    if (!Number.isFinite(milliseconds)) return null;
    return getLocalDayKey(
      Math.floor(milliseconds / MILLISECONDS_PER_SECOND),
      offsetSeconds,
    );
  }

  const match = DATE_ONLY_PATTERN.exec(input);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMilliseconds = Date.UTC(year, month - 1, day);
  const date = new Date(utcMilliseconds);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return Math.floor(
    utcMilliseconds / (SECONDS_PER_DAY * MILLISECONDS_PER_SECOND),
  );
}

export function selectDayView<TValues>(
  series: TimeSeries<TValues>,
  day: LocalDayInput,
  offsetSeconds: number,
): LocalDaySeries<TValues> | null {
  const dayKey = resolveLocalDayKey(day, offsetSeconds);
  if (dayKey === null) return null;

  const indices = getSeriesDayIndices(series, offsetSeconds, dayKey);
  if (indices.length === 0) return null;

  const startEpochSeconds = dayKey * SECONDS_PER_DAY - offsetSeconds;
  return {
    ...sliceSeries(series, indices),
    dayKey,
    startEpochSeconds,
    endEpochSeconds: startEpochSeconds + SECONDS_PER_DAY,
  };
}

export function selectPast<TValues>(
  series: TimeSeries<TValues>,
  nowMs: number,
  offsetSeconds: number,
): TimeSeries<TValues> {
  const currentIndex = findSeriesIndexForNow(series, nowMs, offsetSeconds);
  const nowSeconds = Math.floor(nowMs / MILLISECONDS_PER_SECOND);
  const indices: number[] = [];

  for (let index = 0; index < series.time.length; index++) {
    const isPast =
      currentIndex === null
        ? series.time[index] <= nowSeconds
        : index < currentIndex;
    if (isPast) indices.push(index);
  }

  return sliceSeries(series, indices);
}

export function selectFuture<TValues>(
  series: TimeSeries<TValues>,
  nowMs: number,
  offsetSeconds: number,
): TimeSeries<TValues> {
  const currentIndex = findSeriesIndexForNow(series, nowMs, offsetSeconds);
  const nowSeconds = Math.floor(nowMs / MILLISECONDS_PER_SECOND);
  const indices: number[] = [];

  for (let index = 0; index < series.time.length; index++) {
    const isFuture =
      currentIndex === null
        ? series.time[index] > nowSeconds
        : index > currentIndex;
    if (isFuture) indices.push(index);
  }

  return sliceSeries(series, indices);
}

function isTimeSeries(
  source: TimeSeries<unknown> | WeatherResponse,
): source is TimeSeries<unknown> {
  return (
    "resolution" in source &&
    "time" in source &&
    Array.isArray((source as TimeSeries<unknown>).time)
  );
}

export function selectCurrent<TValues>(
  series: TimeSeries<TValues>,
  nowMs?: number,
  offsetSeconds?: number,
): WeatherPoint<TValues> | null;
export function selectCurrent(
  response: WeatherResponse,
  nowMs?: number,
): SelectedCurrent | null;
export function selectCurrent(
  source: TimeSeries<unknown> | WeatherResponse,
  nowMs: number = Date.now(),
  offsetSeconds: number = 0,
): WeatherPoint<unknown> | SelectedCurrent | null {
  if (isTimeSeries(source)) {
    return getCurrentSeriesPoint(source, nowMs, offsetSeconds);
  }

  if (source.current) return source.current;
  if (source.hourly) {
    return getCurrentSeriesPoint(source.hourly, nowMs, source.utcOffsetSeconds);
  }
  if (source.minutely15) {
    return getCurrentSeriesPoint(
      source.minutely15,
      nowMs,
      source.utcOffsetSeconds,
    );
  }

  return null;
}
