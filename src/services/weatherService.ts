/**
 * Servicio principal para obtener y estructurar datos meteorológicos desde la API de Open-Meteo.
 * Incluye manejo de errores y transformación de datos crudos mediante OpenMeteoAdapter.
 */

import { WEATHER_CONSTANTS } from "../utils/constants";
import { isFetchError } from "../utils/guards";
import {
  ErrorType,
  FetchWeatherProps,
  FetchError,
  MessageType,
  WeatherQueryMode,
  WeatherResponse,
} from "../types/weatherTypes";
import { WeatherData } from "../types/apiTypes";
import { OpenMeteoClient, IWeatherApiClient } from "./api/OpenMeteoClient";
import { validateFetchWeatherProps } from "./api/queryParams";
import { OpenMeteoAdapter, IWeatherAdapter } from "./adapters/OpenMeteoAdapter";

/**
 * Realiza una solicitud a la API de Open-Meteo para obtener datos meteorológicos.
 * Devuelve los datos organizados mediante OpenMeteoAdapter o un error estructurado.
 *
 * @param {FetchWeatherProps} params Parámetros de la consulta meteorológica
 * @returns {Promise<WeatherResponse | FetchError>} Datos meteorológicos organizados o error
 */
export const fetchWeather = async (
  params: FetchWeatherProps,
  options?: { client?: IWeatherApiClient; adapter?: IWeatherAdapter },
): Promise<WeatherResponse | FetchError> => {
  const validationError = validateFetchWeatherProps(params);
  if (validationError) {
    return validationError;
  }

  const {
    latitude,
    longitude,
    hourly = WEATHER_CONSTANTS.DEFAULT_HOURLY_PARAMS,
    daily = WEATHER_CONSTANTS.DEFAULT_DAILY_PARAMS,
    minutely_15,
    current,
    timezone = WEATHER_CONSTANTS.DEFAULT_TIMEZONE,
    past_days = WEATHER_CONSTANTS.DEFAULT_PAST_DAYS,
    forecast_days = WEATHER_CONSTANTS.DEFAULT_FORECAST_DAYS,
    past_hours,
    forecast_hours,
    past_minutely_15,
    forecast_minutely_15,
    models,
    cell_selection,
    elevation,
    temperature_unit,
    wind_speed_unit,
    precipitation_unit,
  } = params;

  const clientToUse = options?.client || new OpenMeteoClient();
  const adapterToUse = options?.adapter || new OpenMeteoAdapter();

  const commonRequest = {
    latitude,
    longitude,
    minutely_15,
    hourly,
    daily,
    current,
    timezone,
    models,
    cell_selection,
    elevation,
    temperature_unit,
    wind_speed_unit,
    precipitation_unit,
  };

  const request: FetchWeatherProps =
    params.mode === WeatherQueryMode.TimeInterval
      ? {
          ...commonRequest,
          mode: WeatherQueryMode.TimeInterval,
          start_date: params.start_date,
          end_date: params.end_date,
          start_hour: params.start_hour,
          end_hour: params.end_hour,
          start_minutely_15: params.start_minutely_15,
          end_minutely_15: params.end_minutely_15,
        }
      : {
          ...commonRequest,
          mode: WeatherQueryMode.ForecastLength,
          past_days,
          forecast_days,
          past_hours,
          forecast_hours,
          past_minutely_15,
          forecast_minutely_15,
        };

  const raw: WeatherData | FetchError = await clientToUse.fetchRaw(request);

  if (isFetchError(raw)) {
    return raw;
  }

  try {
    return adapterToUse.adapt(raw, request);
  } catch (error) {
    return {
      error: "No pudimos procesar los datos meteorológicos recibidos.",
      info: error instanceof Error ? error.message : undefined,
      status: 0,
      type: MessageType.ERROR,
      errorType: ErrorType.DATA_ERROR,
    };
  }
};
