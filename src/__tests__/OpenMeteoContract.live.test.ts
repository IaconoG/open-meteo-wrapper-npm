import { OpenMeteoClient } from "../services/api/OpenMeteoClient";
import {
  CurrentParams,
  DailyParams,
  HourlyParams,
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
      hourly: Object.values(HourlyParams),
      daily: Object.values(DailyParams),
      current: Object.values(CurrentParams),
      timezone: "UTC",
      mode: WeatherQueryMode.ForecastLength,
      past_days: 0,
      forecast_days: 1,
    });

    expect(result).not.toHaveProperty("error");
  });
});
