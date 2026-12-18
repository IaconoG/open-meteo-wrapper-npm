import { ApiTime, WeatherData } from "../../types/apiTypes";
import {
  FetchWeatherProps,
  ForecastLengthFetchWeatherProps,
  CurrentWeatherData,
  StructureWeatherData,
  DailyWeatherData,
  HourlyWeatherData,
  WeatherQueryMode,
} from "../../types/weatherTypes";
import { UNITS, WMO_WEATHER_CODES } from "../../utils/constants";
import { getUvRiskLevel, getUvDescription } from "../../utils/utils";

export interface IWeatherAdapter {
  adapt(raw: WeatherData, params: FetchWeatherProps): StructureWeatherData;
  adapt(
    raw: WeatherData,
    pastDays: number,
    forecastDays: number,
  ): StructureWeatherData;
}

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 60 * SECONDS_PER_MINUTE;
const SECONDS_PER_DAY = 24 * SECONDS_PER_HOUR;
const MILLISECONDS_PER_SECOND = 1000;

const WALL_CLOCK_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/;

type HourlyBuckets = Map<number, Map<number, number>>;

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
function normalizeEpochSeconds(value: ApiTime, offsetSeconds: number): number {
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

function toDate(value: ApiTime, offsetSeconds: number): Date {
  return new Date(
    normalizeEpochSeconds(value, offsetSeconds) * MILLISECONDS_PER_SECOND,
  );
}

function localDayKey(epochSeconds: number, offsetSeconds: number): number {
  return Math.floor((epochSeconds + offsetSeconds) / SECONDS_PER_DAY);
}

function localHour(epochSeconds: number, offsetSeconds: number): number {
  const hour =
    Math.floor((epochSeconds + offsetSeconds) / SECONDS_PER_HOUR) % 24;
  return hour < 0 ? hour + 24 : hour;
}

function localMidnightEpoch(dayKey: number, offsetSeconds: number): number {
  return dayKey * SECONDS_PER_DAY - offsetSeconds;
}

function toReferenceInstantMs(value: ApiTime): number | null {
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
  const candidates: (ApiTime | undefined)[] = [
    raw.current?.time,
    raw.daily?.time?.[0],
    raw.hourly?.time?.[0],
  ];

  for (const candidate of candidates) {
    if (candidate === undefined) continue;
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

export class OpenMeteoAdapter implements IWeatherAdapter {
  adapt(
    raw: WeatherData,
    paramsOrPastDays: FetchWeatherProps | number,
    forecastDaysArg?: number,
  ): StructureWeatherData {
    const params: FetchWeatherProps =
      typeof paramsOrPastDays === "number"
        ? ({
            mode: WeatherQueryMode.ForecastLength,
            past_days: paramsOrPastDays,
            forecast_days: forecastDaysArg ?? 0,
            latitude: raw.latitude,
            longitude: raw.longitude,
          } as ForecastLengthFetchWeatherProps)
        : paramsOrPastDays;

    const dailyCount = raw.daily?.time?.length ?? 0;
    const offsetSeconds = resolveUtcOffsetSeconds(raw);
    const hourlyBuckets = this.buildHourlyBuckets(raw, offsetSeconds);

    if (params.mode === WeatherQueryMode.TimeInterval) {
      const intervalDays = this.processWeatherData(
        raw,
        0,
        dailyCount,
        offsetSeconds,
        hourlyBuckets,
      );

      return {
        current: this.getCurrentData(raw, offsetSeconds),
        pastDay: [],
        currentDay:
          intervalDays.length > 0 ? intervalDays[0] : ({} as DailyWeatherData),
        forecast: intervalDays.slice(1),
        timezone: raw.timezone,
        utcOffsetSeconds: offsetSeconds,
        latitude: raw.latitude,
        longitude: raw.longitude,
      };
    }

    const pastDays = params.past_days ?? 0;
    const forecastDays = params.forecast_days ?? 0;
    const currentDayIndex = pastDays;
    const forecastDayStartIndex = currentDayIndex + 1;
    const totalDays = pastDays + forecastDays + 1;

    const processedData = this.processWeatherData(
      raw,
      currentDayIndex,
      forecastDayStartIndex,
      offsetSeconds,
      hourlyBuckets,
    );
    const currentDay =
      processedData.length > 0 ? processedData[0] : ({} as DailyWeatherData);

    return {
      current: this.getCurrentData(raw, offsetSeconds),
      pastDay: this.processWeatherData(
        raw,
        0,
        currentDayIndex,
        offsetSeconds,
        hourlyBuckets,
      ),
      currentDay,
      forecast: this.processWeatherData(
        raw,
        forecastDayStartIndex,
        totalDays,
        offsetSeconds,
        hourlyBuckets,
      ),
      timezone: raw.timezone,
      utcOffsetSeconds: offsetSeconds,
      latitude: raw.latitude,
      longitude: raw.longitude,
    };
  }

  private buildHourlyBuckets(
    raw: WeatherData,
    offsetSeconds: number,
  ): HourlyBuckets {
    const buckets: HourlyBuckets = new Map();
    const time = raw.hourly?.time;

    if (!time) return buckets;

    for (let index = 0; index < time.length; index++) {
      const epochSeconds = normalizeEpochSeconds(time[index], offsetSeconds);
      if (!Number.isFinite(epochSeconds)) continue;

      const dayKey = localDayKey(epochSeconds, offsetSeconds);
      const hour = localHour(epochSeconds, offsetSeconds);

      let dayBucket = buckets.get(dayKey);
      if (!dayBucket) {
        dayBucket = new Map();
        buckets.set(dayKey, dayBucket);
      }

      dayBucket.set(hour, index);
    }

    return buckets;
  }

  private processWeatherData(
    raw: WeatherData,
    startIndex: number,
    endIndex: number,
    offsetSeconds: number,
    hourlyBuckets: HourlyBuckets,
  ): DailyWeatherData[] {
    const daily = raw.daily;
    if (!daily?.time) return [];

    const structuredDays: DailyWeatherData[] = [];

    const {
      time,
      temperature_2m_max,
      temperature_2m_min,
      apparent_temperature_max,
      apparent_temperature_min,
      precipitation_sum,
      rain_sum,
      snowfall_sum,
      precipitation_hours,
      weather_code,
      sunrise,
      sunset,
      daylight_duration,
      sunshine_duration,
      wind_speed_10m_max,
      wind_gusts_10m_max,
      wind_direction_10m_dominant,
      shortwave_radiation_sum,
      et0_reference_evapotranspiration,
      uv_index_max,
      uv_index_clear_sky_max,
    } = daily;

    for (let i = startIndex; i < endIndex; i++) {
      const dailyData: DailyWeatherData = {};
      const dayEpochSeconds =
        time[i] !== undefined
          ? normalizeEpochSeconds(time[i], offsetSeconds)
          : NaN;

      if (Number.isFinite(dayEpochSeconds)) {
        dailyData.day = {
          value: new Date(dayEpochSeconds * MILLISECONDS_PER_SECOND),
          unit: UNITS.time,
        };
      }

      if (temperature_2m_max?.[i] !== undefined) {
        dailyData.temperatureMax = {
          value: temperature_2m_max[i],
          unit: UNITS.temperature_2m_max,
        };
      }

      if (temperature_2m_min?.[i] !== undefined) {
        dailyData.temperatureMin = {
          value: temperature_2m_min[i],
          unit: UNITS.temperature_2m_min,
        };
      }

      if (apparent_temperature_max?.[i] !== undefined) {
        dailyData.apparentTemperatureMax = {
          value: apparent_temperature_max[i],
          unit: UNITS.apparent_temperature_max,
        };
      }

      if (apparent_temperature_min?.[i] !== undefined) {
        dailyData.apparentTemperatureMin = {
          value: apparent_temperature_min[i],
          unit: UNITS.apparent_temperature_min,
        };
      }

      if (precipitation_sum?.[i] !== undefined) {
        dailyData.precipitationSum = {
          value: precipitation_sum[i],
          unit: UNITS.precipitation_sum,
        };
      }

      if (rain_sum?.[i] !== undefined) {
        dailyData.rainSum = { value: rain_sum[i], unit: UNITS.rain_sum };
      }

      if (snowfall_sum?.[i] !== undefined) {
        dailyData.snowfallSum = {
          value: snowfall_sum[i],
          unit: UNITS.snowfall_sum,
        };
      }

      if (precipitation_hours?.[i] !== undefined) {
        dailyData.precipitationHours = {
          value: precipitation_hours[i],
          unit: UNITS.precipitation_hours,
        };
      }

      if (weather_code?.[i] !== undefined) {
        dailyData.weatherCode = {
          value: weather_code[i],
          unit: UNITS.weather_code,
        };
        const description = WMO_WEATHER_CODES[weather_code[i]];
        if (description) {
          dailyData.weatherDescription = { value: description, unit: "text" };
        }
      }

      if (sunrise?.[i] !== undefined) {
        dailyData.sunrise = {
          value: toDate(sunrise[i], offsetSeconds),
          unit: UNITS.sunrise,
        };
      }

      if (sunset?.[i] !== undefined) {
        dailyData.sunset = {
          value: toDate(sunset[i], offsetSeconds),
          unit: UNITS.sunset,
        };
      }

      if (daylight_duration?.[i] !== undefined) {
        dailyData.daylightDuration = {
          value: daylight_duration[i] / SECONDS_PER_HOUR,
          unit: UNITS.daylight_duration,
        };
      }

      if (sunshine_duration?.[i] !== undefined) {
        dailyData.sunshineDuration = {
          value: sunshine_duration[i] / SECONDS_PER_HOUR,
          unit: UNITS.sunshine_duration,
        };
      }

      if (wind_speed_10m_max?.[i] !== undefined) {
        dailyData.windSpeed10mMax = {
          value: wind_speed_10m_max[i],
          unit: UNITS.wind_speed_10m_max,
        };
      }

      if (wind_gusts_10m_max?.[i] !== undefined) {
        dailyData.windGusts10mMax = {
          value: wind_gusts_10m_max[i],
          unit: UNITS.wind_gusts_10m_max,
        };
      }

      if (wind_direction_10m_dominant?.[i] !== undefined) {
        dailyData.windDirection10mDominant = {
          value: wind_direction_10m_dominant[i],
          unit: UNITS.wind_direction_10m_dominant,
        };
      }

      if (shortwave_radiation_sum?.[i] !== undefined) {
        dailyData.shortwaveRadiationSum = {
          value: shortwave_radiation_sum[i],
          unit: UNITS.shortwave_radiation_sum,
        };
      }

      if (et0_reference_evapotranspiration?.[i] !== undefined) {
        dailyData.et0ReferenceEvapotranspiration = {
          value: et0_reference_evapotranspiration[i],
          unit: UNITS.et0_reference_evapotranspiration,
        };
      }

      if (uv_index_max?.[i] !== undefined) {
        dailyData.uvIndexMax = {
          value: uv_index_max[i],
          unit: UNITS.uv_index_max,
        };
      }

      if (uv_index_clear_sky_max?.[i] !== undefined) {
        dailyData.uvIndexClearSkyMax = {
          value: uv_index_clear_sky_max[i],
          unit: UNITS.uv_index_clear_sky_max,
        };
      }

      if (Number.isFinite(dayEpochSeconds)) {
        dailyData.hourly = this.getHourlyData(
          raw,
          localDayKey(dayEpochSeconds, offsetSeconds),
          offsetSeconds,
          hourlyBuckets,
        );
      }

      structuredDays.push(dailyData);
    }

    return structuredDays;
  }

  private getHourlyData(
    raw: WeatherData,
    dayKey: number,
    offsetSeconds: number,
    hourlyBuckets: HourlyBuckets,
  ): HourlyWeatherData[] {
    const hourly = raw.hourly ?? { time: [] };
    const {
      time,
      temperature_2m,
      relative_humidity_2m,
      dew_point_2m,
      apparent_temperature,
      precipitation_probability,
      precipitation,
      rain,
      showers,
      snowfall,
      snow_depth,
      weather_code,
      pressure_msl,
      surface_pressure,
      cloud_cover,
      visibility,
      wind_direction_10m,
      wind_speed_10m,
      wind_gusts_10m,
      uv_index,
      is_day,
    } = hourly;

    const dayBucket = hourlyBuckets.get(dayKey);
    const hourlyData: HourlyWeatherData[] = [];

    for (let hour = 0; hour < 24; hour++) {
      const index = dayBucket?.get(hour);

      if (index === undefined) {
        const missingEpoch =
          localMidnightEpoch(dayKey, offsetSeconds) + hour * SECONDS_PER_HOUR;
        hourlyData.push({
          hour: {
            value: new Date(missingEpoch * MILLISECONDS_PER_SECOND),
            unit: UNITS.hour,
          },
        });
        continue;
      }

      const hourEpochSeconds = normalizeEpochSeconds(
        time[index],
        offsetSeconds,
      );
      const hourData: HourlyWeatherData = {
        hour: {
          value: new Date(hourEpochSeconds * MILLISECONDS_PER_SECOND),
          unit: UNITS.hour,
        },
      };

      if (temperature_2m?.[index] !== undefined) {
        hourData.temperature = {
          value: temperature_2m[index],
          unit: UNITS.temperature_2m,
        };
      }
      if (relative_humidity_2m?.[index] !== undefined) {
        hourData.relativeHumidity = {
          value: relative_humidity_2m[index],
          unit: UNITS.relative_humidity_2m,
        };
      }
      if (dew_point_2m?.[index] !== undefined) {
        hourData.dewPoint = {
          value: dew_point_2m[index],
          unit: UNITS.dew_point_2m,
        };
      }
      if (apparent_temperature?.[index] !== undefined) {
        hourData.apparentTemperature = {
          value: apparent_temperature[index],
          unit: UNITS.apparent_temperature,
        };
      }
      if (precipitation_probability?.[index] !== undefined) {
        hourData.precipitationProbability = {
          value: precipitation_probability[index],
          unit: UNITS.precipitation_probability,
        };
      }
      if (precipitation?.[index] !== undefined) {
        hourData.precipitation = {
          value: precipitation[index],
          unit: UNITS.precipitation,
        };
      }
      if (rain?.[index] !== undefined) {
        hourData.rain = { value: rain[index], unit: UNITS.rain };
      }
      if (showers?.[index] !== undefined) {
        hourData.showers = { value: showers[index], unit: UNITS.showers };
      }
      if (snowfall?.[index] !== undefined) {
        hourData.snowfall = { value: snowfall[index], unit: UNITS.snowfall };
      }
      if (snow_depth?.[index] !== undefined) {
        hourData.snowDepth = {
          value: snow_depth[index],
          unit: UNITS.snow_depth,
        };
      }
      if (weather_code?.[index] !== undefined) {
        hourData.weatherCode = {
          value: weather_code[index],
          unit: UNITS.weather_code,
        };
        const description = WMO_WEATHER_CODES[weather_code[index]];
        if (description) {
          hourData.weatherDescription = { value: description, unit: "text" };
        }
      }
      if (pressure_msl?.[index] !== undefined) {
        hourData.pressureMsl = {
          value: pressure_msl[index],
          unit: UNITS.pressure_msl,
        };
      }
      if (surface_pressure?.[index] !== undefined) {
        hourData.surfacePressure = {
          value: surface_pressure[index],
          unit: UNITS.surface_pressure,
        };
      }
      if (cloud_cover?.[index] !== undefined) {
        hourData.cloudCover = {
          value: cloud_cover[index],
          unit: UNITS.cloud_cover,
        };
      }
      if (visibility?.[index] !== undefined) {
        hourData.visibility = {
          value: visibility[index] / 1000,
          unit: UNITS.visibility,
        };
      }
      if (
        wind_speed_10m?.[index] !== undefined ||
        wind_direction_10m?.[index] !== undefined
      ) {
        hourData.wind = {
          speed: {
            value: wind_speed_10m?.[index] || 0,
            unit: UNITS.wind_speed_10m,
          },
        };
        if (wind_direction_10m?.[index] !== undefined) {
          hourData.wind.direction = {
            value: wind_direction_10m[index],
            unit: UNITS.wind_direction_10m,
          };
        }
      }
      if (wind_gusts_10m?.[index] !== undefined) {
        hourData.windGusts = {
          value: wind_gusts_10m[index],
          unit: UNITS.wind_gusts_10m,
        };
      }
      if (uv_index?.[index] !== undefined) {
        const uvValue = uv_index[index];
        hourData.uv = {
          value: uvValue,
          riskLevel: getUvRiskLevel(uvValue),
          description: getUvDescription(uvValue),
          unit: "index",
        };
      }
      if (is_day?.[index] !== undefined) {
        hourData.isDay = { value: is_day[index], unit: UNITS.is_day };
      }

      hourlyData.push(hourData);
    }

    return hourlyData;
  }

  private getCurrentData(
    raw: WeatherData,
    offsetSeconds: number,
  ): CurrentWeatherData | undefined {
    const current = raw.current;
    if (!current) {
      return undefined;
    }

    const currentData: CurrentWeatherData = {};

    if (current.time !== undefined) {
      currentData.time = {
        value: toDate(current.time, offsetSeconds),
        unit: UNITS.time,
      };
    }

    if (current.weather_code !== undefined) {
      currentData.weatherCode = {
        value: current.weather_code,
        unit: UNITS.weather_code,
      };
      const description = WMO_WEATHER_CODES[current.weather_code];
      if (description) {
        currentData.weatherDescription = { value: description, unit: "text" };
      }
    }

    if (current.wind_speed_10m !== undefined) {
      currentData.windSpeed = {
        value: current.wind_speed_10m,
        unit: UNITS.wind_speed_10m,
      };
    }

    if (current.wind_direction_10m !== undefined) {
      currentData.windDirection = {
        value: current.wind_direction_10m,
        unit: UNITS.wind_direction_10m,
      };
    }

    if (current.wind_gusts_10m !== undefined) {
      currentData.windGusts = {
        value: current.wind_gusts_10m,
        unit: UNITS.wind_gusts_10m,
      };
    }

    if (current.cloud_cover !== undefined) {
      currentData.cloudCover = {
        value: current.cloud_cover,
        unit: UNITS.cloud_cover,
      };
    }

    if (current.temperature_2m !== undefined) {
      currentData.temperature = {
        value: current.temperature_2m,
        unit: UNITS.temperature_2m,
      };
    }

    if (current.relative_humidity_2m !== undefined) {
      currentData.relativeHumidity = {
        value: current.relative_humidity_2m,
        unit: UNITS.relative_humidity_2m,
      };
    }

    if (current.apparent_temperature !== undefined) {
      currentData.apparentTemperature = {
        value: current.apparent_temperature,
        unit: UNITS.apparent_temperature,
      };
    }

    if (current.is_day !== undefined) {
      currentData.isDay = { value: current.is_day, unit: UNITS.is_day };
    }

    if (current.precipitation !== undefined) {
      currentData.precipitation = {
        value: current.precipitation,
        unit: UNITS.precipitation,
      };
    }

    if (current.rain !== undefined) {
      currentData.rain = { value: current.rain, unit: UNITS.rain };
    }

    if (current.snowfall !== undefined) {
      currentData.snowfall = { value: current.snowfall, unit: UNITS.snowfall };
    }

    if (current.showers !== undefined) {
      currentData.showers = { value: current.showers, unit: UNITS.showers };
    }

    if (current.surface_pressure !== undefined) {
      currentData.surfacePressure = {
        value: current.surface_pressure,
        unit: UNITS.surface_pressure,
      };
    }

    if (current.pressure_msl !== undefined) {
      currentData.pressureMsl = {
        value: current.pressure_msl,
        unit: UNITS.pressure_msl,
      };
    }

    return currentData;
  }
}
