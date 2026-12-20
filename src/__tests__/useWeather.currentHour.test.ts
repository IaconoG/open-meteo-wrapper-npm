import { act, renderHook } from "@testing-library/react";
import { useWeather } from "../hooks/useWeather";
import { useWeatherStore } from "../store/useWeatherStore";
import { WeatherResponse } from "../types/weatherTypes";
import {
  buildHourlySeries,
  buildWeatherPoint,
  buildWeatherResponse,
  HourlyPointInput,
} from "../__tests-utils__/weatherResponseBuilder";

const epochSeconds = (iso: string): number => Date.parse(iso) / 1000;

function weatherAt(
  hourlyEntries: HourlyPointInput[],
  overrides: Partial<WeatherResponse> = {},
): WeatherResponse {
  return buildWeatherResponse({
    hourly: buildHourlySeries(hourlyEntries),
    ...overrides,
  });
}

describe("useWeather - hora actual y selectores", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useWeatherStore.setState({
      data: null,
      loading: false,
      error: null,
      autoRefresh: false,
      fetchParams: null,
      lastFetchTime: null,
    });
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it("recalcula currentHour al cambiar de hora local", () => {
    jest.setSystemTime(new Date("2026-12-18T04:30:00.000Z"));
    const first = buildWeatherPoint(
      epochSeconds("2026-12-18T04:00:00.000Z"),
      20,
    );
    const second = buildWeatherPoint(
      epochSeconds("2026-12-18T05:00:00.000Z"),
      21,
    );
    useWeatherStore.setState({
      data: weatherAt([
        {
          epochSeconds: epochSeconds("2026-12-18T04:00:00.000Z"),
          temperature: 20,
        },
        {
          epochSeconds: epochSeconds("2026-12-18T05:00:00.000Z"),
          temperature: 21,
        },
      ]),
    });

    const { result } = renderHook(() => useWeather());
    expect(result.current.currentHour).toEqual(first);

    act(() => {
      jest.advanceTimersByTime(30 * 60 * 1000);
    });

    expect(result.current.currentHour).toEqual(second);
  });

  it("actualiza currentHour al cruzar la medianoche local", () => {
    jest.setSystemTime(new Date("2026-12-19T02:30:00.000Z"));
    const beforeMidnight = buildWeatherPoint(
      epochSeconds("2026-12-19T02:00:00.000Z"),
      18,
    );
    const afterMidnight = buildWeatherPoint(
      epochSeconds("2026-12-19T03:00:00.000Z"),
      17,
    );
    useWeatherStore.setState({
      data: weatherAt([
        {
          epochSeconds: epochSeconds("2026-12-19T02:00:00.000Z"),
          temperature: 18,
        },
        {
          epochSeconds: epochSeconds("2026-12-19T03:00:00.000Z"),
          temperature: 17,
        },
      ]),
    });

    const { result } = renderHook(() => useWeather());
    expect(result.current.currentHour).toEqual(beforeMidnight);

    act(() => {
      jest.advanceTimersByTime(30 * 60 * 1000);
    });

    expect(result.current.currentHour).toEqual(afterMidnight);
  });

  it("recalcula currentHour si cambia el offset de la zona horaria", () => {
    jest.setSystemTime(new Date("2026-12-18T04:30:00.000Z"));
    const utcEntry = {
      epochSeconds: epochSeconds("2026-12-18T04:00:00.000Z"),
      temperature: 20,
    };
    const indiaEntry = {
      epochSeconds: epochSeconds("2026-12-18T04:30:00.000Z"),
      temperature: 30,
    };
    useWeatherStore.setState({
      data: weatherAt([utcEntry, indiaEntry], {
        timezone: "UTC",
        utcOffsetSeconds: 0,
      }),
    });

    const { result } = renderHook(() => useWeather());
    expect(result.current.currentHour).toEqual(
      buildWeatherPoint(utcEntry.epochSeconds, utcEntry.temperature),
    );

    act(() => {
      useWeatherStore.setState({
        data: weatherAt([utcEntry, indiaEntry], {
          timezone: "Asia/Kolkata",
          utcOffsetSeconds: 19800,
        }),
      });
    });

    expect(result.current.currentHour).toEqual(
      buildWeatherPoint(indiaEntry.epochSeconds, indiaEntry.temperature),
    );
  });

  it("no re-renderiza cuando cambia estado no seleccionado del store", () => {
    jest.setSystemTime(new Date("2026-12-18T04:30:00.000Z"));
    let renders = 0;

    renderHook(() => {
      renders += 1;
      return useWeather();
    });

    const initialRenders = renders;

    act(() => {
      useWeatherStore.setState({ lastFetchTime: Date.now() });
    });
    expect(renders).toBe(initialRenders);

    act(() => {
      useWeatherStore.setState({ fetchParams: { latitude: 1, longitude: 2 } });
    });
    expect(renders).toBe(initialRenders);

    act(() => {
      useWeatherStore.setState({ loading: true });
    });
    expect(renders).toBe(initialRenders + 1);
  });

  it("expone el bloque current de la respuesta v2", () => {
    const current = {
      time: epochSeconds("2026-12-18T04:15:00.000Z"),
      intervalSeconds: 900,
      temperature_2m: 21,
    };
    useWeatherStore.setState({
      data: buildWeatherResponse({ current }),
    });

    const { result } = renderHook(() => useWeather());
    expect(result.current.current).toEqual(current);
  });

  it("recalcula currentHour cuando llegan datos con offset despues de montar", () => {
    jest.setSystemTime(new Date("2026-12-18T04:10:00.000Z"));
    const hourNine = {
      epochSeconds: epochSeconds("2026-12-18T03:30:00.000Z"),
      temperature: 9,
    };
    const hourTen = {
      epochSeconds: epochSeconds("2026-12-18T04:30:00.000Z"),
      temperature: 10,
    };

    const { result } = renderHook(() => useWeather());
    expect(result.current.currentHour).toBeNull();

    jest.setSystemTime(new Date("2026-12-18T04:55:00.000Z"));
    act(() => {
      useWeatherStore.setState({
        data: weatherAt([hourNine, hourTen], {
          timezone: "Asia/Kolkata",
          utcOffsetSeconds: 19800,
        }),
      });
    });

    expect(result.current.currentHour).toEqual(
      buildWeatherPoint(hourTen.epochSeconds, hourTen.temperature),
    );
  });

  it("el tick usa el offset de los datos para fracciones de hora", () => {
    jest.setSystemTime(new Date("2026-12-18T04:10:00.000Z"));
    const current = {
      epochSeconds: epochSeconds("2026-12-18T04:00:00.000Z"),
      temperature: 28,
    };
    const next = {
      epochSeconds: epochSeconds("2026-12-18T04:30:00.000Z"),
      temperature: 29,
    };
    useWeatherStore.setState({
      data: weatherAt([current, next], {
        timezone: "Asia/Kolkata",
        utcOffsetSeconds: 19800,
      }),
    });

    const { result } = renderHook(() => useWeather());
    expect(result.current.currentHour).toEqual(
      buildWeatherPoint(current.epochSeconds, current.temperature),
    );

    act(() => {
      jest.advanceTimersByTime(20 * 60 * 1000);
    });
    expect(result.current.currentHour).toEqual(
      buildWeatherPoint(next.epochSeconds, next.temperature),
    );
  });
});
