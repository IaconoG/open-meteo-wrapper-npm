import { fetchWeather } from "../services/weatherService";
import { IWeatherAdapter } from "../services/adapters/OpenMeteoAdapter";
import {
  ErrorType,
  FetchError,
  FetchWeatherProps,
  HourlyParams,
  DailyParams,
  CurrentParams,
  MessageType,
  WeatherQueryMode,
} from "../types/weatherTypes";
import { WeatherData } from "../types/apiTypes";

// Mock global fetch
global.fetch = jest.fn();

const epochSeconds = (iso: string): number => Date.parse(iso) / 1000;

describe("weatherService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("fetchWeather", () => {
    const validParams: FetchWeatherProps = {
      latitude: 40.7128,
      longitude: -74.006,
      hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
      daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
    };
    const mockApiResponse: WeatherData = {
      latitude: 40.7128,
      longitude: -74.006,
      timezone: "America/New_York",
      utc_offset_seconds: -18000,
      hourly_units: {
        time: "unixtime",
        temperature_2m: "°C",
        weather_code: "wmo code",
      },
      hourly: {
        time: [
          epochSeconds("2025-01-01T05:00:00Z"),
          epochSeconds("2025-01-01T06:00:00Z"),
        ],
        temperature_2m: [20, 19],
        weather_code: [0, 1],
      },
      daily_units: {
        time: "unixtime",
        temperature_2m_max: "°C",
        temperature_2m_min: "°C",
        sunrise: "unixtime",
        sunset: "unixtime",
      },
      daily: {
        time: [epochSeconds("2025-01-01T05:00:00Z")],
        temperature_2m_max: [25],
        temperature_2m_min: [15],
        sunrise: [epochSeconds("2025-01-01T12:00:00Z")],
        sunset: [epochSeconds("2025-01-01T22:00:00Z")],
      },
    };

    it("should fetch and parse weather data successfully", async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockApiResponse,
      });

      const result = await fetchWeather(validParams);

      // Verificar que fetch fue llamado correctamente
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("https://api.open-meteo.com/v1/forecast"),
        expect.objectContaining({
          signal: expect.any(AbortSignal),
        }),
      );

      // Verificar URL parameters
      const fetchCall = (global.fetch as jest.Mock).mock.calls[0][0];
      const url = new URL(fetchCall);
      expect(url.searchParams.get("latitude")).toBe("40.7128");
      expect(url.searchParams.get("longitude")).toBe("-74.006");
      expect(url.searchParams.get("hourly")).toBe(
        "temperature_2m,weather_code",
      );

      // Verificar estructura de datos parseada
      expect(result).toHaveProperty("latitude", 40.7128);
      expect(result).toHaveProperty("longitude", -74.006);
      expect(result).toHaveProperty("timezone", "America/New_York");
      expect(result).toHaveProperty("utcOffsetSeconds", -18000);
      expect(result).toHaveProperty("hourly");
      expect(result).toHaveProperty("daily");
      expect(result).not.toHaveProperty("current");
      expect(result).not.toHaveProperty("currentDay");
      expect(result).not.toHaveProperty("pastDay");
      expect(result).not.toHaveProperty("forecast");
    });

    it("should handle 500 server errors", async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      const result = await fetchWeather(validParams);

      expect(result).toHaveProperty("error");
      expect(result).toHaveProperty("status", 500);
      expect(result).toHaveProperty("type", "error");
      expect(result).toHaveProperty("errorType", "api_error");
    });

    it("should handle 400 client errors", async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 400,
      });

      const result = await fetchWeather(validParams);

      expect(result).toHaveProperty("error");
      expect(result).toHaveProperty("status", 400);
      expect(result).toHaveProperty("type", "warning");
      expect(result).toHaveProperty("errorType", "api_error");
    });

    it("should handle network timeout", async () => {
      (global.fetch as jest.Mock).mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            setTimeout(
              () => reject(new DOMException("AbortError", "AbortError")),
              100,
            );
          }),
      );

      const result = await fetchWeather(validParams);

      expect(result).toHaveProperty("error");
      expect(result).toHaveProperty("status", 408);
      expect(result).toHaveProperty("type", "warning");
      expect(result).toHaveProperty("errorType", "network_error");
    });

    it("should handle malformed JSON response", async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => {
          throw new Error("Invalid JSON");
        },
      });

      const result = await fetchWeather(validParams);

      expect(result).toHaveProperty("error");
      expect(result).toHaveProperty("type", "error");
      expect(result).toHaveProperty("errorType", "unknown_error");
    });

    it("should use default parameters when not provided", async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockApiResponse,
      });

      await fetchWeather({
        latitude: 40.7128,
        longitude: -74.006,
      });

      const fetchCall = (global.fetch as jest.Mock).mock.calls[0][0];
      const url = new URL(fetchCall);

      expect(url.searchParams.get("hourly")).toBe(
        "temperature_2m,weather_code",
      );
      expect(url.searchParams.get("daily")).toBe(
        "temperature_2m_max,temperature_2m_min",
      );
      expect(url.searchParams.get("timezone")).toBe("America/Sao_Paulo");
      expect(url.searchParams.get("past_days")).toBe("0");
      expect(url.searchParams.get("forecast_days")).toBe("7");
      expect(url.searchParams.get("current")).toBeNull();
    });

    it("should expose only requested defaults even when raw includes extra blocks", async () => {
      const rawWithExtras: WeatherData = {
        ...mockApiResponse,
        hourly_units: {
          ...mockApiResponse.hourly_units,
          wind_speed_10m: "km/h",
        },
        hourly: {
          ...mockApiResponse.hourly,
          wind_speed_10m: [15, 18],
        },
        daily_units: {
          ...mockApiResponse.daily_units,
          precipitation_sum: "mm",
        },
        daily: {
          ...mockApiResponse.daily,
          precipitation_sum: [2.5],
        },
        minutely_15_units: {
          time: "unixtime",
          temperature_2m: "°C",
        },
        minutely_15: {
          time: [epochSeconds("2025-01-01T05:00:00Z")],
          temperature_2m: [20],
        },
        current_units: {
          time: "unixtime",
          temperature_2m: "°C",
        },
        current: {
          time: epochSeconds("2025-01-01T05:00:00Z"),
          temperature_2m: 20,
        },
      };
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => rawWithExtras,
      });

      const result = await fetchWeather({
        latitude: 40.7128,
        longitude: -74.006,
      });

      expect(result).not.toHaveProperty("error");
      const response = result as Exclude<typeof result, FetchError>;
      expect(Object.keys(response.hourly?.values ?? {})).toEqual([
        "temperature_2m",
        "weather_code",
      ]);
      expect(Object.keys(response.hourly?.units ?? {})).toEqual([
        "temperature_2m",
        "weather_code",
      ]);
      expect(Object.keys(response.daily?.values ?? {})).toEqual([
        "temperature_2m_max",
        "temperature_2m_min",
      ]);
      expect(response.minutely15).toBeUndefined();
      expect(response.current).toBeUndefined();
      expect(response.currentUnits).toBeUndefined();
    });

    it("should build a time interval query and forward current params", async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockApiResponse,
      });

      await fetchWeather({
        latitude: 40.7128,
        longitude: -74.006,
        hourly: [HourlyParams.Temperature],
        daily: [DailyParams.TemperatureMax],
        current: [CurrentParams.WeatherCode, CurrentParams.Temperature],
        mode: WeatherQueryMode.TimeInterval,
        start_date: "2025-01-01",
        end_date: "2025-01-03",
      });

      const fetchCall = (global.fetch as jest.Mock).mock.calls[0][0];
      const url = new URL(fetchCall);

      expect(url.searchParams.get("current")).toBe(
        "weather_code,temperature_2m",
      );
      expect(url.searchParams.get("start_date")).toBe("2025-01-01");
      expect(url.searchParams.get("end_date")).toBe("2025-01-03");
      expect(url.searchParams.get("past_days")).toBeNull();
      expect(url.searchParams.get("forecast_days")).toBeNull();
    });

    it("should handle fetch abortion after timeout", async () => {
      jest.useFakeTimers();

      const mockAbort = jest.fn();
      const mockController = {
        abort: mockAbort,
        signal: { aborted: false } as AbortSignal,
      };

      global.AbortController = jest.fn(() => mockController) as jest.Mock;

      const fetchPromise = new Promise(() => {}); // Promise que nunca se resuelve
      (global.fetch as jest.Mock).mockReturnValueOnce(fetchPromise);

      void fetchWeather(validParams);

      // Avanzar 10 segundos para activar el timeout
      jest.advanceTimersByTime(10000);

      expect(mockAbort).toHaveBeenCalled();

      jest.useRealTimers();
    });

    it("devuelve DATA_ERROR si el adaptador falla", async () => {
      const client = {
        fetchRaw: jest.fn().mockResolvedValue(mockApiResponse),
      };
      const adapter = {
        adapt: jest.fn(() => {
          throw new Error("boom");
        }),
      } as unknown as IWeatherAdapter;

      const result = await fetchWeather(validParams, { client, adapter });

      expect(result).toMatchObject({
        errorType: ErrorType.DATA_ERROR,
        type: MessageType.ERROR,
        status: 0,
      });
      expect((result as FetchError).info).toContain("boom");
    });
  });
});
