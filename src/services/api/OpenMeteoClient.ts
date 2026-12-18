import { BASE_URL, WEATHER_CONSTANTS } from "../../utils/constants";
import {
  FetchWeatherProps,
  FetchError,
  ErrorType,
  MessageType,
  WeatherQueryMode,
} from "../../types/weatherTypes";
import { WeatherData } from "../../types/apiTypes";

export interface IWeatherApiClient {
  fetchRaw(params: FetchWeatherProps): Promise<WeatherData | FetchError>;
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: string }).name === "AbortError"
  );
}

export class OpenMeteoClient implements IWeatherApiClient {
  async fetchRaw({
    latitude,
    longitude,
    hourly = WEATHER_CONSTANTS.DEFAULT_HOURLY_PARAMS,
    daily = WEATHER_CONSTANTS.DEFAULT_DAILY_PARAMS,
    current = WEATHER_CONSTANTS.DEFAULT_CURRENT_PARAMS,
    timezone = WEATHER_CONSTANTS.DEFAULT_TIMEZONE,
    mode = WeatherQueryMode.ForecastLength,
    past_days = WEATHER_CONSTANTS.DEFAULT_PAST_DAYS,
    forecast_days = WEATHER_CONSTANTS.DEFAULT_FORECAST_DAYS,
    start_date,
    end_date,
  }: FetchWeatherProps): Promise<WeatherData | FetchError> {
    try {
      const url = new URL(BASE_URL);
      const params: Record<string, string> = {
        latitude: latitude.toString(),
        longitude: longitude.toString(),
        hourly: hourly.join(","),
        daily: daily.join(","),
        timezone,
        timeformat: "unixtime",
      };

      if (current?.length) {
        params.current = current.join(",");
      }

      if (mode === WeatherQueryMode.TimeInterval) {
        params.start_date = start_date!;
        params.end_date = end_date!;
      } else {
        params.past_days = past_days.toString();
        params.forecast_days = forecast_days.toString();
      }

      const searchParams = new URLSearchParams(params);

      url.search = searchParams.toString();

      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        WEATHER_CONSTANTS.REQUEST_TIMEOUT,
      );

      try {
        const response = await fetch(url.toString(), {
          signal: controller.signal,
        });

        if (!response.ok) {
          return await this.buildHttpError(response);
        }

        const data: WeatherData = await response.json();
        return data;
      } finally {
        clearTimeout(timeout);
      }
    } catch (error) {
      if (isAbortError(error)) {
        return this.buildError({
          error: "La solicitud ha tardado demasiado tiempo en completarse.",
          status: 408,
          info: "Revisa tu conexión a internet e intenta de nuevo.",
          type: MessageType.WARNING,
          errorType: ErrorType.NETWORK_ERROR,
        });
      }

      if (error instanceof TypeError) {
        return this.buildError({
          error: "No se pudo conectar con el servicio meteorológico.",
          info: "Revisa tu conexión a internet e inténtalo de nuevo.",
          status: 0,
          type: MessageType.WARNING,
          errorType: ErrorType.NETWORK_ERROR,
        });
      }

      return this.buildError({
        error:
          "Ocurrió un error inesperado al obtener los datos meteorológicos.",
        type: MessageType.ERROR,
        status: 0,
        errorType: ErrorType.UNKNOWN_ERROR,
      });
    }
  }

  private async buildHttpError(response: Response): Promise<FetchError> {
    const reason = await this.readApiReason(response);
    const status = response.status;

    if (status === 408) {
      return this.buildError({
        error: "La solicitud ha tardado demasiado tiempo en completarse.",
        status,
        info: reason ?? "Revisa tu conexión a internet e intenta de nuevo.",
        type: MessageType.WARNING,
        errorType: ErrorType.NETWORK_ERROR,
      });
    }

    if (status === 429) {
      return this.buildError({
        error: "Se alcanzó el límite de solicitudes a la API de Open-Meteo.",
        status,
        info: reason ?? "Espera unos minutos antes de volver a intentarlo.",
        type: MessageType.WARNING,
        errorType: ErrorType.API_ERROR,
      });
    }

    if (status >= 400 && status < 500) {
      return this.buildError({
        error: "No pudimos obtener la información del clima.",
        info:
          reason ??
          "Verifica que los parámetros de la consulta sean correctos e inténtalo de nuevo.",
        status,
        type: MessageType.WARNING,
        errorType: ErrorType.API_ERROR,
      });
    }

    if (status >= 500) {
      return this.buildError({
        error:
          "Debido a un problema en el servidor, no podemos obtener la información del clima.",
        info: reason ?? "Por favor, inténtalo de nuevo más tarde.",
        status,
        errorType: ErrorType.API_ERROR,
      });
    }

    return this.buildError({
      error: "Ocurrió un error al obtener los datos del clima.",
      info: reason,
      status,
      errorType: ErrorType.UNKNOWN_ERROR,
    });
  }

  private async readApiReason(response: Response): Promise<string | undefined> {
    if (typeof response.json !== "function") return undefined;

    try {
      const body: unknown = await response.json();
      if (
        typeof body === "object" &&
        body !== null &&
        "reason" in body &&
        typeof (body as { reason?: unknown }).reason === "string"
      ) {
        return (body as { reason: string }).reason;
      }
    } catch {
      return undefined;
    }

    return undefined;
  }

  private buildError({
    error,
    info,
    status,
    type,
    errorType,
  }: Partial<FetchError>): FetchError {
    return {
      error: error || "Error desconocido.",
      info,
      status: status || 0,
      type: type || MessageType.ERROR,
      errorType: errorType || ErrorType.UNKNOWN_ERROR,
    };
  }
}
