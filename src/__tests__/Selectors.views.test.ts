import {
  CurrentWeather,
  HourlyValues,
  Minutely15Values,
  TimeSeries,
  WeatherResponse,
} from "../types/weatherTypes";
import {
  getLocalDayKey,
  selectCurrent,
  selectDayView,
  selectFuture,
  selectPast,
} from "../utils/selectors";
import { buildWeatherResponse } from "../__tests-utils__/weatherResponseBuilder";

const epochSeconds = (iso: string): number => Date.parse(iso) / 1000;
const offsetSeconds = -10800;

const hourlySeries: TimeSeries<HourlyValues> = {
  resolution: "hourly",
  intervalSeconds: 3600,
  time: [
    epochSeconds("2026-12-18T02:00:00Z"),
    epochSeconds("2026-12-18T03:00:00Z"),
    epochSeconds("2026-12-18T04:00:00Z"),
    epochSeconds("2026-12-19T02:00:00Z"),
    epochSeconds("2026-12-19T03:00:00Z"),
  ],
  values: {
    temperature_2m: [16, 17, 18, 19, 20],
    weather_code: [0, 0, 1, 2, 3],
  },
  units: {
    temperature_2m: "°C",
    weather_code: "wmo code",
  },
};

describe("selectores de vistas derivadas", () => {
  describe("selectDayView", () => {
    const expectedDayView = {
      resolution: "hourly",
      intervalSeconds: 3600,
      time: [
        epochSeconds("2026-12-18T03:00:00Z"),
        epochSeconds("2026-12-18T04:00:00Z"),
        epochSeconds("2026-12-19T02:00:00Z"),
      ],
      values: {
        temperature_2m: [17, 18, 19],
        weather_code: [0, 1, 2],
      },
      units: {
        temperature_2m: "°C",
        weather_code: "wmo code",
      },
      dayKey: getLocalDayKey(
        epochSeconds("2026-12-18T03:00:00Z"),
        offsetSeconds,
      ),
      startEpochSeconds: epochSeconds("2026-12-18T03:00:00Z"),
      endEpochSeconds: epochSeconds("2026-12-19T03:00:00Z"),
    };

    it("recorta la serie por dayKey local", () => {
      expect(
        selectDayView(hourlySeries, expectedDayView.dayKey, offsetSeconds),
      ).toEqual(expectedDayView);
    });

    it("acepta Date y fecha local YYYY-MM-DD", () => {
      expect(
        selectDayView(
          hourlySeries,
          new Date("2026-12-18T15:00:00Z"),
          offsetSeconds,
        ),
      ).toEqual(expectedDayView);
      expect(selectDayView(hourlySeries, "2026-12-18", offsetSeconds)).toEqual(
        expectedDayView,
      );
    });

    it("conserva null en huecos y no inventa variables", () => {
      const sparse: TimeSeries<HourlyValues> = {
        resolution: "hourly",
        intervalSeconds: 3600,
        time: hourlySeries.time,
        values: {
          temperature_2m: [17, 18],
        },
        units: {
          temperature_2m: "°C",
          weather_code: "wmo code",
        },
      };

      const view = selectDayView(sparse, expectedDayView.dayKey, offsetSeconds);

      expect(view?.values).toEqual({
        temperature_2m: [18, null, null],
      });
      expect(view?.units).toEqual({
        temperature_2m: "°C",
      });
    });

    it("devuelve null para un día ausente o una fecha inválida", () => {
      expect(
        selectDayView(hourlySeries, "2026-12-25", offsetSeconds),
      ).toBeNull();
      expect(
        selectDayView(hourlySeries, "2026-02-30", offsetSeconds),
      ).toBeNull();
      expect(
        selectDayView(hourlySeries, new Date(Number.NaN), offsetSeconds),
      ).toBeNull();
    });
  });

  it("selectPast y selectFuture excluyen el bucket actual", () => {
    const nowMs = Date.parse("2026-12-19T02:30:00Z");

    const past = selectPast(hourlySeries, nowMs, offsetSeconds);
    expect(past.time).toEqual([
      epochSeconds("2026-12-18T02:00:00Z"),
      epochSeconds("2026-12-18T03:00:00Z"),
      epochSeconds("2026-12-18T04:00:00Z"),
    ]);
    expect(past.values.temperature_2m).toEqual([16, 17, 18]);
    expect(past.units).toEqual({
      temperature_2m: "°C",
      weather_code: "wmo code",
    });

    const future = selectFuture(hourlySeries, nowMs, offsetSeconds);
    expect(future.time).toEqual([epochSeconds("2026-12-19T03:00:00Z")]);
    expect(future.values.temperature_2m).toEqual([20]);
  });

  it("selectPast y selectFuture cortan por instante si el ahora cae en un hueco de la serie", () => {
    const nowMs = Date.parse("2026-12-18T05:30:00Z");
    const past = selectPast(hourlySeries, nowMs, offsetSeconds);
    const future = selectFuture(hourlySeries, nowMs, offsetSeconds);

    expect(past.time).toEqual([
      epochSeconds("2026-12-18T02:00:00Z"),
      epochSeconds("2026-12-18T03:00:00Z"),
      epochSeconds("2026-12-18T04:00:00Z"),
    ]);
    expect(future.time).toEqual([
      epochSeconds("2026-12-19T02:00:00Z"),
      epochSeconds("2026-12-19T03:00:00Z"),
    ]);
  });

  describe("selectCurrent", () => {
    const nowMs = Date.parse("2026-12-18T04:30:00Z");
    const current: CurrentWeather = {
      time: epochSeconds("2026-12-18T04:15:00Z"),
      intervalSeconds: 900,
      temperature_2m: 21,
    };

    it("prefiere el bloque current de la respuesta", () => {
      const response = buildWeatherResponse({
        current,
        hourly: hourlySeries,
      });

      expect(selectCurrent(response, nowMs)).toEqual(current);
    });

    it("cae al punto horario o 15-minutal cuando no hay current", () => {
      expect(
        selectCurrent(buildWeatherResponse({ hourly: hourlySeries }), nowMs),
      ).toEqual({
        time: epochSeconds("2026-12-18T04:00:00Z"),
        values: {
          temperature_2m: 18,
          weather_code: 1,
        },
      });

      const minutely: TimeSeries<Minutely15Values> = {
        resolution: "minutely_15",
        intervalSeconds: 900,
        time: [epochSeconds("2026-12-18T04:30:00Z")],
        values: { temperature_2m: [21] },
        units: { temperature_2m: "°C" },
      };
      const response: WeatherResponse = buildWeatherResponse({
        minutely15: minutely,
      });

      expect(selectCurrent(response, nowMs)).toEqual({
        time: epochSeconds("2026-12-18T04:30:00Z"),
        values: { temperature_2m: 21 },
      });
    });

    it("acepta una serie directamente y devuelve null sin datos", () => {
      expect(selectCurrent(hourlySeries, nowMs, offsetSeconds)).toEqual({
        time: epochSeconds("2026-12-18T04:00:00Z"),
        values: {
          temperature_2m: 18,
          weather_code: 1,
        },
      });
      expect(selectCurrent(buildWeatherResponse(), nowMs)).toBeNull();
    });
  });
});
