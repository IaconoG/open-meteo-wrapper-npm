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
  hourlyEntries: HourlyPointInput[] | undefined,
  overrides: Partial<WeatherResponse> = {},
): WeatherResponse {
  return buildWeatherResponse({
    ...(hourlyEntries ? { hourly: buildHourlySeries(hourlyEntries) } : {}),
    ...overrides,
  });
}

describe("useWeatherStore - getCurrentHourWeather", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-18T04:30:00.000Z"));
    useWeatherStore.setState({ data: null });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("selecciona la hora local actual usando utcOffsetSeconds", () => {
    const target = buildWeatherPoint(
      epochSeconds("2026-12-18T04:00:00.000Z"),
      21,
    );
    useWeatherStore.setState({
      data: weatherAt([
        {
          epochSeconds: epochSeconds("2026-12-18T03:00:00.000Z"),
          temperature: 20,
        },
        {
          epochSeconds: epochSeconds("2026-12-18T04:00:00.000Z"),
          temperature: 21,
        },
        {
          epochSeconds: epochSeconds("2026-12-18T05:00:00.000Z"),
          temperature: 22,
        },
      ]),
    });

    expect(useWeatherStore.getState().getCurrentHourWeather()).toEqual(target);
  });

  it("soporta offsets con fracción de hora", () => {
    const target = buildWeatherPoint(
      epochSeconds("2026-12-18T04:30:00.000Z"),
      30,
    );
    useWeatherStore.setState({
      data: weatherAt(
        [
          {
            epochSeconds: epochSeconds("2026-12-18T03:30:00.000Z"),
            temperature: 29,
          },
          {
            epochSeconds: epochSeconds("2026-12-18T04:30:00.000Z"),
            temperature: 30,
          },
        ],
        {
          timezone: "Asia/Kolkata",
          utcOffsetSeconds: 19800,
        },
      ),
    });

    expect(useWeatherStore.getState().getCurrentHourWeather()).toEqual(target);
  });

  it("no confunde la misma hora local de otro día", () => {
    useWeatherStore.setState({
      data: weatherAt([
        {
          epochSeconds: epochSeconds("2026-12-17T04:00:00.000Z"),
          temperature: 18,
        },
      ]),
    });

    expect(useWeatherStore.getState().getCurrentHourWeather()).toBeNull();
  });

  it("devuelve null cuando no hay datos, hourly o coincidencia", () => {
    expect(useWeatherStore.getState().getCurrentHourWeather()).toBeNull();

    useWeatherStore.setState({ data: weatherAt(undefined) });
    expect(useWeatherStore.getState().getCurrentHourWeather()).toBeNull();

    useWeatherStore.setState({
      data: weatherAt([
        {
          epochSeconds: epochSeconds("2026-12-18T06:00:00.000Z"),
          temperature: 23,
        },
      ]),
    });
    expect(useWeatherStore.getState().getCurrentHourWeather()).toBeNull();
  });
});
