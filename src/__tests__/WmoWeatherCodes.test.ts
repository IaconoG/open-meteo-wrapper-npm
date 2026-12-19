import { WeatherDescriptions } from "../types/weatherTypes";
import { WMO_WEATHER_CODES } from "../utils/constants";

describe("WMO_WEATHER_CODES", () => {
  it("mapea las tormentas con granizo y la tormenta fuerte", () => {
    expect(WMO_WEATHER_CODES[96]).toBe(WeatherDescriptions.thunderstorm_hail);
    expect(WMO_WEATHER_CODES[97]).toBe(WeatherDescriptions.thunderstorm_heavy);
    expect(WMO_WEATHER_CODES[99]).toBe(
      WeatherDescriptions.thunderstorm_heavy_hail,
    );
  });

  it("cubre todas las descripciones WMO declaradas", () => {
    const mappedDescriptions = new Set(Object.values(WMO_WEATHER_CODES));

    for (const description of Object.values(WeatherDescriptions)) {
      expect(mappedDescriptions.has(description)).toBe(true);
    }
  });
});
