import { WEATHER_CONSTANTS } from "../../utils/constants";
import {
  CellSelection,
  CurrentParams,
  DailyParams,
  ErrorType,
  FetchError,
  FetchWeatherProps,
  HourlyParams,
  MessageType,
  Minutely15Params,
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

const MINUTELY_15_PARAMS = Object.values(Minutely15Params);
const HOURLY_PARAMS = Object.values(HourlyParams);
const DAILY_PARAMS = Object.values(DailyParams);
const CURRENT_PARAMS = Object.values(CurrentParams);

const MIN_LATITUDE = -90;
const MAX_LATITUDE = 90;
const MIN_LONGITUDE = -180;
const MAX_LONGITUDE = 180;

const MIN_PAST_DAYS = 0;
const MAX_PAST_DAYS = 92;
const MIN_FORECAST_DAYS = 0;
const MAX_FORECAST_DAYS = 16;

const MAX_PAST_HOURS = MAX_PAST_DAYS * 24;
const MAX_FORECAST_HOURS = MAX_FORECAST_DAYS * 24;
const MAX_PAST_MINUTELY_15 = MAX_PAST_DAYS * 96;
const MAX_FORECAST_MINUTELY_15 = MAX_FORECAST_DAYS * 96;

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

function isValidFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === "string" && allowed.includes(value as T);
}

function isValidEnumArray(
  value: unknown,
  allowed: readonly string[],
): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string" && allowed.includes(item))
  );
}

function isDateWithinRange(
  dateTime: string,
  startDate: string,
  endDate: string,
): boolean {
  const date = dateTime.slice(0, 10);
  return date >= startDate && date <= endDate;
}

function hasMinutely15Range(params: FetchWeatherProps): boolean {
  if (params.mode === WeatherQueryMode.TimeInterval) {
    return (
      params.start_minutely_15 !== undefined ||
      params.end_minutely_15 !== undefined
    );
  }

  return (
    params.past_minutely_15 !== undefined ||
    params.forecast_minutely_15 !== undefined
  );
}

export function validateFetchWeatherProps(
  params: FetchWeatherProps,
): FetchError | null {
  if (typeof params !== "object" || params === null) {
    return invalidParameters(
      "Los parámetros de la consulta deben ser un objeto.",
    );
  }

  if (
    !isValidFiniteNumber(params.latitude) ||
    params.latitude < MIN_LATITUDE ||
    params.latitude > MAX_LATITUDE
  ) {
    return invalidParameters(
      `latitude debe ser un número finito entre ${MIN_LATITUDE} y ${MAX_LATITUDE}.`,
    );
  }

  if (
    !isValidFiniteNumber(params.longitude) ||
    params.longitude < MIN_LONGITUDE ||
    params.longitude > MAX_LONGITUDE
  ) {
    return invalidParameters(
      `longitude debe ser un número finito entre ${MIN_LONGITUDE} y ${MAX_LONGITUDE}.`,
    );
  }

  if (
    params.timezone !== undefined &&
    (typeof params.timezone !== "string" || params.timezone.trim() === "")
  ) {
    return invalidParameters("timezone debe ser una cadena no vacía.");
  }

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
    !isValidFiniteNumber(params.elevation)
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

  if (
    params.minutely_15 !== undefined &&
    !isValidEnumArray(params.minutely_15, MINUTELY_15_PARAMS)
  ) {
    return invalidParameters(
      `minutely_15 debe ser un arreglo de variables válidas: ${MINUTELY_15_PARAMS.join(", ")}.`,
    );
  }

  if (
    params.hourly !== undefined &&
    !isValidEnumArray(params.hourly, HOURLY_PARAMS)
  ) {
    return invalidParameters(
      `hourly debe ser un arreglo de variables válidas: ${HOURLY_PARAMS.join(", ")}.`,
    );
  }

  if (
    params.daily !== undefined &&
    !isValidEnumArray(params.daily, DAILY_PARAMS)
  ) {
    return invalidParameters(
      `daily debe ser un arreglo de variables válidas: ${DAILY_PARAMS.join(", ")}.`,
    );
  }

  if (
    params.current !== undefined &&
    !isValidEnumArray(params.current, CURRENT_PARAMS)
  ) {
    return invalidParameters(
      `current debe ser un arreglo de variables válidas: ${CURRENT_PARAMS.join(", ")}.`,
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
      !isDateWithinRange(params.start_hour, params.start_date, params.end_date)
    ) {
      return invalidParameters(
        "start_hour debe estar dentro del rango start_date/end_date.",
      );
    }

    if (
      params.end_hour !== undefined &&
      !isDateWithinRange(params.end_hour, params.start_date, params.end_date)
    ) {
      return invalidParameters(
        "end_hour debe estar dentro del rango start_date/end_date.",
      );
    }

    if (
      params.start_minutely_15 !== undefined &&
      !isDateWithinRange(
        params.start_minutely_15,
        params.start_date,
        params.end_date,
      )
    ) {
      return invalidParameters(
        "start_minutely_15 debe estar dentro del rango start_date/end_date.",
      );
    }

    if (
      params.end_minutely_15 !== undefined &&
      !isDateWithinRange(
        params.end_minutely_15,
        params.start_date,
        params.end_date,
      )
    ) {
      return invalidParameters(
        "end_minutely_15 debe estar dentro del rango start_date/end_date.",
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

    if (hasMinutely15Range(params) && !params.minutely_15?.length) {
      return invalidParameters(
        "minutely_15 es obligatorio cuando se especifican rangos minutely_15.",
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
    ["past_hours", params.past_hours, MAX_PAST_HOURS],
    ["forecast_hours", params.forecast_hours, MAX_FORECAST_HOURS],
  ] as const;

  for (const [name, value, max] of positiveIntegerParams) {
    if (value !== undefined && !isValidIntegerInRange(value, 1, max)) {
      return invalidParameters(`${name} debe ser un entero entre 1 y ${max}.`);
    }
  }

  const nonNegativeIntegerParams = [
    ["past_minutely_15", params.past_minutely_15, MAX_PAST_MINUTELY_15],
    [
      "forecast_minutely_15",
      params.forecast_minutely_15,
      MAX_FORECAST_MINUTELY_15,
    ],
  ] as const;

  for (const [name, value, max] of nonNegativeIntegerParams) {
    if (value !== undefined && !isValidIntegerInRange(value, 0, max)) {
      return invalidParameters(`${name} debe ser un entero entre 0 y ${max}.`);
    }
  }

  if (hasMinutely15Range(params) && !params.minutely_15?.length) {
    return invalidParameters(
      "minutely_15 es obligatorio cuando se especifican rangos minutely_15.",
    );
  }

  return null;
}

export function buildQueryParams(
  params: FetchWeatherProps,
): Record<string, string> {
  const {
    latitude,
    longitude,
    minutely_15,
    hourly = WEATHER_CONSTANTS.DEFAULT_HOURLY_PARAMS,
    daily = WEATHER_CONSTANTS.DEFAULT_DAILY_PARAMS,
    current,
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
    timezone,
    timeformat: "unixtime",
  };

  if (hourly.length) {
    query.hourly = hourly.join(",");
  }
  if (daily.length) {
    query.daily = daily.join(",");
  }
  if (current?.length) {
    query.current = current.join(",");
  }
  if (minutely_15?.length) {
    query.minutely_15 = minutely_15.join(",");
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
