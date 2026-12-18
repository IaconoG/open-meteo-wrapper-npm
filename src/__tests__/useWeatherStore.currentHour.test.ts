import { useWeatherStore } from "../store/useWeatherStore";
import { HourlyWeatherData, StructureWeatherData } from "../types/weatherTypes";

function hourlyAt(iso: string, temperature: number): HourlyWeatherData {
  return {
    hour: { value: new Date(iso), unit: "iso8601" },
    temperature: { value: temperature, unit: "ºC" },
  };
}

function weatherAt(
  hourly: HourlyWeatherData[] | undefined,
  overrides: Partial<StructureWeatherData> = {},
): StructureWeatherData {
  return {
    latitude: -34.6,
    longitude: -58.4,
    timezone: "America/Argentina/Buenos_Aires",
    utcOffsetSeconds: -10800,
    currentDay: { hourly },
    pastDay: [],
    forecast: [],
    ...overrides,
  };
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
    const target = hourlyAt("2026-12-18T04:00:00.000Z", 21);
    useWeatherStore.setState({
      data: weatherAt([
        hourlyAt("2026-12-18T03:00:00.000Z", 20),
        target,
        hourlyAt("2026-12-18T05:00:00.000Z", 22),
      ]),
    });

    expect(useWeatherStore.getState().getCurrentHourWeather()).toEqual(target);
  });

  it("soporta offsets con fracción de hora", () => {
    const target = hourlyAt("2026-12-18T04:30:00.000Z", 30);
    useWeatherStore.setState({
      data: weatherAt([hourlyAt("2026-12-18T03:30:00.000Z", 29), target], {
        timezone: "Asia/Kolkata",
        utcOffsetSeconds: 19800,
      }),
    });

    expect(useWeatherStore.getState().getCurrentHourWeather()).toEqual(target);
  });

  it("no confunde la misma hora local de otro día", () => {
    useWeatherStore.setState({
      data: weatherAt([hourlyAt("2026-12-17T04:00:00.000Z", 18)]),
    });

    expect(useWeatherStore.getState().getCurrentHourWeather()).toBeNull();
  });

  it("usa la zona horaria de los datos si falta utcOffsetSeconds", () => {
    const target = hourlyAt("2026-12-18T04:00:00.000Z", 21);
    useWeatherStore.setState({
      data: weatherAt(
        [
          hourlyAt("2026-12-18T03:00:00.000Z", 20),
          target,
          hourlyAt("2026-12-18T05:00:00.000Z", 22),
        ],
        { utcOffsetSeconds: undefined },
      ),
    });

    expect(useWeatherStore.getState().getCurrentHourWeather()).toEqual(target);
  });

  it("respeta el horario de verano en el fallback por zona horaria", () => {
    jest.setSystemTime(new Date("2026-07-01T12:30:00.000Z"));
    const target = hourlyAt("2026-07-01T12:00:00.000Z", 28);
    useWeatherStore.setState({
      data: weatherAt([hourlyAt("2026-07-01T11:00:00.000Z", 27), target], {
        timezone: "America/New_York",
        utcOffsetSeconds: undefined,
      }),
    });

    expect(useWeatherStore.getState().getCurrentHourWeather()).toEqual(target);
  });

  it("devuelve null cuando no hay datos, horas o coincidencia", () => {
    expect(useWeatherStore.getState().getCurrentHourWeather()).toBeNull();

    useWeatherStore.setState({ data: weatherAt(undefined) });
    expect(useWeatherStore.getState().getCurrentHourWeather()).toBeNull();

    useWeatherStore.setState({
      data: weatherAt([hourlyAt("2026-12-18T04:00:00.000Z", 21)]),
    });
    jest.setSystemTime(new Date("2026-12-18T04:30:00.000Z"));
    const noMatch = weatherAt([hourlyAt("2026-12-18T06:00:00.000Z", 23)]);
    useWeatherStore.setState({ data: noMatch });
    expect(useWeatherStore.getState().getCurrentHourWeather()).toBeNull();

    useWeatherStore.setState({
      data: weatherAt([
        {
          temperature: { value: 20, unit: "ºC" },
        },
      ]),
    });
    expect(useWeatherStore.getState().getCurrentHourWeather()).toBeNull();
  });
});
