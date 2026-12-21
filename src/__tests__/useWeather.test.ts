import { renderHook, act } from "@testing-library/react";
import { useWeather } from "../hooks/useWeather";
import { useWeatherStore } from "../store/useWeatherStore";
import { fetchWeather as mockFetchWeather } from "../services/weatherService";
import {
  ErrorType,
  FetchWeatherProps,
  MessageType,
  WeatherResponse,
} from "../types/weatherTypes";
import { WEATHER_CONSTANTS } from "../utils/constants";
import {
  buildHourlySeries,
  buildWeatherPoint,
  buildWeatherResponse,
} from "../__tests-utils__/weatherResponseBuilder";

// Mock del servicio fetchWeather para aislar las pruebas de llamadas reales a la API
jest.mock("../services/weatherService", () => ({
  fetchWeather: jest.fn(),
}));

describe("Weather System Tests", () => {
  // Datos simulados para pruebas exitosas
  const mockWeatherData: WeatherResponse = buildWeatherResponse({
    hourly: buildHourlySeries([
      { epochSeconds: 1767225600, temperature: 20 },
      { epochSeconds: 1767229200, temperature: 21 },
    ]),
  });

  // Restaurar el estado inicial del store y limpiar mocks antes de cada test
  beforeEach(() => {
    useWeatherStore.setState({
      data: null,
      loading: false,
      error: null,
      autoRefresh: false,
      fetchParams: null,
      lastFetchTime: null,
    });
    jest.clearAllMocks();
  });

  // Pruebas para el store de weather
  describe("useWeatherStore", () => {
    it("should fetch weather data successfully", async () => {
      // Debe obtener datos correctamente y actualizar el estado
      (mockFetchWeather as jest.Mock).mockResolvedValue(mockWeatherData);
      const { result } = renderHook(() => useWeatherStore());
      await act(async () => {
        await result.current.fetchWeather({
          latitude: 40.7128,
          longitude: -74.006,
        });
      });
      expect(result.current.data).toEqual(mockWeatherData);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.lastFetchTime).toBeTruthy();
    });

    it("should handle API errors correctly", async () => {
      // Debe manejar correctamente los errores provenientes de la API
      const mockError = {
        error: "API Error occurred",
        type: MessageType.ERROR,
        errorType: ErrorType.API_ERROR,
        status: 500,
      };
      (mockFetchWeather as jest.Mock).mockResolvedValue(mockError);
      const { result } = renderHook(() => useWeatherStore());
      await act(async () => {
        await result.current.fetchWeather({
          latitude: 40.7128,
          longitude: -74.006,
        });
      });
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toEqual(mockError);
      expect(result.current.data).toBeNull();
    });

    it("should implement caching mechanism", async () => {
      // Debe usar caché si los parámetros y el tiempo de expiración lo permiten
      (mockFetchWeather as jest.Mock).mockResolvedValue(mockWeatherData);
      const { result } = renderHook(() => useWeatherStore());
      const params: FetchWeatherProps = {
        latitude: 40.7128,
        longitude: -74.006,
      };
      // Primera llamada
      await act(async () => {
        await result.current.fetchWeather(params);
      });
      expect(mockFetchWeather).toHaveBeenCalledTimes(1);
      // Segunda llamada inmediata (debería usar caché)
      await act(async () => {
        await result.current.fetchWeather(params);
      });
      expect(mockFetchWeather).toHaveBeenCalledTimes(1); // No debe llamar nuevamente
    });

    it("should provide getter methods", () => {
      // Los métodos getter deben devolver los datos correctos
      const { result } = renderHook(() => useWeatherStore());
      act(() => {
        useWeatherStore.setState({ data: mockWeatherData });
      });
      expect(result.current.getAllWeatherData()).toEqual(mockWeatherData);
    });

    it("should handle loading state correctly", async () => {
      // El estado loading debe reflejar correctamente el ciclo de la petición
      let resolvePromise: (value: WeatherResponse) => void;
      const promise = new Promise<WeatherResponse>((resolve) => {
        resolvePromise = resolve;
      });
      (mockFetchWeather as jest.Mock).mockReturnValue(promise);
      const { result } = renderHook(() => useWeatherStore());
      // Inicia fetch
      act(() => {
        result.current.fetchWeather({
          latitude: 40.7128,
          longitude: -74.006,
        });
      });
      expect(result.current.isLoading()).toBe(true);
      // Resuelve la promesa
      await act(async () => {
        resolvePromise(mockWeatherData);
        await promise;
      });
      expect(result.current.isLoading()).toBe(false);
    });

    it("fetchWeather - should handle errors", async () => {
      // Debe manejar errores inesperados correctamente
      const mockError = {
        error: "Error desconocido.",
        type: MessageType.WARNING,
        errorType: ErrorType.UNKNOWN_ERROR,
        status: 0,
      };
      (mockFetchWeather as jest.Mock).mockRejectedValue(mockError);
      const { result } = renderHook(() => useWeatherStore());
      expect(result.current.data).toBeNull();
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
      await act(async () => {
        await result.current.fetchWeather({
          latitude: 40.7128,
          longitude: -74.006,
        });
      });
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toStrictEqual(mockError);
      expect(result.current.data).toBeNull();
    });

    it("should check loading state", () => {
      // El método isLoading debe reflejar el estado actual de loading
      const { result } = renderHook(() => useWeatherStore());
      act(() => {
        useWeatherStore.setState({ loading: true });
      });
      expect(result.current.isLoading()).toBe(true);
    });

    it("should check error state", () => {
      // El método hasError y getError deben funcionar correctamente
      const { result } = renderHook(() => useWeatherStore());
      act(() => {
        useWeatherStore.setState({
          error: {
            error: "Network error",
            type: MessageType.ERROR,
            errorType: ErrorType.API_ERROR,
            status: 500,
          },
        });
      });
      expect(result.current.hasError()).toBe(true);
      expect(result.current.getError()).toStrictEqual({
        error: "Network error",
        type: MessageType.ERROR,
        errorType: ErrorType.API_ERROR,
        status: 500,
      });
      act(() => {
        result.current.clearError();
      });
      expect(result.current.hasError()).toBe(false);
      expect(result.current.getError()).toBeNull();
    });

    it("should return all weather data", () => {
      // getAllWeatherData debe devolver los datos completos almacenados
      const mockData = buildWeatherResponse({
        timezone: WEATHER_CONSTANTS.DEFAULT_TIMEZONE,
        latitude: 0,
        longitude: 0,
      });
      useWeatherStore.setState({ data: mockData });
      const { result } = renderHook(() => useWeatherStore());
      expect(result.current.getAllWeatherData()).toEqual(mockData);
    });

    it("should return current hour weather", () => {
      // getCurrentHourWeather debe devolver el dato horario actual si existe
      const nowEpochSeconds = Math.floor(Date.now() / 1000);
      const mockData = buildWeatherResponse({
        timezone: "UTC",
        utcOffsetSeconds: 0,
        hourly: buildHourlySeries([
          { epochSeconds: nowEpochSeconds, temperature: 20 },
        ]),
      });
      useWeatherStore.setState({ data: mockData });
      const { result } = renderHook(() => useWeatherStore());
      expect(result.current.getCurrentHourWeather()).toEqual(
        buildWeatherPoint(nowEpochSeconds, 20),
      );
    });

    it("should return null if no data is available", () => {
      // Los getters deben devolver null si no hay datos
      const { result } = renderHook(() => useWeatherStore());
      expect(result.current.getAllWeatherData()).toBeNull();
      expect(result.current.getCurrentHourWeather()).toBeNull();
    });

    it("should not fetch if cached data is still valid", async () => {
      // No debe llamar a la API si los datos en caché siguen siendo válidos
      const params: FetchWeatherProps = {
        latitude: 40.7128,
        longitude: -74.006,
      };
      (mockFetchWeather as jest.Mock).mockResolvedValue(
        buildWeatherResponse({
          latitude: params.latitude,
          longitude: params.longitude,
        }),
      );
      const now = Date.now();
      useWeatherStore.setState({
        data: buildWeatherResponse({
          latitude: params.latitude,
          longitude: params.longitude,
        }),
        fetchParams: params,
        lastFetchTime: now,
      });
      const { result } = renderHook(() => useWeatherStore());
      await act(async () => {
        await result.current.fetchWeather({
          latitude: 40.7128,
          longitude: -74.006,
        });
      });
      expect(mockFetchWeather).not.toHaveBeenCalled();
    });

    it("should fetch new data if cached data is expired", async () => {
      // Debe llamar a la API si los datos en caché han expirado
      (mockFetchWeather as jest.Mock).mockResolvedValue(
        buildWeatherResponse({
          latitude: 40.7128,
          longitude: -74.006,
        }),
      );
      useWeatherStore.setState({
        data: buildWeatherResponse({
          latitude: 40.7128,
          longitude: -74.006,
        }),
        lastFetchTime: Date.now() - 1000 * 60 * 60 * 24, // 24 horas atrás
      });
      const { result } = renderHook(() => useWeatherStore());
      await act(async () => {
        await result.current.fetchWeather({
          latitude: 40.7128,
          longitude: -74.006,
        });
      });
      expect(mockFetchWeather).toHaveBeenCalledTimes(1);
    });
  });

  // Pruebas para el custom hook useWeather
  describe("useWeather Hook", () => {
    it("should provide weather data and actions", () => {
      // El hook debe exponer todas las propiedades y métodos esperados
      const { result } = renderHook(() => useWeather());
      expect(result.current).toHaveProperty("data");
      expect(result.current).toHaveProperty("current");
      expect(result.current).toHaveProperty("currentHour");
      expect(result.current).toHaveProperty("isLoading");
      expect(result.current).toHaveProperty("error");
      expect(result.current).toHaveProperty("fetchWeather");
      expect(result.current).toHaveProperty("setAutoRefresh");
      expect(result.current).toHaveProperty("clearError");
      expect(result.current).not.toHaveProperty("currentDay");
      expect(result.current).not.toHaveProperty("pastDays");
      expect(result.current).not.toHaveProperty("forecast");
    });

    it("should handle auto-refresh setup", () => {
      // El hook debe configurar el auto-refresh si está habilitado
      const mockScheduleAutoRefresh = jest.fn();
      useWeatherStore.setState({
        autoRefresh: true,
        fetchParams: { latitude: 40.7128, longitude: -74.006 },
        scheduleAutoRefresh: mockScheduleAutoRefresh,
      });
      renderHook(() => useWeather());
      expect(mockScheduleAutoRefresh).toHaveBeenCalled();

      // Al llegar los datos, debe reprogramar el refresco
      act(() => {
        useWeatherStore.setState({ data: mockWeatherData });
      });
      expect(mockScheduleAutoRefresh).toHaveBeenCalledTimes(2);
    });

    it("should memoize data to prevent unnecessary re-renders", async () => {
      // Los datos deben ser memoizados para evitar renders innecesarios
      (mockFetchWeather as jest.Mock).mockResolvedValue(mockWeatherData);
      const { result, rerender } = renderHook(() => useWeather());
      act(() => {
        useWeatherStore.setState({ data: mockWeatherData });
      });
      const firstData = result.current.data;
      rerender();
      const secondData = result.current.data;
      expect(firstData).toBe(secondData);
    });

    it("should handle error states properly", () => {
      // El hook debe exponer correctamente los errores del store
      const mockError = {
        error: "Test error",
        type: MessageType.ERROR,
        errorType: ErrorType.UNKNOWN_ERROR,
        status: 0,
      };
      act(() => {
        useWeatherStore.setState({ error: mockError });
      });
      const { result } = renderHook(() => useWeather());
      expect(result.current.error).toEqual(mockError);
    });

    it("should integrate fetchWeather, store, and hook (end-to-end)", async () => {
      // Simula el flujo completo: fetchWeather (servicio) -> store -> hook
      (mockFetchWeather as jest.Mock).mockResolvedValueOnce(mockWeatherData);
      const { result } = renderHook(() => useWeather());
      // Ejecuta la acción de fetchWeather desde el hook
      await act(async () => {
        await result.current.fetchWeather({
          latitude: 40.7128,
          longitude: -74.006,
        });
      });
      // Verifica que los datos se reflejan correctamente en el hook
      expect(result.current.data).toEqual(mockWeatherData);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });
});
