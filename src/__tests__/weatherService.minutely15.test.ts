import { fetchWeather } from "../services/weatherService";
import { isFetchError } from "../utils/guards";
import { Minutely15Params } from "../types/weatherTypes";
import {
  minutely15Response,
  MINUTELY_15_INTERVAL_SECONDS,
} from "../__tests-utils__/minutely15Response";

global.fetch = jest.fn();

describe("weatherService - respuesta con solo minutely_15", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("no inventa hourly, daily ni current cuando la API solo devuelve minutely_15", async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => minutely15Response,
    });

    const result = await fetchWeather({
      latitude: minutely15Response.latitude,
      longitude: minutely15Response.longitude,
      minutely_15: [
        Minutely15Params.Temperature,
        Minutely15Params.Precipitation,
      ],
      hourly: [],
      daily: [],
    });

    if (isFetchError(result)) {
      throw new Error(result.error);
    }

    const url = new URL((global.fetch as jest.Mock).mock.calls[0][0]);
    expect(url.searchParams.get("minutely_15")).toBe(
      "temperature_2m,precipitation",
    );
    expect(url.searchParams.get("hourly")).toBeNull();
    expect(url.searchParams.get("daily")).toBeNull();
    expect(url.searchParams.get("current")).toBeNull();

    expect(result).toEqual({
      latitude: minutely15Response.latitude,
      longitude: minutely15Response.longitude,
      timezone: minutely15Response.timezone,
      utcOffsetSeconds: minutely15Response.utc_offset_seconds,
      elevation: minutely15Response.elevation,
      minutely15: {
        resolution: "minutely_15",
        intervalSeconds: MINUTELY_15_INTERVAL_SECONDS,
        time: minutely15Response.minutely_15?.time,
        values: {
          temperature_2m: [20.3, null, 20.7, 21.1],
          precipitation: [0, 0.2, null, 0],
        },
        units: {
          temperature_2m: "°C",
          precipitation: "mm",
        },
      },
    });
  });
});
