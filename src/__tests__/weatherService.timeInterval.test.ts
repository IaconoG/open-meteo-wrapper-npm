import { fetchWeather } from "../services/weatherService";
import { isFetchError } from "../utils/guards";
import {
  FetchWeatherProps,
  HourlyParams,
  WeatherQueryMode,
  WeatherResponse,
} from "../types/weatherTypes";
import { berlinDstResponse } from "../__tests-utils__/dstResponses";
import { getLocalDayKey, selectFuture, selectPast } from "../utils/selectors";

global.fetch = jest.fn();

const epochSeconds = (iso: string): number => Date.parse(iso) / 1000;

describe("weatherService - time_interval", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("consulta un intervalo que cruza el día local actual y separa pasado y futuro", async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => berlinDstResponse,
    });

    const params: FetchWeatherProps = {
      latitude: berlinDstResponse.latitude,
      longitude: berlinDstResponse.longitude,
      mode: WeatherQueryMode.TimeInterval,
      start_date: "2026-10-24",
      end_date: "2026-10-26",
      timezone: "Europe/Berlin",
      hourly: [HourlyParams.Temperature],
      daily: [],
    };

    const result = await fetchWeather(params);
    if (isFetchError(result)) {
      throw new Error(result.error);
    }

    const url = new URL((global.fetch as jest.Mock).mock.calls[0][0]);
    expect(url.searchParams.get("start_date")).toBe("2026-10-24");
    expect(url.searchParams.get("end_date")).toBe("2026-10-26");
    expect(url.searchParams.get("timezone")).toBe("Europe/Berlin");
    expect(url.searchParams.get("hourly")).toBe("temperature_2m");
    expect(url.searchParams.get("daily")).toBeNull();
    expect(url.searchParams.get("past_days")).toBeNull();
    expect(url.searchParams.get("forecast_days")).toBeNull();

    const response: WeatherResponse = result;
    const hourly = response.hourly!;
    expect(response.utcOffsetSeconds).toBe(3600);
    expect(hourly.time).toHaveLength(36);

    const nowMs = Date.parse("2026-10-25T12:00:00Z");
    const past = selectPast(hourly, nowMs, response.utcOffsetSeconds);
    const future = selectFuture(hourly, nowMs, response.utcOffsetSeconds);

    expect(past.time).toHaveLength(16);
    expect(past.time[0]).toBe(epochSeconds("2026-10-24T20:00:00Z"));
    expect(past.time[past.time.length - 1]).toBe(
      epochSeconds("2026-10-25T11:00:00Z"),
    );
    expect(future.time[0]).toBe(epochSeconds("2026-10-25T13:00:00Z"));
    expect(future.time[future.time.length - 1]).toBe(
      epochSeconds("2026-10-26T07:00:00Z"),
    );

    const pastDays = new Set(
      past.time.map((time) => getLocalDayKey(time, response.utcOffsetSeconds)),
    );
    const futureDays = new Set(
      future.time.map((time) =>
        getLocalDayKey(time, response.utcOffsetSeconds),
      ),
    );

    expect(pastDays.size).toBe(2);
    expect(futureDays.size).toBe(2);
  });
});
