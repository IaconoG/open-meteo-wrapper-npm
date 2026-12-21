/**
 * @module hooks/useWeather
 * Este módulo contiene el hook personalizado `useWeather` que permite obtener datos meteorológicos.
 */
export { useWeather } from "./hooks/useWeather";

/**
 * @module store/useWeatherStore
 * Este módulo contiene el store de Zustand para gestionar el estado meteorológico.
 */
export { useWeatherStore } from "./store/useWeatherStore";

/**
 * @module services/weatherService
 * Este módulo contiene la función `fetchWeather` que permite obtener datos meteorológicos.
 */
export { fetchWeather } from "./services/weatherService";

/**
 * @module utils/guards
 * Guard runtime para discriminar `FetchError` de `WeatherResponse`.
 */
export { isFetchError } from "./utils/guards";

/**
 * @module utils/selectors
 * Selectores puros para vistas derivadas de las series temporales.
 */
export {
  findSeriesIndexForNow,
  getCurrentSeriesPoint,
  getLocalDayKey,
  getResolutionIntervalSeconds,
  getSeriesDayIndices,
  getSeriesLocalDays,
  getSeriesPoint,
  getWindAt,
  selectCurrent,
  selectDayView,
  selectFuture,
  selectPast,
} from "./utils/selectors";

export type {
  LocalDayInput,
  LocalDaySeries,
  LocalDaySlice,
  SelectedCurrent,
} from "./utils/selectors";

/**
 * @module types/weatherTypes
 * Este módulo contiene las propiedades necesarias para realizar una solicitud de datos
 * meteorológicos y el contrato de respuesta normalizada.
 */
// Export enums as runtime values
export {
  DailyParams,
  HourlyParams,
  CurrentParams,
  Minutely15Params,
  WeatherQueryMode,
  MessageType,
  ErrorType,
  UvRiskLevels,
  WeatherDescriptions,
} from "./types/weatherTypes";

// Export types as type-only
export type {
  BaseFetchWeatherProps,
  ForecastLengthFetchWeatherProps,
  TimeIntervalFetchWeatherProps,
  FetchWeatherProps,
  FetchError,
  CellSelection,
  TemperatureUnit,
  WindSpeedUnit,
  PrecipitationUnit,
  SeriesResolution,
  SeriesValues,
  SeriesUnits,
  TimeSeries,
  Minutely15Values,
  HourlyValues,
  DailyValues,
  CurrentWeather,
  CurrentUnits,
  WeatherResponse,
  WeatherPointValues,
  WeatherPoint,
  WindData,
} from "./types/weatherTypes";
