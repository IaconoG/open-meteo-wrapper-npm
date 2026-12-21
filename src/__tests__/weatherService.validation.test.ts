import { fetchWeather } from "../services/weatherService";
import {
  ErrorType,
  FetchError,
  FetchWeatherProps,
  MessageType,
  Minutely15Params,
  WeatherQueryMode,
} from "../types/weatherTypes";
import fullHourlyResponse from "../__tests-utils__/fullHourlyResponse";

const originalFetch = global.fetch;

describe("weatherService - validación y propagación", () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it.each([
    ["past_days fuera de rango", { past_days: 93 }],
    ["past_days negativo", { past_days: -1 }],
    ["past_days no entero", { past_days: 1.5 }],
    ["forecast_days fuera de rango", { forecast_days: 17 }],
    ["forecast_days negativo", { forecast_days: -1 }],
    ["forecast_days no entero", { forecast_days: 2.5 }],
    ["past_hours fuera de rango", { past_hours: 2209 }],
    ["forecast_hours fuera de rango", { forecast_hours: 385 }],
    [
      "past_minutely_15 fuera de rango",
      {
        minutely_15: [Minutely15Params.Temperature],
        past_minutely_15: 8833,
      },
    ],
    [
      "forecast_minutely_15 fuera de rango",
      {
        minutely_15: [Minutely15Params.Temperature],
        forecast_minutely_15: 1537,
      },
    ],
  ])(
    "devuelve FetchError para %s sin llamar a fetch",
    async (_label, overrides) => {
      const result = await fetchWeather({
        latitude: 10,
        longitude: 20,
        ...overrides,
      });

      expect(global.fetch).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        error: "Los parámetros de la consulta no son válidos.",
        status: 400,
        type: MessageType.WARNING,
        errorType: ErrorType.API_ERROR,
      });
      expect((result as FetchError).info).toBeTruthy();
    },
  );

  it("devuelve FetchError si faltan fechas en modo time_interval", async () => {
    const params = {
      latitude: 10,
      longitude: 20,
      mode: WeatherQueryMode.TimeInterval,
    } as unknown as FetchWeatherProps;

    const result = await fetchWeather(params);

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      error: "Los parámetros de la consulta no son válidos.",
      status: 400,
      type: MessageType.WARNING,
      errorType: ErrorType.API_ERROR,
    });
    expect((result as FetchError).info).toContain("start_date");
  });

  it("devuelve FetchError si las fechas del intervalo son inválidas", async () => {
    const params = {
      latitude: 10,
      longitude: 20,
      mode: WeatherQueryMode.TimeInterval,
      start_date: "2026-02-30",
      end_date: "2026-03-01",
    } as unknown as FetchWeatherProps;

    const result = await fetchWeather(params);

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      error: "Los parámetros de la consulta no son válidos.",
      status: 400,
      type: MessageType.WARNING,
      errorType: ErrorType.API_ERROR,
    });
    expect((result as FetchError).info).toContain("start_date");
  });

  it("devuelve FetchError si mode es inválido sin llamar a fetch", async () => {
    const params = {
      latitude: 10,
      longitude: 20,
      mode: "hourly",
    } as unknown as FetchWeatherProps;

    const result = await fetchWeather(params);

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      error: "Los parámetros de la consulta no son válidos.",
      status: 400,
      type: MessageType.WARNING,
      errorType: ErrorType.API_ERROR,
    });
    expect((result as FetchError).info).toContain("mode");
  });

  it("propaga los parámetros nuevos al construir la consulta", async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => fullHourlyResponse,
    });

    await fetchWeather({
      latitude: 10,
      longitude: 20,
      timezone: "UTC",
      minutely_15: [Minutely15Params.Temperature],
      past_days: 1,
      forecast_days: 2,
      past_hours: 6,
      forecast_hours: 12,
      past_minutely_15: 1,
      forecast_minutely_15: 1,
      models: ["icon_seamless"],
      cell_selection: "nearest",
      elevation: 300,
      temperature_unit: "fahrenheit",
      wind_speed_unit: "mph",
      precipitation_unit: "inch",
    });

    const url = new URL((global.fetch as jest.Mock).mock.calls[0][0]);
    expect(url.searchParams.get("minutely_15")).toBe("temperature_2m");
    expect(url.searchParams.get("past_hours")).toBe("6");
    expect(url.searchParams.get("forecast_hours")).toBe("12");
    expect(url.searchParams.get("past_minutely_15")).toBe("1");
    expect(url.searchParams.get("forecast_minutely_15")).toBe("1");
    expect(url.searchParams.get("models")).toBe("icon_seamless");
    expect(url.searchParams.get("cell_selection")).toBe("nearest");
    expect(url.searchParams.get("elevation")).toBe("300");
    expect(url.searchParams.get("temperature_unit")).toBe("fahrenheit");
    expect(url.searchParams.get("wind_speed_unit")).toBe("mph");
    expect(url.searchParams.get("precipitation_unit")).toBe("inch");
  });

  it("propaga los parámetros de hora y minutely_15 en time_interval", async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => fullHourlyResponse,
    });

    await fetchWeather({
      latitude: 10,
      longitude: 20,
      timezone: "UTC",
      mode: WeatherQueryMode.TimeInterval,
      start_date: "2026-12-18",
      end_date: "2026-12-19",
      start_hour: "2026-12-18T06:00",
      end_hour: "2026-12-18T18:00",
      minutely_15: [Minutely15Params.Temperature],
      start_minutely_15: "2026-12-18T06:15",
      end_minutely_15: "2026-12-18T18:45",
    });

    const url = new URL((global.fetch as jest.Mock).mock.calls[0][0]);
    expect(url.searchParams.get("minutely_15")).toBe("temperature_2m");
    expect(url.searchParams.get("start_date")).toBe("2026-12-18");
    expect(url.searchParams.get("end_date")).toBe("2026-12-19");
    expect(url.searchParams.get("start_hour")).toBe("2026-12-18T06:00");
    expect(url.searchParams.get("end_hour")).toBe("2026-12-18T18:00");
    expect(url.searchParams.get("start_minutely_15")).toBe("2026-12-18T06:15");
    expect(url.searchParams.get("end_minutely_15")).toBe("2026-12-18T18:45");
    expect(url.searchParams.get("past_days")).toBeNull();
    expect(url.searchParams.get("forecast_days")).toBeNull();
  });

  it.each([
    [
      "minutely_15 contiene variables inválidas",
      { minutely_15: ["temperature_99"] },
    ],
    ["minutely_15 no es un arreglo", { minutely_15: "temperature_2m" }],
    ["past_minutely_15 sin minutely_15", { past_minutely_15: 1 }],
    ["forecast_minutely_15 negativo", { forecast_minutely_15: -1 }],
  ])(
    "devuelve FetchError para %s sin llamar a fetch",
    async (_label, overrides) => {
      const result = await fetchWeather({
        latitude: 10,
        longitude: 20,
        ...overrides,
      } as unknown as FetchWeatherProps);

      expect(global.fetch).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        error: "Los parámetros de la consulta no son válidos.",
        status: 400,
        type: MessageType.WARNING,
        errorType: ErrorType.API_ERROR,
      });
      expect((result as FetchError).info).toBeTruthy();
    },
  );

  it("devuelve FetchError si los parámetros no son un objeto", async () => {
    const result = await fetchWeather(null as unknown as FetchWeatherProps);

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      status: 400,
      type: MessageType.WARNING,
      errorType: ErrorType.API_ERROR,
    });
  });
});
