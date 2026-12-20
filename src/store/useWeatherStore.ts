import { create } from "zustand";
import { persist } from "zustand/middleware";
import { produce } from "immer";
import { fetchWeather } from "../services/weatherService";
import { isFetchError } from "../utils/guards";
import { getCurrentSeriesPoint } from "../utils/selectors";
import {
  FetchWeatherProps,
  WeatherResponse,
  FetchError,
  ErrorType,
  MessageType,
  HourlyValues,
  WeatherPoint,
} from "../types/weatherTypes";

const MILLISECONDS_PER_SECOND = 1000;
const MILLISECONDS_PER_HOUR = 60 * 60 * MILLISECONDS_PER_SECOND;
const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR;
const PERSIST_VERSION = 3;

let autoRefreshTimer: ReturnType<typeof setTimeout> | null = null;
let requestSequence = 0;

function clearAutoRefreshTimer(): void {
  if (autoRefreshTimer !== null) {
    clearTimeout(autoRefreshTimer);
    autoRefreshTimer = null;
  }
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

function readPersistedAutoRefresh(value: unknown, fallback: boolean): boolean {
  if (typeof value !== "object" || value === null) return fallback;

  const autoRefresh = (value as { autoRefresh?: unknown }).autoRefresh;
  return typeof autoRefresh === "boolean" ? autoRefresh : fallback;
}

// Permite inyectar un fetcher para tests o para cambiar proveedor
export type WeatherFetcher = (
  params: FetchWeatherProps,
) => Promise<WeatherResponse | FetchError>;
let defaultFetcher: WeatherFetcher = (params) => fetchWeather(params);

export const setWeatherFetcher = (fetcher: WeatherFetcher) => {
  defaultFetcher = fetcher;
};

/**
 * Estado principal del store meteorológico.
 */
interface WeatherState {
  /** Últimos datos meteorológicos obtenidos y organizados */
  data: WeatherResponse | null;
  /** Indica si se está realizando una solicitud */
  loading: boolean;
  /** Último error producido en la consulta */
  error: FetchError | null;
  /** Si la actualización automática está activa */
  autoRefresh: boolean;
  /** Últimos parámetros usados en una consulta exitosa */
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
 * `getAllWeatherData`, `getCurrentHourWeather`: Selectores para acceder a los datos meteorológicos organizados.
 */
interface WeatherActions {
  fetchWeather: (params: FetchWeatherProps) => Promise<void>;
  isLoading: () => boolean;
  hasError: () => boolean;
  getError: () => FetchError | null;
  clearError: () => void;
  setAutoRefresh: (value: boolean) => void;
  scheduleAutoRefresh: () => void;
  getAllWeatherData: () => WeatherResponse | null;
  getCurrentHourWeather: (nowMs?: number) => WeatherPoint<HourlyValues> | null;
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

type PersistedWeatherState = Pick<WeatherState, "autoRefresh">;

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
        const requestId = ++requestSequence;

        if (canUseCachedData) {
          // La consulta resuelta por caché invalida cualquier solicitud anterior en vuelo.
          if (state.loading) {
            set(
              produce((draft) => {
                draft.loading = false;
              }),
            );
          }
          return;
        }

        set(
          produce((draft) => {
            draft.loading = true;
            draft.error = null;
          }),
        );

        try {
          const result = await defaultFetcher(params);

          // Una respuesta de una solicitud superada no debe pisar el estado actual.
          if (requestId !== requestSequence) return;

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
              draft.data = result;
              draft.loading = false;
              draft.error = null;
              draft.fetchParams = params;
              draft.lastFetchTime = Date.now(); // Cacheamos la hora de esta respuesta
            }),
          );
        } catch (error) {
          if (requestId !== requestSequence) return;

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

        const offsetSeconds = Number.isFinite(data.utcOffsetSeconds)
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

      /**
       * Devuelve los datos meteorológicos de la hora actual.
       * Busca la hora local actual en la zona horaria de los datos.
       * `nowMs` permite inyectar el instante de referencia desde un tick externo.
       */
      getCurrentHourWeather(nowMs = Date.now()) {
        const { data } = get();
        const hourly = data?.hourly;
        if (!data || !hourly) return null;

        const offsetSeconds = Number.isFinite(data.utcOffsetSeconds)
          ? data.utcOffsetSeconds
          : 0;
        return getCurrentSeriesPoint(hourly, nowMs, offsetSeconds);
      },
    }),
    {
      name: "weather-store",
      version: PERSIST_VERSION,
      migrate: (persistedState, version): PersistedWeatherState => {
        if (version < PERSIST_VERSION) {
          return {
            autoRefresh: readPersistedAutoRefresh(persistedState, true),
          };
        }
        return persistedState as PersistedWeatherState;
      },
      merge: (persistedState, currentState) => ({
        ...currentState,
        autoRefresh: readPersistedAutoRefresh(
          persistedState,
          currentState.autoRefresh,
        ),
      }),
      partialize: (state): PersistedWeatherState => ({
        autoRefresh: state.autoRefresh,
      }),
    },
  ),
);
