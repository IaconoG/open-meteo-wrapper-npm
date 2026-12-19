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
 * @module types/weatherTypes
 * Este módulo contiene las propiedades necesarias para realizar una solicitud de datos
 * meteorológicos.
 */
// Export enums as runtime values
export {
  DailyParams,
  HourlyParams,
  CurrentParams,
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
  FetchWeatherProps,
  CurrentWeatherData,
  TimeIntervalFetchWeatherProps,
  StructureWeatherData,
  FetchError,
  CellSelection,
  TemperatureUnit,
  WindSpeedUnit,
  PrecipitationUnit,
  DailyWeatherData,
  HourlyWeatherData,
  WeatherValue,
  DateValue,
  TextValue,
  WindData,
  UVData,
} from "./types/weatherTypes";
