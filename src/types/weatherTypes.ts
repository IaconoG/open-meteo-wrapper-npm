// Mantener enums y tipos de dominio
export enum MessageType {
  SUCCESS = "success",
  ERROR = "error",
  WARNING = "warning",
  INFO = "info",
}

// Modos de consulta soportados por la API
export enum WeatherQueryMode {
  ForecastLength = "forecast_length",
  TimeInterval = "time_interval",
}

// Tipos de errores de la API
export enum ErrorType {
  NETWORK_ERROR = "network_error",
  API_ERROR = "api_error",
  DATA_ERROR = "data_error",
  UNKNOWN_ERROR = "unknown_error",
}

// Estructura de un error de la API
export interface FetchError {
  error: string;
  status?: number;
  type: MessageType;
  errorType: ErrorType;
  info?: string;
}

// Parámetros meteorológicos disponibles en datos cada 15 minutos
export enum Minutely15Params {
  Temperature = "temperature_2m",
  RelativeHumidity = "relative_humidity_2m",
  DewPoint = "dew_point_2m",
  ApparentTemperature = "apparent_temperature",
  PrecipitationProbability = "precipitation_probability",
  Precipitation = "precipitation",
  Rain = "rain",
  Showers = "showers",
  Snowfall = "snowfall",
  SnowDepth = "snow_depth",
  WeatherCode = "weather_code",
  PressureMsl = "pressure_msl",
  SurfacePressure = "surface_pressure",
  CloudCover = "cloud_cover",
  Visibility = "visibility",
  WindSpeed = "wind_speed_10m",
  WindDirection = "wind_direction_10m",
  WindGusts = "wind_gusts_10m",
  UvIndex = "uv_index",
  IsDay = "is_day",
}

// Parámetros meteorológicos disponibles en datos por hora
export enum HourlyParams {
  Temperature = "temperature_2m", // En grados Celsius ºC
  RelativeHumidity = "relative_humidity_2m", // En porcentaje %
  DewPoint = "dew_point_2m", // En grados Celsius ºC (Punto rocio)
  ApparentTemperature = "apparent_temperature", // En grados Celsius ºC (Sensación térmica)
  PrecipitationProbability = "precipitation_probability", // En porcentaje %
  Precipitation = "precipitation", // En milímetros mm
  Rain = "rain", // En milímetros mm
  Showers = "showers", // En milímetros mm
  Snowfall = "snowfall", // En milímetros cm
  SnowDepth = "snow_depth", // En metros m
  WeatherCode = "weather_code", // En código WMO
  PressureMsl = "pressure_msl", // En hectopascales hPa
  SurfacePressure = "surface_pressure", // En hectopascales hPa
  CloudCover = "cloud_cover", // En porcentaje %
  Visibility = "visibility", // En metros m
  WindSpeed = "wind_speed_10m", // En kilometros por hora km/h
  WindDirection = "wind_direction_10m", // En grados
  WindGusts = "wind_gusts_10m", // En kilometros por hora km/h
  UvIndex = "uv_index", // Índice UV
  IsDay = "is_day", // Indica si es de día o de noche (1: día, 0: noche)
}

// Parámetros meteorológicos disponibles en datos diarios
export enum DailyParams {
  TemperatureMax = "temperature_2m_max",
  TemperatureMin = "temperature_2m_min",
  ApparentTemperatureMax = "apparent_temperature_max",
  ApparentTemperatureMin = "apparent_temperature_min",
  PrecipitationSum = "precipitation_sum",
  RainSum = "rain_sum",
  SnowfallSum = "snowfall_sum",
  PrecipitationHours = "precipitation_hours",
  WeatherCode = "weather_code",
  Sunrise = "sunrise",
  Sunset = "sunset",
  DaylightDuration = "daylight_duration",
  SunshineDuration = "sunshine_duration",
  WindSpeed10mMax = "wind_speed_10m_max",
  WindGusts10mMax = "wind_gusts_10m_max",
  WindDirection10mDominant = "wind_direction_10m_dominant",
  ShortwaveRadiationSum = "shortwave_radiation_sum",
  Et0ReferenceEvapotranspiration = "et0_fao_evapotranspiration",
  UvIndexMax = "uv_index_max",
  UvIndexClearSkyMax = "uv_index_clear_sky_max",
}

// Parámetros meteorológicos disponibles para current
export enum CurrentParams {
  WeatherCode = "weather_code",
  WindSpeed = "wind_speed_10m",
  WindDirection = "wind_direction_10m",
  WindGusts = "wind_gusts_10m",
  CloudCover = "cloud_cover",
  Temperature = "temperature_2m",
  RelativeHumidity = "relative_humidity_2m",
  ApparentTemperature = "apparent_temperature",
  IsDay = "is_day",
  Precipitation = "precipitation",
  Rain = "rain",
  Snowfall = "snowfall",
  Showers = "showers",
  SurfacePressure = "surface_pressure",
  PressureMsl = "pressure_msl",
}

export type CellSelection = "land" | "sea" | "nearest";
export type TemperatureUnit = "celsius" | "fahrenheit";
export type WindSpeedUnit = "kmh" | "ms" | "mph" | "kn";
export type PrecipitationUnit = "mm" | "inch";

// Propiedades necesarias para realizar una solicitud de datos meteorológicos
export interface BaseFetchWeatherProps {
  latitude: number;
  longitude: number;
  minutely_15?: Minutely15Params[];
  hourly?: HourlyParams[];
  daily?: DailyParams[];
  current?: CurrentParams[];
  timezone?: string;
  models?: string[];
  cell_selection?: CellSelection;
  elevation?: number;
  temperature_unit?: TemperatureUnit;
  wind_speed_unit?: WindSpeedUnit;
  precipitation_unit?: PrecipitationUnit;
}

export interface ForecastLengthFetchWeatherProps extends BaseFetchWeatherProps {
  mode?: WeatherQueryMode.ForecastLength;
  past_days?: number;
  forecast_days?: number;
  past_hours?: number;
  forecast_hours?: number;
  past_minutely_15?: number;
  forecast_minutely_15?: number;
  start_date?: never;
  end_date?: never;
  start_hour?: never;
  end_hour?: never;
  start_minutely_15?: never;
  end_minutely_15?: never;
}

export interface TimeIntervalFetchWeatherProps extends BaseFetchWeatherProps {
  mode: WeatherQueryMode.TimeInterval;
  start_date: string;
  end_date: string;
  start_hour?: string;
  end_hour?: string;
  start_minutely_15?: string;
  end_minutely_15?: string;
  past_days?: never;
  forecast_days?: never;
  past_hours?: never;
  forecast_hours?: never;
  past_minutely_15?: never;
  forecast_minutely_15?: never;
}

export type FetchWeatherProps =
  ForecastLengthFetchWeatherProps | TimeIntervalFetchWeatherProps;

export type SeriesResolution = "minutely_15" | "hourly" | "daily";

// Cada variable solicitada se expone como un arreglo alineado 1:1 con `time`.
// Un hueco real de la API se conserva como `null`; nunca se rellena.
export type SeriesValues<TValues> = Partial<{
  [K in keyof TValues]: Array<number | null>;
}>;

export type SeriesUnits<TValues> = Partial<
  Record<keyof TValues & string, string>
>;

export interface TimeSeries<TValues> {
  resolution: SeriesResolution;
  intervalSeconds?: number;
  time: number[];
  values: SeriesValues<TValues>;
  units: SeriesUnits<TValues>;
}

export interface Minutely15Values {
  temperature_2m: number;
  relative_humidity_2m: number;
  dew_point_2m: number;
  apparent_temperature: number;
  precipitation_probability: number;
  precipitation: number;
  rain: number;
  showers: number;
  snowfall: number;
  snow_depth: number;
  weather_code: number;
  pressure_msl: number;
  surface_pressure: number;
  cloud_cover: number;
  visibility: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
  wind_gusts_10m: number;
  uv_index: number;
  is_day: number;
}

export interface HourlyValues {
  temperature_2m: number;
  relative_humidity_2m: number;
  dew_point_2m: number;
  apparent_temperature: number;
  precipitation_probability: number;
  precipitation: number;
  rain: number;
  showers: number;
  snowfall: number;
  snow_depth: number;
  weather_code: number;
  pressure_msl: number;
  surface_pressure: number;
  cloud_cover: number;
  visibility: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
  wind_gusts_10m: number;
  uv_index: number;
  is_day: number;
}

export interface DailyValues {
  temperature_2m_max: number;
  temperature_2m_min: number;
  apparent_temperature_max: number;
  apparent_temperature_min: number;
  precipitation_sum: number;
  rain_sum: number;
  snowfall_sum: number;
  precipitation_hours: number;
  weather_code: number;
  sunrise: number;
  sunset: number;
  daylight_duration: number;
  sunshine_duration: number;
  wind_speed_10m_max: number;
  wind_gusts_10m_max: number;
  wind_direction_10m_dominant: number;
  shortwave_radiation_sum: number;
  et0_fao_evapotranspiration: number;
  uv_index_max: number;
  uv_index_clear_sky_max: number;
}

// Bloque current plano: `time` es epoch en segundos y los valores no se fabrican.
export interface CurrentWeather {
  time: number;
  intervalSeconds?: number;
  weather_code?: number | null;
  wind_speed_10m?: number | null;
  wind_direction_10m?: number | null;
  wind_gusts_10m?: number | null;
  cloud_cover?: number | null;
  temperature_2m?: number | null;
  relative_humidity_2m?: number | null;
  apparent_temperature?: number | null;
  is_day?: number | null;
  precipitation?: number | null;
  rain?: number | null;
  snowfall?: number | null;
  showers?: number | null;
  surface_pressure?: number | null;
  pressure_msl?: number | null;
}

export type CurrentUnits = Partial<
  Record<CurrentParams | "time" | "interval", string>
>;

export interface WeatherResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  utcOffsetSeconds: number;
  elevation?: number;
  current?: CurrentWeather;
  currentUnits?: CurrentUnits;
  minutely15?: TimeSeries<Minutely15Values>;
  hourly?: TimeSeries<HourlyValues>;
  daily?: TimeSeries<DailyValues>;
}

// Punto de una serie en un índice: conserva la alineación temporal.
export type WeatherPointValues<TValues> = Partial<{
  [K in keyof TValues]: TValues[K] | null;
}>;

export interface WeatherPoint<TValues> {
  time: number;
  values: WeatherPointValues<TValues>;
}

// Datos de viento opcionales: nunca se emite `speed` si la API no lo aporta.
export interface WindData {
  speed?: number;
  direction?: number;
  gusts?: number;
}

// Niveles de riesgo del índice UV
export enum UvRiskLevels {
  UNKNOWN = "Desconocido",
  LOW = "Bajo",
  MODERATE = "Moderado",
  HIGH = "Alto",
}

/** Relación entre códigos WMO y su descripción meteorológica correspondiente.
 * WMO Weather interpretation codes (WW)
 * 0	Clear sky
 * 1, 2, 3	Mainly clear, partly cloudy, and overcast
 * 45, 48	Fog and depositing rime fog
 * 51, 53, 55	Drizzle: Light, moderate, and dense intensity
 * 56, 57	Freezing Drizzle: Light and dense intensity
 * 61, 63, 65	Rain: Slight, moderate and heavy intensity
 * 66, 67	Freezing Rain: Light and heavy intensity
 * 71, 73, 75	Snow fall: Slight, moderate, and heavy intensity
 * 77	Snow grains
 * 80, 81, 82	Rain showers: Slight, moderate, and violent
 * 85, 86	Snow showers slight and heavy
 * 95	Thunderstorm: Slight or moderate
 * 96	Thunderstorm with slight or moderate hail
 * 97	Thunderstorm, heavy
 * 99	Thunderstorm, heavy with hail
 */
export enum WeatherDescriptions {
  clear_sky = "Cielo despejado",
  mainly_clear = "Mayormente despejado",
  partly_cloudy = "Parcialmente nublado",
  overcast = "Mayormente nublado",
  fog = "Niebla",
  depositing_rime_fog = "Niebla con escarcha",
  drizzle_light = "Llovizna ligera",
  drizzle_moderate = "Llovizna moderada",
  drizzle_dense = "Llovizna densa",
  freezing_drizzle_light = "Llovizna helada ligera",
  freezing_drizzle_dense = "Llovizna helada densa",
  rain_slight = "Lluvia ligera",
  rain_moderate = "Lluvia moderada",
  rain_heavy = "Lluvia intensa",
  freezing_rain_light = "Lluvia helada ligera",
  freezing_rain_heavy = "Lluvia helada intensa",
  snowfall_slight = "Nevada ligera",
  snowfall_moderate = "Nevada moderada",
  snowfall_heavy = "Nevada intensa",
  snow_grains = "Precipitación de granos de nieve",
  rain_showers_slight = "Chubascos ligeros",
  rain_showers_moderate = "Chubascos moderados",
  rain_showers_violent = "Chubascos violentos",
  snow_showers_slight = "Chubascos de nieve ligeros",
  snow_showers_heavy = "Chubascos de nieve intensos",
  thunderstorm = "Tormenta",
  thunderstorm_hail = "Tormenta con granizo",
  thunderstorm_heavy = "Tormenta fuerte",
  thunderstorm_heavy_hail = "Tormenta fuerte con granizo",
}
