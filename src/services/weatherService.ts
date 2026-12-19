/**
 * Servicio principal para obtener y estructurar datos meteorológicos desde la API de Open-Meteo.
 * Incluye manejo de errores y transformación de datos crudos mediante OpenMeteoAdapter.
 */

import { WEATHER_CONSTANTS } from "../utils/constants";
import { isFetchError } from "../utils/guards";
import {
  ErrorType,
  FetchWeatherProps,
  StructureWeatherData,
  FetchError,
  MessageType,
  WeatherQueryMode,
} from "../types/weatherTypes";
import { WeatherData } from "../types/apiTypes";
import { OpenMeteoClient, IWeatherApiClient } from "./api/OpenMeteoClient";
import { OpenMeteoAdapter, IWeatherAdapter } from "./adapters/OpenMeteoAdapter";

/**
 * Realiza una solicitud a la API de Open-Meteo para obtener datos meteorológicos.
 * Devuelve los datos organizados mediante OpenMeteoAdapter o un error estructurado.
 *
 * Flujo principal:
 * 1. Construye la URL y realiza la solicitud a la API.
 * 2. Si la respuesta es exitosa, transforma los datos crudos con OpenMeteoAdapter.
 * 3. Si hay error, retorna un objeto FetchError estandarizado.
 * 4. Maneja timeout y errores inesperados.
 *
 * @param {FetchWeatherProps} params Parámetros de la consulta meteorológica
 * @returns {Promise<StructureWeatherData | FetchError>} Datos meteorológicos organizados o error
 */
export const fetchWeather = async (
  params: FetchWeatherProps,
  options?: { client?: IWeatherApiClient; adapter?: IWeatherAdapter },
): Promise<StructureWeatherData | FetchError> => {
  const {
    latitude,
    longitude,
    hourly = WEATHER_CONSTANTS.DEFAULT_HOURLY_PARAMS,
    daily = WEATHER_CONSTANTS.DEFAULT_DAILY_PARAMS,
    current = WEATHER_CONSTANTS.DEFAULT_CURRENT_PARAMS,
    timezone = WEATHER_CONSTANTS.DEFAULT_TIMEZONE,
    mode = WeatherQueryMode.ForecastLength,
    past_days = WEATHER_CONSTANTS.DEFAULT_PAST_DAYS,
    forecast_days = WEATHER_CONSTANTS.DEFAULT_FORECAST_DAYS,
    past_hours,
    forecast_hours,
    past_minutely_15,
    forecast_minutely_15,
    start_date,
    end_date,
    start_hour,
    end_hour,
    start_minutely_15,
    end_minutely_15,
    models,
    cell_selection,
    elevation,
    temperature_unit,
    wind_speed_unit,
    precipitation_unit,
  } = params;

  const clientToUse = options?.client || new OpenMeteoClient();
  const adapterToUse = options?.adapter || new OpenMeteoAdapter();

  const commonParams = {
    latitude,
    longitude,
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

  let raw: WeatherData | FetchError;

  if (mode === WeatherQueryMode.TimeInterval) {
    if (typeof start_date !== "string" || typeof end_date !== "string") {
      return {
        error: "Los parámetros de la consulta no son válidos.",
        info: "Proporciona start_date y end_date en formato YYYY-MM-DD.",
        status: 400,
        type: MessageType.WARNING,
        errorType: ErrorType.API_ERROR,
      };
    }

    raw = await clientToUse.fetchRaw({
      ...commonParams,
      mode: WeatherQueryMode.TimeInterval,
      start_date,
      end_date,
      start_hour,
      end_hour,
      start_minutely_15,
      end_minutely_15,
    });
  } else {
    raw = await clientToUse.fetchRaw({
      ...commonParams,
      mode: WeatherQueryMode.ForecastLength,
      past_days,
      forecast_days,
      past_hours,
      forecast_hours,
      past_minutely_15,
      forecast_minutely_15,
    });
  }

  if (isFetchError(raw)) {
    return raw;
  }

  try {
    return adapterToUse.adapt(raw, params);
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
