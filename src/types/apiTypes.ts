// Tipos que representan la respuesta cruda de la API Open-Meteo
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
  Minutely15Params,
} from "./weatherTypes";

export type ApiTime = string | number | Date;

export type ApiValue = number | null;

export type ApiUnits = Record<string, string>;

export type CurrentWeatherApiData = {
  time: ApiTime;
  interval?: number;
} & Partial<Record<CurrentParams, ApiValue>>;

export type Minutely15WeatherApiData = {
  time: ApiTime[];
} & Partial<Record<Minutely15Params, ApiValue[]>>;

export type HourlyWeatherApiData = {
  time: ApiTime[];
} & Partial<Record<HourlyParams, ApiValue[]>>;

type DailyNumericParam = Exclude<
  DailyParams,
  DailyParams.Sunrise | DailyParams.Sunset
>;

export type DailyWeatherApiData = {
  time: ApiTime[];
} & Partial<Record<DailyNumericParam, ApiValue[]>> & {
    sunrise?: Array<ApiTime | null>;
    sunset?: Array<ApiTime | null>;
  };

export interface WeatherData {
  latitude: number;
  longitude: number;
  timezone: string;
  utc_offset_seconds?: number;
  timezone_abbreviation?: string;
  elevation?: number;
  generationtime_ms?: number;
  current?: CurrentWeatherApiData;
  current_units?: ApiUnits;
  minutely_15?: Minutely15WeatherApiData;
  minutely_15_units?: ApiUnits;
  hourly?: HourlyWeatherApiData;
  hourly_units?: ApiUnits;
  daily?: DailyWeatherApiData;
  daily_units?: ApiUnits;
}
