import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { OpenMeteoClient } from "../services/api/OpenMeteoClient";
import {
  ErrorType,
  FetchError,
  FetchWeatherProps,
  MessageType,
  Minutely15Params,
  WeatherQueryMode,
} from "../types/weatherTypes";
import fullHourlyResponse from "../__tests-utils__/fullHourlyResponse";

const server = setupServer();

async function fetchUrl(params: FetchWeatherProps): Promise<URL> {
  let requestedUrl: URL | undefined;

  server.use(
    http.get("https://api.open-meteo.com/v1/forecast", ({ request }) => {
      requestedUrl = new URL(request.url);
      return HttpResponse.json(fullHourlyResponse);
    }),
  );

  const result = await new OpenMeteoClient().fetchRaw(params);
  expect(result).not.toHaveProperty("error");
  expect(requestedUrl).toBeDefined();
  return requestedUrl as URL;
}

describe("OpenMeteoClient - parámetros de consulta", () => {
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  afterEach(() => {
    server.resetHandlers();
    jest.restoreAllMocks();
  });
  afterAll(() => server.close());

  it("usa timezone auto por defecto cuando no se especifica", async () => {
    const url = await fetchUrl({
      latitude: 10,
      longitude: 20,
    });

    expect(url.searchParams.get("timezone")).toBe("auto");
  });

  it("serializa los parámetros nuevos de forecast_length", async () => {
    const url = await fetchUrl({
      latitude: 10,
      longitude: 20,
      timezone: "UTC",
      minutely_15: [
        Minutely15Params.Temperature,
        Minutely15Params.Precipitation,
      ],
      past_days: 2,
      forecast_days: 5,
      past_hours: 12,
      forecast_hours: 36,
      past_minutely_15: 1,
      forecast_minutely_15: 2,
      models: ["ecmwf_ifs025", "icon_seamless"],
      cell_selection: "sea",
      elevation: 120.5,
      temperature_unit: "fahrenheit",
      wind_speed_unit: "ms",
      precipitation_unit: "inch",
    });

    expect(url.searchParams.get("timezone")).toBe("UTC");
    expect(url.searchParams.get("timeformat")).toBe("unixtime");
    expect(url.searchParams.get("minutely_15")).toBe(
      "temperature_2m,precipitation",
    );
    expect(url.searchParams.get("past_days")).toBe("2");
    expect(url.searchParams.get("forecast_days")).toBe("5");
    expect(url.searchParams.get("past_hours")).toBe("12");
    expect(url.searchParams.get("forecast_hours")).toBe("36");
    expect(url.searchParams.get("past_minutely_15")).toBe("1");
    expect(url.searchParams.get("forecast_minutely_15")).toBe("2");
    expect(url.searchParams.get("current")).toBeNull();
    expect(url.searchParams.get("models")).toBe("ecmwf_ifs025,icon_seamless");
    expect(url.searchParams.get("cell_selection")).toBe("sea");
    expect(url.searchParams.get("elevation")).toBe("120.5");
    expect(url.searchParams.get("temperature_unit")).toBe("fahrenheit");
    expect(url.searchParams.get("wind_speed_unit")).toBe("ms");
    expect(url.searchParams.get("precipitation_unit")).toBe("inch");
  });

  it("serializa los parámetros nuevos de time_interval", async () => {
    const url = await fetchUrl({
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
      models: ["gfs_seamless"],
    });

    expect(url.searchParams.get("timeformat")).toBe("unixtime");
    expect(url.searchParams.get("start_date")).toBe("2026-12-18");
    expect(url.searchParams.get("end_date")).toBe("2026-12-19");
    expect(url.searchParams.get("start_hour")).toBe("2026-12-18T06:00");
    expect(url.searchParams.get("end_hour")).toBe("2026-12-18T18:00");
    expect(url.searchParams.get("minutely_15")).toBe("temperature_2m");
    expect(url.searchParams.get("start_minutely_15")).toBe("2026-12-18T06:15");
    expect(url.searchParams.get("end_minutely_15")).toBe("2026-12-18T18:45");
    expect(url.searchParams.get("models")).toBe("gfs_seamless");
    expect(url.searchParams.get("past_days")).toBeNull();
    expect(url.searchParams.get("forecast_days")).toBeNull();
    expect(url.searchParams.get("past_hours")).toBeNull();
    expect(url.searchParams.get("forecast_hours")).toBeNull();
    expect(url.searchParams.get("past_minutely_15")).toBeNull();
    expect(url.searchParams.get("forecast_minutely_15")).toBeNull();
  });

  it("ignora parámetros de time_interval en modo forecast_length", async () => {
    const url = await fetchUrl({
      latitude: 10,
      longitude: 20,
      timezone: "UTC",
      mode: WeatherQueryMode.ForecastLength,
      past_days: 2,
      forecast_days: 3,
      start_date: "2026-12-18",
      end_date: "2026-12-19",
      start_hour: "2026-12-18T06:00",
      end_hour: "2026-12-18T18:00",
      start_minutely_15: "2026-12-18T06:15",
      end_minutely_15: "2026-12-18T18:45",
    } as unknown as FetchWeatherProps);

    expect(url.searchParams.get("past_days")).toBe("2");
    expect(url.searchParams.get("forecast_days")).toBe("3");
    expect(url.searchParams.get("start_date")).toBeNull();
    expect(url.searchParams.get("end_date")).toBeNull();
    expect(url.searchParams.get("start_hour")).toBeNull();
    expect(url.searchParams.get("end_hour")).toBeNull();
    expect(url.searchParams.get("start_minutely_15")).toBeNull();
    expect(url.searchParams.get("end_minutely_15")).toBeNull();
  });

  it("ignora parámetros de forecast_length en modo time_interval", async () => {
    const url = await fetchUrl({
      latitude: 10,
      longitude: 20,
      timezone: "UTC",
      mode: WeatherQueryMode.TimeInterval,
      start_date: "2026-12-18",
      end_date: "2026-12-19",
      past_days: 2,
      forecast_days: 3,
      past_hours: 6,
      forecast_hours: 12,
      past_minutely_15: 1,
      forecast_minutely_15: 2,
    } as unknown as FetchWeatherProps);

    expect(url.searchParams.get("start_date")).toBe("2026-12-18");
    expect(url.searchParams.get("end_date")).toBe("2026-12-19");
    expect(url.searchParams.get("past_days")).toBeNull();
    expect(url.searchParams.get("forecast_days")).toBeNull();
    expect(url.searchParams.get("past_hours")).toBeNull();
    expect(url.searchParams.get("forecast_hours")).toBeNull();
    expect(url.searchParams.get("past_minutely_15")).toBeNull();
    expect(url.searchParams.get("forecast_minutely_15")).toBeNull();
  });

  it("acepta los límites válidos de past_days y forecast_days", async () => {
    const url = await fetchUrl({
      latitude: 10,
      longitude: 20,
      timezone: "UTC",
      past_days: 92,
      forecast_days: 16,
    });

    expect(url.searchParams.get("past_days")).toBe("92");
    expect(url.searchParams.get("forecast_days")).toBe("16");
  });

  it.each([
    ["mode inválido", { mode: "hourly" as unknown as WeatherQueryMode }],
    ["past_days menor que 0", { past_days: -1 }],
    ["past_days mayor que 92", { past_days: 93 }],
    ["past_days no entero", { past_days: 1.5 }],
    ["forecast_days menor que 0", { forecast_days: -1 }],
    ["forecast_days mayor que 16", { forecast_days: 17 }],
    ["forecast_days no entero", { forecast_days: 7.5 }],
    ["forecast_hours en 0", { forecast_hours: 0 }],
    ["past_hours negativo", { past_hours: -2 }],
    ["past_hours mayor que 2208", { past_hours: 2209 }],
    ["forecast_hours mayor que 384", { forecast_hours: 385 }],
    ["forecast_minutely_15 no entero", { forecast_minutely_15: 1.5 }],
    ["past_minutely_15 negativo", { past_minutely_15: -1 }],
    ["past_minutely_15 mayor que 8832", { past_minutely_15: 8833 }],
    ["forecast_minutely_15 mayor que 1536", { forecast_minutely_15: 1537 }],
    ["minutely_15 no es arreglo", { minutely_15: "temperature_2m" }],
    ["minutely_15 variable inválida", { minutely_15: ["temperature_99"] }],
    ["past_minutely_15 sin minutely_15", { past_minutely_15: 1 }],
    [
      "cell_selection inválido",
      { cell_selection: "ocean" as unknown as "land" },
    ],
    [
      "temperature_unit inválido",
      { temperature_unit: "kelvin" as unknown as "celsius" },
    ],
    [
      "wind_speed_unit inválido",
      { wind_speed_unit: "knots" as unknown as "kmh" },
    ],
    [
      "precipitation_unit inválido",
      { precipitation_unit: "cm" as unknown as "mm" },
    ],
    ["models vacío", { models: [] }],
    ["elevation no finito", { elevation: Number.NaN }],
  ])("rechaza %s sin llamar a la API", async (_label, overrides) => {
    const fetchSpy = jest.spyOn(globalThis, "fetch");
    const params = {
      latitude: 10,
      longitude: 20,
      timezone: "UTC",
      ...overrides,
    } as FetchWeatherProps;

    const result = await new OpenMeteoClient().fetchRaw(params);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      status: 400,
      type: MessageType.WARNING,
      errorType: ErrorType.API_ERROR,
    });
    expect((result as FetchError).info).toBeTruthy();
  });

  it.each([
    ["start_date ausente", { start_date: undefined }],
    ["end_date ausente", { end_date: undefined }],
    ["start_date con formato inválido", { start_date: "18-12-2026" }],
    ["start_date con fecha inexistente", { start_date: "2026-02-30" }],
    ["end_date con fecha inexistente", { end_date: "2026-13-01" }],
    [
      "start_date posterior a end_date",
      { start_date: "2026-12-20", end_date: "2026-12-19" },
    ],
    ["start_hour inválida", { start_hour: "2026-12-18 06:00" }],
    ["end_hour inválida", { end_hour: "2026-12-18T25:00" }],
    [
      "start_hour fuera del rango de fechas",
      { start_hour: "2026-12-17T23:00" },
    ],
    ["end_hour fuera del rango de fechas", { end_hour: "2026-12-20T00:00" }],
    [
      "start_hour posterior a end_hour",
      {
        start_hour: "2026-12-18T18:00",
        end_hour: "2026-12-18T06:00",
      },
    ],
    ["start_minutely_15 inválida", { start_minutely_15: "2026-12-18T06:00Z" }],
    [
      "start_minutely_15 fuera del rango de fechas",
      {
        minutely_15: ["temperature_2m"],
        start_minutely_15: "2026-12-17T23:45",
      },
    ],
    [
      "end_minutely_15 fuera del rango de fechas",
      {
        minutely_15: ["temperature_2m"],
        end_minutely_15: "2026-12-20T00:00",
      },
    ],
    [
      "start_minutely_15 posterior a end_minutely_15",
      {
        minutely_15: ["temperature_2m"],
        start_minutely_15: "2026-12-18T18:00",
        end_minutely_15: "2026-12-18T06:00",
      },
    ],
    [
      "start_minutely_15 sin minutely_15",
      {
        start_minutely_15: "2026-12-18T06:00",
        end_minutely_15: "2026-12-18T18:00",
      },
    ],
  ])(
    "rechaza %s en time_interval sin llamar a la API",
    async (_label, overrides) => {
      const fetchSpy = jest.spyOn(globalThis, "fetch");
      const params = {
        latitude: 10,
        longitude: 20,
        timezone: "UTC",
        mode: WeatherQueryMode.TimeInterval,
        start_date: "2026-12-18",
        end_date: "2026-12-19",
        ...overrides,
      } as unknown as FetchWeatherProps;

      const result = await new OpenMeteoClient().fetchRaw(params);

      expect(fetchSpy).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: 400,
        type: MessageType.WARNING,
        errorType: ErrorType.API_ERROR,
      });
      expect((result as FetchError).info).toBeTruthy();
    },
  );
});
