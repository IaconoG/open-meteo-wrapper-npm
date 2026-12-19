import { WEATHER_CONSTANTS } from "../../utils/constants";
import {
  CellSelection,
  ErrorType,
  FetchError,
  FetchWeatherProps,
  MessageType,
  PrecipitationUnit,
  TemperatureUnit,
  WeatherQueryMode,
  WindSpeedUnit,
} from "../../types/weatherTypes";

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

const CELL_SELECTIONS: readonly CellSelection[] = ["land", "sea", "nearest"];
const TEMPERATURE_UNITS: readonly TemperatureUnit[] = ["celsius", "fahrenheit"];
const WIND_SPEED_UNITS: readonly WindSpeedUnit[] = ["kmh", "ms", "mph", "kn"];
const PRECIPITATION_UNITS: readonly PrecipitationUnit[] = ["mm", "inch"];

const MIN_PAST_DAYS = 0;
const MAX_PAST_DAYS = 92;
const MIN_FORECAST_DAYS = 0;
const MAX_FORECAST_DAYS = 16;

function invalidParameters(info: string): FetchError {
  return {
    error: "Los parámetros de la consulta no son válidos.",
    info,
    status: 400,
    type: MessageType.WARNING,
    errorType: ErrorType.API_ERROR,
  };
}

function isValidCalendarDate(
  year: number,
  month: number,
  day: number,
): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string") return false;

  const match = DATE_PATTERN.exec(value);
  if (!match) return false;

  return isValidCalendarDate(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  );
}

function isValidDateTime(value: unknown): value is string {
  if (typeof value !== "string") return false;

  const match = DATE_TIME_PATTERN.exec(value);
  if (!match) return false;

  const [, year, month, day, hour, minute, second = "0"] = match;
  return (
    isValidCalendarDate(Number(year), Number(month), Number(day)) &&
    Number(hour) <= 23 &&
    Number(minute) <= 59 &&
    Number(second) <= 59
  );
}

function isValidIntegerInRange(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  );
}

function isValidPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === "string" && allowed.includes(value as T);
}

export function validateFetchWeatherProps(
  params: FetchWeatherProps,
): FetchError | null {
  const mode = params.mode ?? WeatherQueryMode.ForecastLength;

  if (
    mode !== WeatherQueryMode.ForecastLength &&
    mode !== WeatherQueryMode.TimeInterval
  ) {
    return invalidParameters(
      `mode debe ser "${WeatherQueryMode.ForecastLength}" o "${WeatherQueryMode.TimeInterval}".`,
    );
  }

  if (
    params.cell_selection !== undefined &&
    !isOneOf(params.cell_selection, CELL_SELECTIONS)
  ) {
    return invalidParameters(
      `cell_selection debe ser uno de: ${CELL_SELECTIONS.join(", ")}.`,
    );
  }

  if (
    params.temperature_unit !== undefined &&
    !isOneOf(params.temperature_unit, TEMPERATURE_UNITS)
  ) {
    return invalidParameters(
      `temperature_unit debe ser uno de: ${TEMPERATURE_UNITS.join(", ")}.`,
    );
  }

  if (
    params.wind_speed_unit !== undefined &&
    !isOneOf(params.wind_speed_unit, WIND_SPEED_UNITS)
  ) {
    return invalidParameters(
      `wind_speed_unit debe ser uno de: ${WIND_SPEED_UNITS.join(", ")}.`,
    );
  }

  if (
    params.precipitation_unit !== undefined &&
    !isOneOf(params.precipitation_unit, PRECIPITATION_UNITS)
  ) {
    return invalidParameters(
      `precipitation_unit debe ser uno de: ${PRECIPITATION_UNITS.join(", ")}.`,
    );
  }

  if (
    params.elevation !== undefined &&
    (typeof params.elevation !== "number" || !Number.isFinite(params.elevation))
  ) {
    return invalidParameters("elevation debe ser un número finito.");
  }

  if (
    params.models !== undefined &&
    (!Array.isArray(params.models) ||
      params.models.length === 0 ||
      params.models.some(
        (model) => typeof model !== "string" || model.trim() === "",
      ))
  ) {
    return invalidParameters(
      "models debe ser un arreglo no vacío de identificadores de modelo.",
    );
  }

  if (mode === WeatherQueryMode.TimeInterval) {
    if (!isValidDate(params.start_date)) {
      return invalidParameters(
        "start_date es obligatorio y debe tener el formato YYYY-MM-DD.",
      );
    }

    if (!isValidDate(params.end_date)) {
      return invalidParameters(
        "end_date es obligatorio y debe tener el formato YYYY-MM-DD.",
      );
    }

    if (params.start_date > params.end_date) {
      return invalidParameters("start_date no puede ser posterior a end_date.");
    }

    if (
      params.start_hour !== undefined &&
      !isValidDateTime(params.start_hour)
    ) {
      return invalidParameters(
        "start_hour debe tener el formato YYYY-MM-DDTHH:mm.",
      );
    }

    if (params.end_hour !== undefined && !isValidDateTime(params.end_hour)) {
      return invalidParameters(
        "end_hour debe tener el formato YYYY-MM-DDTHH:mm.",
      );
    }

    if (
      params.start_minutely_15 !== undefined &&
      !isValidDateTime(params.start_minutely_15)
    ) {
      return invalidParameters(
        "start_minutely_15 debe tener el formato YYYY-MM-DDTHH:mm.",
      );
    }

    if (
      params.end_minutely_15 !== undefined &&
      !isValidDateTime(params.end_minutely_15)
    ) {
      return invalidParameters(
        "end_minutely_15 debe tener el formato YYYY-MM-DDTHH:mm.",
      );
    }

    if (
      params.start_hour !== undefined &&
      params.end_hour !== undefined &&
      params.start_hour > params.end_hour
    ) {
      return invalidParameters("start_hour no puede ser posterior a end_hour.");
    }

    if (
      params.start_minutely_15 !== undefined &&
      params.end_minutely_15 !== undefined &&
      params.start_minutely_15 > params.end_minutely_15
    ) {
      return invalidParameters(
        "start_minutely_15 no puede ser posterior a end_minutely_15.",
      );
    }

    return null;
  }

  const pastDays = params.past_days ?? WEATHER_CONSTANTS.DEFAULT_PAST_DAYS;
  if (!isValidIntegerInRange(pastDays, MIN_PAST_DAYS, MAX_PAST_DAYS)) {
    return invalidParameters(
      `past_days debe ser un entero entre ${MIN_PAST_DAYS} y ${MAX_PAST_DAYS}.`,
    );
  }

  const forecastDays =
    params.forecast_days ?? WEATHER_CONSTANTS.DEFAULT_FORECAST_DAYS;
  if (
    !isValidIntegerInRange(forecastDays, MIN_FORECAST_DAYS, MAX_FORECAST_DAYS)
  ) {
    return invalidParameters(
      `forecast_days debe ser un entero entre ${MIN_FORECAST_DAYS} y ${MAX_FORECAST_DAYS}.`,
    );
  }

  const positiveIntegerParams = [
    ["past_hours", params.past_hours],
    ["forecast_hours", params.forecast_hours],
    ["past_minutely_15", params.past_minutely_15],
    ["forecast_minutely_15", params.forecast_minutely_15],
  ] as const;

  for (const [name, value] of positiveIntegerParams) {
    if (value !== undefined && !isValidPositiveInteger(value)) {
      return invalidParameters(`${name} debe ser un entero mayor que 0.`);
    }
  }

  return null;
}

export function buildQueryParams(
  params: FetchWeatherProps,
): Record<string, string> {
  const {
    latitude,
    longitude,
    hourly = WEATHER_CONSTANTS.DEFAULT_HOURLY_PARAMS,
    daily = WEATHER_CONSTANTS.DEFAULT_DAILY_PARAMS,
    current = WEATHER_CONSTANTS.DEFAULT_CURRENT_PARAMS,
    timezone = WEATHER_CONSTANTS.DEFAULT_TIMEZONE,
    models,
    cell_selection,
    elevation,
    temperature_unit,
    wind_speed_unit,
    precipitation_unit,
  } = params;

  const mode = params.mode ?? WeatherQueryMode.ForecastLength;
  const query: Record<string, string> = {
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    hourly: hourly.join(","),
    daily: daily.join(","),
    timezone,
    timeformat: "unixtime",
  };

  if (current?.length) {
    query.current = current.join(",");
  }

  if (mode === WeatherQueryMode.TimeInterval) {
    if (params.start_date !== undefined) {
      query.start_date = params.start_date;
    }
    if (params.end_date !== undefined) {
      query.end_date = params.end_date;
    }
    if (params.start_hour !== undefined) {
      query.start_hour = params.start_hour;
    }
    if (params.end_hour !== undefined) {
      query.end_hour = params.end_hour;
    }
    if (params.start_minutely_15 !== undefined) {
      query.start_minutely_15 = params.start_minutely_15;
    }
    if (params.end_minutely_15 !== undefined) {
      query.end_minutely_15 = params.end_minutely_15;
    }
  } else {
    query.past_days = String(
      params.past_days ?? WEATHER_CONSTANTS.DEFAULT_PAST_DAYS,
    );
    query.forecast_days = String(
      params.forecast_days ?? WEATHER_CONSTANTS.DEFAULT_FORECAST_DAYS,
    );
    if (params.past_hours !== undefined) {
      query.past_hours = String(params.past_hours);
    }
    if (params.forecast_hours !== undefined) {
      query.forecast_hours = String(params.forecast_hours);
    }
    if (params.past_minutely_15 !== undefined) {
      query.past_minutely_15 = String(params.past_minutely_15);
    }
    if (params.forecast_minutely_15 !== undefined) {
      query.forecast_minutely_15 = String(params.forecast_minutely_15);
    }
  }

  if (models?.length) {
    query.models = models.join(",");
  }
  if (cell_selection !== undefined) {
    query.cell_selection = cell_selection;
  }
  if (elevation !== undefined) {
    query.elevation = String(elevation);
  }
  if (temperature_unit !== undefined) {
    query.temperature_unit = temperature_unit;
  }
  if (wind_speed_unit !== undefined) {
    query.wind_speed_unit = wind_speed_unit;
  }
  if (precipitation_unit !== undefined) {
    query.precipitation_unit = precipitation_unit;
  }

  return query;
}
