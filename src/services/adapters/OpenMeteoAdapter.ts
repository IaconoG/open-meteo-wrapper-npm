import { ApiTime, ApiUnits, WeatherData } from "../../types/apiTypes";
import {
  CurrentParams,
  CurrentUnits,
  CurrentWeather,
  DailyParams,
  DailyValues,
  FetchWeatherProps,
  HourlyParams,
  HourlyValues,
  Minutely15Params,
  Minutely15Values,
  SeriesResolution,
  TimeSeries,
  WeatherResponse,
} from "../../types/weatherTypes";

export interface IWeatherAdapter {
  adapt(raw: WeatherData, params: FetchWeatherProps): WeatherResponse;
}

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 60 * SECONDS_PER_MINUTE;
const MILLISECONDS_PER_SECOND = 1000;

const MINUTELY_15_INTERVAL_SECONDS = 15 * SECONDS_PER_MINUTE;
const HOURLY_INTERVAL_SECONDS = SECONDS_PER_HOUR;

const MINUTELY_15_PARAMS = Object.values(Minutely15Params);
const HOURLY_PARAMS = Object.values(HourlyParams);
const DAILY_PARAMS = Object.values(DailyParams);
const DAILY_TIME_PARAMS = [DailyParams.Sunrise, DailyParams.Sunset];

const WALL_CLOCK_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function hasExplicitOffset(value: string): boolean {
  return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
}

function parseWallClockSeconds(value: string): number | null {
  const match = WALL_CLOCK_PATTERN.exec(value);
  if (!match) return null;

  const [, year, month, day, hour = "0", minute = "0", second = "0"] = match;
  return (
    Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
    ) / MILLISECONDS_PER_SECOND
  );
}

/**
 * Convierte un timestamp de Open-Meteo a epoch en segundos.
 * Los valores numéricos y los strings con offset son absolutos; los strings
 * sin offset representan hora local y se resuelven con el offset del request.
 */
function normalizeEpochSeconds(
  value: ApiTime | null | undefined,
  offsetSeconds: number,
): number {
  if (value === null || value === undefined) {
    return Number.NaN;
  }

  if (value instanceof Date) {
    return value.getTime() / MILLISECONDS_PER_SECOND;
  }

  if (isFiniteNumber(value)) {
    return value > 1e12 ? value / MILLISECONDS_PER_SECOND : value;
  }

  const text = value.trim();
  if (/^\d+$/.test(text)) {
    const numeric = Number(text);
    return numeric > 1e12 ? numeric / MILLISECONDS_PER_SECOND : numeric;
  }

  if (hasExplicitOffset(text)) {
    return Date.parse(text) / MILLISECONDS_PER_SECOND;
  }

  const wallClockSeconds = parseWallClockSeconds(text);
  if (wallClockSeconds !== null) {
    return wallClockSeconds - offsetSeconds;
  }

  return Date.parse(text) / MILLISECONDS_PER_SECOND;
}

function toReferenceInstantMs(
  value: ApiTime | null | undefined,
): number | null {
  if (value === null || value === undefined) return null;

  if (value instanceof Date) {
    const milliseconds = value.getTime();
    return Number.isFinite(milliseconds) ? milliseconds : null;
  }

  if (isFiniteNumber(value)) {
    return value > 1e12 ? value : value * MILLISECONDS_PER_SECOND;
  }

  const text = value.trim();
  if (/^\d+$/.test(text)) {
    const numeric = Number(text);
    return numeric > 1e12 ? numeric : numeric * MILLISECONDS_PER_SECOND;
  }

  if (hasExplicitOffset(text)) {
    const parsed = Date.parse(text);
    return Number.isFinite(parsed) ? parsed : null;
  }

  const wallClockSeconds = parseWallClockSeconds(text);
  return wallClockSeconds === null
    ? null
    : wallClockSeconds * MILLISECONDS_PER_SECOND;
}

function getReferenceInstantMs(raw: WeatherData): number | null {
  const candidates: Array<ApiTime | null | undefined> = [
    raw.current?.time,
    raw.daily?.time?.[0],
    raw.minutely_15?.time?.[0],
    raw.hourly?.time?.[0],
  ];

  for (const candidate of candidates) {
    const instant = toReferenceInstantMs(candidate);
    if (instant !== null) return instant;
  }

  return null;
}

function getTimeZoneOffsetSeconds(timeZone: string, instantMs: number): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(instantMs));

    const read = (type: Intl.DateTimeFormatPartTypes): number => {
      const part = parts.find((item) => item.type === type);
      return part ? Number(part.value) : 0;
    };

    const wallClockMs = Date.UTC(
      read("year"),
      read("month") - 1,
      read("day"),
      read("hour"),
      read("minute"),
      read("second"),
    );

    return Math.round((wallClockMs - instantMs) / MILLISECONDS_PER_SECOND);
  } catch {
    return 0;
  }
}

/**
 * Open-Meteo fija `utc_offset_seconds` por request. Si un cliente no lo
 * devuelve, se deriva una sola vez desde la zona horaria y el primer timestamp.
 */
function resolveUtcOffsetSeconds(raw: WeatherData): number {
  if (isFiniteNumber(raw.utc_offset_seconds)) {
    return raw.utc_offset_seconds;
  }

  const referenceInstantMs = getReferenceInstantMs(raw);
  if (referenceInstantMs === null || !raw.timezone) {
    return 0;
  }

  return getTimeZoneOffsetSeconds(raw.timezone, referenceInstantMs);
}

interface NormalizedSeriesTimes {
  indices: number[];
  time: number[];
}

function normalizeSeriesTimes(
  rawTime: readonly ApiTime[],
  offsetSeconds: number,
): NormalizedSeriesTimes {
  const indices: number[] = [];
  const time: number[] = [];

  for (let index = 0; index < rawTime.length; index++) {
    const epochSeconds = normalizeEpochSeconds(rawTime[index], offsetSeconds);
    if (!Number.isFinite(epochSeconds)) continue;
    indices.push(index);
    time.push(epochSeconds);
  }

  return { indices, time };
}

function normalizeSeriesValue(
  value: unknown,
  isTimeParam: boolean,
  offsetSeconds: number,
): number | null {
  if (value === null || value === undefined) return null;

  if (isTimeParam) {
    if (
      typeof value !== "number" &&
      typeof value !== "string" &&
      !(value instanceof Date)
    ) {
      return null;
    }
    const epochSeconds = normalizeEpochSeconds(value, offsetSeconds);
    return Number.isFinite(epochSeconds) ? epochSeconds : null;
  }

  return isFiniteNumber(value) ? value : null;
}

interface BuildSeriesOptions {
  resolution: SeriesResolution;
  intervalSeconds?: number;
  requestedParams?: readonly string[];
  allowedParams: readonly string[];
  timeParams?: readonly string[];
  offsetSeconds: number;
}

function buildSeries<TValues>(
  source: object | undefined,
  units: ApiUnits | undefined,
  options: BuildSeriesOptions,
): TimeSeries<TValues> | undefined {
  if (!source || !options.requestedParams?.length) return undefined;

  const record = source as Record<string, unknown>;
  const rawTime = record.time;
  if (!Array.isArray(rawTime)) return undefined;

  const { indices, time } = normalizeSeriesTimes(
    rawTime as ApiTime[],
    options.offsetSeconds,
  );
  const allowed = new Set(options.allowedParams);
  const timeParams = new Set(options.timeParams ?? []);
  const keys = Array.from(new Set(options.requestedParams)).filter((key) =>
    allowed.has(key),
  );

  const values: Record<string, Array<number | null>> = {};
  const seriesUnits: Record<string, string> = {};

  for (const key of keys) {
    const rawValues = Array.isArray(record[key])
      ? (record[key] as unknown[])
      : [];
    values[key] = indices.map((sourceIndex) =>
      normalizeSeriesValue(
        rawValues[sourceIndex],
        timeParams.has(key),
        options.offsetSeconds,
      ),
    );

    const unit = units?.[key];
    if (typeof unit === "string") {
      seriesUnits[key] = unit;
    }
  }

  return {
    resolution: options.resolution,
    ...(options.intervalSeconds !== undefined
      ? { intervalSeconds: options.intervalSeconds }
      : {}),
    time,
    values: values as unknown as TimeSeries<TValues>["values"],
    units: seriesUnits as unknown as TimeSeries<TValues>["units"],
  };
}

interface BuiltCurrent {
  current?: CurrentWeather;
  currentUnits?: CurrentUnits;
}

const CURRENT_UNIT_KEYS = new Set<string>(["time", "interval"]);

function buildCurrent(
  raw: WeatherData,
  offsetSeconds: number,
  requestedParams: readonly CurrentParams[] | undefined,
): BuiltCurrent {
  const source = raw.current;
  if (!source || !requestedParams?.length) return {};

  const epochSeconds = normalizeEpochSeconds(source.time, offsetSeconds);
  if (!Number.isFinite(epochSeconds)) return {};

  const current: CurrentWeather = { time: epochSeconds };
  if (isFiniteNumber(source.interval)) {
    current.intervalSeconds = source.interval;
  }

  const requestedKeys = new Set<string>(requestedParams);
  for (const param of new Set(requestedParams)) {
    const value = source[param];
    current[param] = isFiniteNumber(value) ? value : null;
  }

  const units: CurrentUnits = {};
  if (raw.current_units) {
    for (const [key, unit] of Object.entries(raw.current_units)) {
      if (
        (CURRENT_UNIT_KEYS.has(key) || requestedKeys.has(key)) &&
        typeof unit === "string"
      ) {
        units[key as keyof CurrentUnits] = unit;
      }
    }
  }

  return {
    current,
    ...(Object.keys(units).length > 0 ? { currentUnits: units } : {}),
  };
}

export class OpenMeteoAdapter implements IWeatherAdapter {
  adapt(raw: WeatherData, params: FetchWeatherProps): WeatherResponse {
    const offsetSeconds = resolveUtcOffsetSeconds(raw);
    const { current, currentUnits } = buildCurrent(
      raw,
      offsetSeconds,
      params.current,
    );

    const minutely15 = buildSeries<Minutely15Values>(
      raw.minutely_15,
      raw.minutely_15_units,
      {
        resolution: "minutely_15",
        intervalSeconds: MINUTELY_15_INTERVAL_SECONDS,
        requestedParams: params.minutely_15,
        allowedParams: MINUTELY_15_PARAMS,
        offsetSeconds,
      },
    );

    const hourly = buildSeries<HourlyValues>(raw.hourly, raw.hourly_units, {
      resolution: "hourly",
      intervalSeconds: HOURLY_INTERVAL_SECONDS,
      requestedParams: params.hourly,
      allowedParams: HOURLY_PARAMS,
      offsetSeconds,
    });

    const daily = buildSeries<DailyValues>(raw.daily, raw.daily_units, {
      resolution: "daily",
      requestedParams: params.daily,
      allowedParams: DAILY_PARAMS,
      timeParams: DAILY_TIME_PARAMS,
      offsetSeconds,
    });

    const response: WeatherResponse = {
      latitude: raw.latitude,
      longitude: raw.longitude,
      timezone: raw.timezone,
      utcOffsetSeconds: offsetSeconds,
    };

    if (isFiniteNumber(raw.elevation)) {
      response.elevation = raw.elevation;
    }
    if (current) {
      response.current = current;
    }
    if (currentUnits) {
      response.currentUnits = currentUnits;
    }
    if (minutely15) {
      response.minutely15 = minutely15;
    }
    if (hourly) {
      response.hourly = hourly;
    }
    if (daily) {
      response.daily = daily;
    }

    return response;
  }
}
