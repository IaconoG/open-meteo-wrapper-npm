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
