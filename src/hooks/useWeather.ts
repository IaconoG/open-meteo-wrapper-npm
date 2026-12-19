import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useWeatherStore } from "../store/useWeatherStore";
import { FetchWeatherProps } from "../types/weatherTypes";

const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

function millisecondsUntilNextLocalHour(
  nowMs: number,
  utcOffsetSeconds?: number,
): number {
  const offsetMs =
    typeof utcOffsetSeconds === "number" && Number.isFinite(utcOffsetSeconds)
      ? utcOffsetSeconds * 1000
      : 0;
  const localNowMs = nowMs + offsetMs;
  const elapsedInHour =
    ((localNowMs % MILLISECONDS_PER_HOUR) + MILLISECONDS_PER_HOUR) %
    MILLISECONDS_PER_HOUR;
  return MILLISECONDS_PER_HOUR - elapsedInHour;
}

/**
 * Hook personalizado para el manejo de los datos meteorológicos.
 * Proporciona una interfaz React con memoización y acciones del store.
 *
 * @returns {object} Datos meteorológicos, estado y acciones.
 */
export const useWeather = () => {
  const {
    data,
    loading,
    error,
    autoRefresh,
    fetchParams,
    fetchWeather: fetchWeatherAction,
    setAutoRefresh,
    clearError,
    scheduleAutoRefresh,
    getCurrentHourWeather,
  } = useWeatherStore(
    useShallow((state) => ({
      data: state.data,
      loading: state.loading,
      error: state.error,
      autoRefresh: state.autoRefresh,
      fetchParams: state.fetchParams,
      fetchWeather: state.fetchWeather,
      setAutoRefresh: state.setAutoRefresh,
      clearError: state.clearError,
      scheduleAutoRefresh: state.scheduleAutoRefresh,
      getCurrentHourWeather: state.getCurrentHourWeather,
    })),
  );

  const [now, setNow] = useState(() => Date.now());
  const utcOffsetSeconds = data?.utcOffsetSeconds;
  const previousOffsetSecondsRef = useRef(utcOffsetSeconds);

  useEffect(() => {
    if (previousOffsetSecondsRef.current !== utcOffsetSeconds) {
      previousOffsetSecondsRef.current = utcOffsetSeconds;
      setNow(Date.now());
    }

    let timer: ReturnType<typeof setTimeout>;

    const scheduleNextHour = () => {
      const currentNow = Date.now();
      timer = setTimeout(
        () => {
          setNow(Date.now());
          scheduleNextHour();
        },
        millisecondsUntilNextLocalHour(currentNow, utcOffsetSeconds),
      );
    };

    scheduleNextHour();

    return () => clearTimeout(timer);
  }, [utcOffsetSeconds]);

  /**
   * Acción para solicitar datos meteorológicos con los parámetros dados.
   * Memoizada para evitar renders innecesarios.
   */
  const fetchWeather = useCallback(
    async (params: FetchWeatherProps) => {
      await fetchWeatherAction(params);
    },
    [fetchWeatherAction],
  );

  /**
   * Inicializa la actualización automática al montar el componente si está activa.
   */
  useEffect(() => {
    if (autoRefresh && fetchParams) {
      scheduleAutoRefresh();
    }
  }, [autoRefresh, fetchParams, data, scheduleAutoRefresh]);

  const currentHour = useMemo(
    () => getCurrentHourWeather(now),
    [getCurrentHourWeather, now, data],
  );

  /**
   * Memoiza los datos, el estado y la hora actual para evitar renders innecesarios.
   */
  const memoizedData = useMemo(
    () => ({
      // Datos meteorológicos principales
      data,
      currentDay: data?.currentDay || null,
      pastDays: data?.pastDay || null,
      forecast: data?.forecast || null,
      currentHour,

      // Estado
      isLoading: loading,
      error,
    }),
    [data, loading, error, currentHour],
  );

  return {
    ...memoizedData,
    /** Acción para solicitar datos meteorológicos */
    fetchWeather,
    /** Activa o desactiva la actualización automática */
    setAutoRefresh,
    /** Limpia el error actual */
    clearError,
  };
};
