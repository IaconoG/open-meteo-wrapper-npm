import { create } from "zustand";
import { persist } from "zustand/middleware";
import { produce } from "immer";
import { fetchWeather } from "../services/weatherService";
import { isFetchError } from "../utils/guards";
import {
  DailyWeatherData,
  FetchWeatherProps,
  HourlyWeatherData,
  StructureWeatherData,
  FetchError,
  ErrorType,
  MessageType,
} from "../types/weatherTypes";

const MILLISECONDS_PER_SECOND = 1000;
const MILLISECONDS_PER_HOUR = 60 * 60 * MILLISECONDS_PER_SECOND;
const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR;

let autoRefreshTimer: ReturnType<typeof setTimeout> | null = null;

function clearAutoRefreshTimer(): void {
  if (autoRefreshTimer !== null) {
    clearTimeout(autoRefreshTimer);
    autoRefreshTimer = null;
  }
}

function getLocalHourKey(
  timestampMs: number,
  offsetSeconds?: number,
  timeZone?: string,
): number {
  if (typeof offsetSeconds === "number" && Number.isFinite(offsetSeconds)) {
    return Math.floor(
      (timestampMs + offsetSeconds * MILLISECONDS_PER_SECOND) /
        MILLISECONDS_PER_HOUR,
    );
  }

  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        hourCycle: "h23",
      }).formatToParts(new Date(timestampMs));

      const read = (type: Intl.DateTimeFormatPartTypes): number => {
        const part = parts.find((item) => item.type === type);
        return part ? Number(part.value) : NaN;
      };

      const year = read("year");
      const month = read("month");
      const day = read("day");
      const hour = read("hour");
      if ([year, month, day, hour].every(Number.isFinite)) {
        return Date.UTC(year, month - 1, day, hour) / MILLISECONDS_PER_HOUR;
      }
    } catch {
      // Invalid timezone: fall back to runtime-local components below.
    }
  }

  const date = new Date(timestampMs);
  return (
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
    ) / MILLISECONDS_PER_HOUR
  );
}

function millisecondsUntilNextLocalMidnight(
  nowMs: number,
  utcOffsetSeconds: number,
): number {
  const localNowMs = nowMs + utcOffsetSeconds * MILLISECONDS_PER_SECOND;
  const nextLocalMidnightMs =
    (Math.floor(localNowMs / MILLISECONDS_PER_DAY) + 1) * MILLISECONDS_PER_DAY;
  return nextLocalMidnightMs - localNowMs;
}

// Permite inyectar un fetcher para tests o para cambiar proveedor
export type WeatherFetcher = (
  params: FetchWeatherProps,
) => Promise<StructureWeatherData | FetchError>;
// Usa un wrapper para permitir la inyección de un fetcher personalizado (útil para tests o cambios futuros de proveedor)
let defaultFetcher: WeatherFetcher = (params) => fetchWeather(params);

export const setWeatherFetcher = (fetcher: WeatherFetcher) => {
  defaultFetcher = fetcher;
};

/**
 * Estado principal del store meteorológico.
 */
interface WeatherState {
  /** Últimos datos meteorológicos obtenidos y organizados */
  data: StructureWeatherData | null;
  /** Indica si se está realizando una solicitud */
  loading: boolean;
  /** Último error producido en la consulta */
  error: FetchError | null;
  /** Si la actualización automática está activa */
  autoRefresh: boolean;
  /** Últimos parámetros usados para la consulta */
  fetchParams: FetchWeatherProps | null;
  /** Timestamp de la última consulta exitosa */
  lastFetchTime: number | null;
  /** Duración del caché en milisegundos */
  cacheDuration: number;
}

/**
 * Acciones y selectores del store meteorológico.
 *
 * `fetchWeather`: Realiza la consulta meteorológica y actualiza el estado.
 * `isLoading`, `hasError`, `getError`, `clearError`: Métodos para manejar el estado de carga y errores.
 * `setAutoRefresh`, `scheduleAutoRefresh`: Métodos para manejar la actualización automática de datos.
 * `getAllWeatherData`, `getCurrentDayWeather`, `getPastDayWeather`, `getForecastWeather`, `getCurrentHourWeather`: Selectores para acceder a los datos meteorológicos organizados.
 */
interface WeatherActions {
  fetchWeather: (params: FetchWeatherProps) => Promise<void>;
  isLoading: () => boolean;
  hasError: () => boolean;
  getError: () => FetchError | null;
  clearError: () => void;
  setAutoRefresh: (value: boolean) => void;
  scheduleAutoRefresh: () => void;
  getAllWeatherData: () => StructureWeatherData | null;
  getCurrentDayWeather: () => DailyWeatherData | null;
  getPastDayWeather: () => DailyWeatherData[] | null;
  getForecastWeather: () => DailyWeatherData[] | null;
  getCurrentHourWeather: (nowMs?: number) => HourlyWeatherData | null;
}

/**
 * Compara dos objetos de parámetros de consulta meteorológica.
 * @param a Primer objeto de parámetros de solicitud.
 * @param b Segundo objeto de parámetros de solicitud.
 * @returns Devuelve true si los parámetros de solicitud son iguales.
 */
function areFetchParamsEqual(a: FetchWeatherProps, b: FetchWeatherProps) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export const useWeatherStore = create<WeatherState & WeatherActions>()(
  persist(
    (set, get) => ({
      data: null,
      loading: false,
      error: null,
      autoRefresh: true,
      fetchParams: null,

      // Variables de caché
      lastFetchTime: null,
      cacheDuration: 10 * 60 * 1000, // 10 minutos por defecto

      /**
       * Realiza la solicitud para obtener datos meteorológicos.
       * Si los parámetros y el caché lo permiten, reutiliza los datos existentes.
       * Si no, realiza una nueva consulta y actualiza el estado.
       */
      fetchWeather: async (params) => {
        const state = get();
        const now = Date.now();

        // 1) Verifica si los parámetros no han cambiado
        // 2) Verifica si ya existe data previa
        // 3) Verifica si la última solicitud está dentro del rango de caché
        const canUseCachedData =
          state.fetchParams &&
          areFetchParamsEqual(state.fetchParams, params) &&
          state.data &&
          state.lastFetchTime !== null &&
          now - state.lastFetchTime < state.cacheDuration;

        if (canUseCachedData) {
          // No se necesita hacer una nueva solicitud, usar datos en caché
          return;
        } // Establece el estado de carga y limpia cualquier error previo
        set(
          produce((draft) => {
            draft.loading = true;
            draft.error = null;
            draft.fetchParams = params;
          }),
        );

        try {
          const result = await defaultFetcher(params);

          // Verifica si la respuesta contiene un error
          if (isFetchError(result)) {
            set(
              produce((draft) => {
                draft.error = result;
                draft.loading = false;
              }),
            );
            return;
          }

          // Actualiza el estado con los datos obtenidos y la hora del fetch
          set(
            produce((draft) => {
              draft.data = result as StructureWeatherData;
              draft.loading = false;
              draft.error = null;
              draft.lastFetchTime = Date.now(); // Cacheamos la hora de esta respuesta
            }),
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Error desconocido.";

          set(
            produce((draft) => {
              draft.error = {
                error: errorMessage,
                type: MessageType.WARNING,
                errorType: ErrorType.UNKNOWN_ERROR,
                status: 0,
              };
              draft.loading = false;
            }),
          );
        }
      },

      /** Indica si está en proceso de carga */
      isLoading: () => get().loading,

      /** Indica si se ha producido algún error */
      hasError: () => get().error !== null,

      /** Devuelve el error actual */
      getError: () => get().error,

      /** Limpia el error actual */
      clearError: () =>
        set(
          produce((draft) => {
            draft.error = null;
          }),
        ),

      /**
       * Activa o desactiva la actualización automática.
       * Si se activa, programa la actualización para la próxima medianoche local.
       */
      setAutoRefresh: (value) => {
        set({ autoRefresh: value });
        if (value) {
          get().scheduleAutoRefresh();
        } else {
          clearAutoRefreshTimer();
        }
      },

      /**
       * Programa una actualización automática de datos para la medianoche local
       * en la zona horaria de los datos obtenidos, y vuelve a programarla
       * cada vez que se llega a esa hora.
       */
      scheduleAutoRefresh: () => {
        const { data, fetchParams, autoRefresh } = get();
        if (!autoRefresh || !data || !fetchParams) return;

        clearAutoRefreshTimer();

        const offsetSeconds =
          typeof data.utcOffsetSeconds === "number" &&
          Number.isFinite(data.utcOffsetSeconds)
            ? data.utcOffsetSeconds
            : 0;
        const delayMs = millisecondsUntilNextLocalMidnight(
          Date.now(),
          offsetSeconds,
        );

        autoRefreshTimer = setTimeout(async () => {
          autoRefreshTimer = null;

          const current = get();
          if (!current.autoRefresh || !current.fetchParams) return;

          set({ lastFetchTime: null });
          await current.fetchWeather(current.fetchParams);

          const pending = get();
          if (pending.autoRefresh) {
            pending.scheduleAutoRefresh();
          }
        }, delayMs);
      },

      /** Devuelve todos los datos meteorológicos */
      getAllWeatherData: () => get().data,
      getCurrentDayWeather: () => get().data?.currentDay || null,
      getPastDayWeather: () => get().data?.pastDay || null,
      getForecastWeather: () => get().data?.forecast || null,

      /**
       * Devuelve los datos meteorológicos de la hora actual.
       * Busca la hora local actual en la zona horaria de los datos.
       * `nowMs` permite inyectar el instante de referencia desde un tick externo.
       */
      getCurrentHourWeather(nowMs = Date.now()) {
        const { data } = get();
        const hourly = data?.currentDay?.hourly;
        if (!data || !hourly) return null;

        const currentHourKey = getLocalHourKey(
          nowMs,
          data.utcOffsetSeconds,
          data.timezone,
        );

        const currentHourWeather = hourly.find((hour) => {
          if (!hour.hour) return false;
          const hourMs = new Date(hour.hour.value).getTime();
          if (!Number.isFinite(hourMs)) return false;
          return (
            getLocalHourKey(hourMs, data.utcOffsetSeconds, data.timezone) ===
            currentHourKey
          );
        });
        return currentHourWeather || null;
      },
    }),
    {
      name: "weather-store",
      partialize: (state) => ({
        data: state.data,
        fetchParams: state.fetchParams,
        lastFetchTime: state.lastFetchTime,
        autoRefresh: state.autoRefresh,
      }),
    },
  ),
);
