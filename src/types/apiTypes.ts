// Tipos que representan la respuesta de la API Open-Meteo
import { CurrentParams, DailyParams, HourlyParams } from "./weatherTypes";

export type ApiTime = string | number | Date;

export type ApiUnits = Record<string, string>;

export type CurrentWeatherApiData = {
  time: ApiTime;
  interval?: number;
} & Partial<Record<CurrentParams, number>>;

export type HourlyWeatherApiData = {
  time: ApiTime[];
} & Partial<Record<HourlyParams, number[]>>;

type DailyNumericParam = Exclude<
  DailyParams,
  DailyParams.Sunrise | DailyParams.Sunset
>;

export type DailyWeatherApiData = {
  time: ApiTime[];
} & Partial<Record<DailyNumericParam, number[]>> & {
    sunrise?: ApiTime[];
    sunset?: ApiTime[];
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
  hourly?: HourlyWeatherApiData;
  hourly_units?: ApiUnits;
  daily?: DailyWeatherApiData;
  daily_units?: ApiUnits;
}
