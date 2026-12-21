import { OpenMeteoClient } from "../services/api/OpenMeteoClient";
import { isFetchError } from "../utils/guards";
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
  Minutely15Params,
  WeatherQueryMode,
} from "../types/weatherTypes";

jest.setTimeout(30000);

const describeLive =
  process.env.CONTRACT_LIVE === "1" ? describe : describe.skip;

describeLive("Open-Meteo live contract", () => {
  it("acepta todos los valores de los enums de variables", async () => {
    const client = new OpenMeteoClient();
    const result = await client.fetchRaw({
      latitude: -34.6,
      longitude: -58.4,
      minutely_15: Object.values(Minutely15Params),
      hourly: Object.values(HourlyParams),
      daily: Object.values(DailyParams),
      current: Object.values(CurrentParams),
      timezone: "UTC",
      mode: WeatherQueryMode.ForecastLength,
      past_days: 0,
      forecast_days: 1,
    });

    if (isFetchError(result)) {
      throw new Error(result.info ?? result.error);
    }

    expect(isFetchError(result)).toBe(false);
  });
});
