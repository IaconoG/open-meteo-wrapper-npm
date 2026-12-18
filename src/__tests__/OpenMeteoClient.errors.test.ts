import { OpenMeteoClient } from "../services/api/OpenMeteoClient";
import { WEATHER_CONSTANTS } from "../utils/constants";
import { ErrorType, FetchError, MessageType } from "../types/weatherTypes";

const baseParams = {
  latitude: 1,
  longitude: 2,
  hourly: [],
  daily: [],
  timezone: "UTC",
  past_days: 0,
  forecast_days: 1,
};

const originalFetch = global.fetch;

describe("OpenMeteoClient - errores", () => {
  afterEach(() => {
    global.fetch = originalFetch;
    jest.useRealTimers();
  });

  it("propaga el reason de la API en errores 400", async () => {
    const reason =
      "Cannot initialize ForecastVariableDaily from invalid String value et0_reference_evapotranspiration";
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: true, reason }),
    });

    const result = (await new OpenMeteoClient().fetchRaw(
      baseParams,
    )) as FetchError;

    expect(result.status).toBe(400);
    expect(result.info).toBe(reason);
    expect(result.errorType).toBe(ErrorType.API_ERROR);
    expect(result.type).toBe(MessageType.WARNING);
  });

  it("identifica el límite de solicitudes 429", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: true, reason: "Minutely API request limit" }),
    });

    const result = (await new OpenMeteoClient().fetchRaw(
      baseParams,
    )) as FetchError;

    expect(result.status).toBe(429);
    expect(result.info).toBe("Minutely API request limit");
    expect(result.errorType).toBe(ErrorType.API_ERROR);
    expect(result.type).toBe(MessageType.WARNING);
  });

  it("propaga el reason en errores 500", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: true, reason: "Server exploded" }),
    });

    const result = (await new OpenMeteoClient().fetchRaw(
      baseParams,
    )) as FetchError;

    expect(result.status).toBe(500);
    expect(result.info).toBe("Server exploded");
    expect(result.errorType).toBe(ErrorType.API_ERROR);
    expect(result.type).toBe(MessageType.ERROR);
  });

  it("no falla si la respuesta de error no trae JSON", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 400 });

    const result = (await new OpenMeteoClient().fetchRaw(
      baseParams,
    )) as FetchError;

    expect(result.status).toBe(400);
    expect(result.info).toContain("Verifica");
  });

  it("clasifica TypeError de red como NETWORK_ERROR", async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValue(new TypeError("Failed to fetch"));

    const result = (await new OpenMeteoClient().fetchRaw(
      baseParams,
    )) as FetchError;

    expect(result.status).toBe(0);
    expect(result.errorType).toBe(ErrorType.NETWORK_ERROR);
    expect(result.type).toBe(MessageType.WARNING);
  });

  it("clasifica el abort del timeout como NETWORK_ERROR 408", async () => {
    jest.useFakeTimers();
    global.fetch = jest.fn(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    ) as unknown as typeof fetch;

    const promise = new OpenMeteoClient().fetchRaw(baseParams);
    jest.advanceTimersByTime(WEATHER_CONSTANTS.REQUEST_TIMEOUT);
    const result = (await promise) as FetchError;

    expect(result.status).toBe(408);
    expect(result.errorType).toBe(ErrorType.NETWORK_ERROR);
    expect(result.type).toBe(MessageType.WARNING);
  });

  it("limpia el timer de timeout cuando la red falla", async () => {
    jest.useFakeTimers();
    global.fetch = jest
      .fn()
      .mockRejectedValue(new TypeError("Failed to fetch"));

    await new OpenMeteoClient().fetchRaw(baseParams);

    expect(jest.getTimerCount()).toBe(0);
  });

  it("limpia el timer de timeout en respuestas exitosas", async () => {
    jest.useFakeTimers();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        latitude: 1,
        longitude: 2,
        timezone: "UTC",
        hourly: { time: [] },
        daily: { time: [] },
      }),
    });

    await new OpenMeteoClient().fetchRaw(baseParams);

    expect(jest.getTimerCount()).toBe(0);
  });

  it("clasifica JSON malformado como UNKNOWN_ERROR", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => {
        throw new Error("Invalid JSON");
      },
    });

    const result = (await new OpenMeteoClient().fetchRaw(
      baseParams,
    )) as FetchError;

    expect(result.errorType).toBe(ErrorType.UNKNOWN_ERROR);
  });
});
