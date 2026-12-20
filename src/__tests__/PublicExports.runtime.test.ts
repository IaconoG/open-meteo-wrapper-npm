import * as weatherApi from "../index";
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
  Minutely15Params,
  UvRiskLevels,
  WeatherDescriptions,
} from "../types/weatherTypes";

describe("exports runtime del entrypoint", () => {
  it("expone los enums como valores utilizables", () => {
    expect(weatherApi.UvRiskLevels.HIGH).toBe("Alto");
    expect(weatherApi.WeatherDescriptions.clear_sky).toBe("Cielo despejado");
    expect(weatherApi.HourlyParams.Temperature).toBe("temperature_2m");
    expect(weatherApi.DailyParams.TemperatureMax).toBe("temperature_2m_max");
    expect(weatherApi.CurrentParams.Temperature).toBe("temperature_2m");
    expect(weatherApi.Minutely15Params.Temperature).toBe("temperature_2m");
    expect(weatherApi.WeatherQueryMode.TimeInterval).toBe("time_interval");
    expect(weatherApi.MessageType.WARNING).toBe("warning");
    expect(weatherApi.ErrorType.API_ERROR).toBe("api_error");
  });

  it("expone el guard de errores y los selectores puros en runtime", () => {
    for (const name of [
      "isFetchError",
      "selectDayView",
      "selectCurrent",
      "selectPast",
      "selectFuture",
      "getCurrentSeriesPoint",
      "getSeriesPoint",
      "getSeriesLocalDays",
      "getLocalDayKey",
      "getResolutionIntervalSeconds",
      "getWindAt",
    ] as const) {
      expect(typeof weatherApi[name]).toBe("function");
    }

    expect(
      weatherApi.isFetchError({
        error: "Error",
        type: "warning",
        errorType: "api_error",
      }),
    ).toBe(true);
    expect(weatherApi.isFetchError({ latitude: 10, longitude: 20 })).toBe(
      false,
    );
  });

  it("mantiene los valores esperados en los enums UV, WMO y minutely_15", () => {
    expect(UvRiskLevels.MODERATE).toBe("Moderado");
    expect(UvRiskLevels.UNKNOWN).toBe("Desconocido");
    expect(WeatherDescriptions.thunderstorm).toBe("Tormenta");
    expect(HourlyParams.WindSpeed).toBe("wind_speed_10m");
    expect(CurrentParams.RelativeHumidity).toBe("relative_humidity_2m");
    expect(Minutely15Params.PrecipitationProbability).toBe(
      "precipitation_probability",
    );
    expect(Minutely15Params.WindGusts).toBe("wind_gusts_10m");
    expect(DailyParams.DaylightDuration).toBe("daylight_duration");
  });
});
