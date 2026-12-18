import { WeatherData } from "../types/apiTypes";
import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import { buenosAiresUnixtimeResponse } from "../__tests-utils__/openMeteoBuenosAires";
import { buildHourlyResponse } from "../__tests-utils__/hourlyResponseBuilder";

describe("OpenMeteoAdapter - timestamps absolutos y día local", () => {
  const adapter = new OpenMeteoAdapter();

  it("interpreta epoch unixtime con utc_offset_seconds de Buenos Aires", () => {
    const result = adapter.adapt(buenosAiresUnixtimeResponse, 0, 0);

    expect(result.utcOffsetSeconds).toBe(-10800);
    expect(result.currentDay.day?.value.toISOString()).toBe(
      "2026-12-18T03:00:00.000Z",
    );
    expect(result.currentDay.hourly).toHaveLength(24);
    expect(result.currentDay.hourly?.[0].hour?.value.toISOString()).toBe(
      "2026-12-18T03:00:00.000Z",
    );
    expect(result.currentDay.hourly?.[0].temperature?.value).toBe(21.4);
    expect(result.currentDay.hourly?.[23].hour?.value.toISOString()).toBe(
      "2026-12-19T02:00:00.000Z",
    );
    expect(result.currentDay.hourly?.[23].temperature?.value).toBe(23.2);
    expect(result.currentDay.sunrise?.value.toISOString()).toBe(
      new Date(1797582964 * 1000).toISOString(),
    );
    expect(result.currentDay.daylightDuration?.value).toBeCloseTo(
      52093.65 / 3600,
    );
    expect(result.current?.time?.value.toISOString()).toBe(
      "2026-12-18T06:15:00.000Z",
    );
  });

  it("parsea wall-clock sin offset con el offset del request y no con el del runtime", () => {
    const raw: WeatherData = {
      latitude: -34.6,
      longitude: -58.4,
      timezone: "UTC",
      utc_offset_seconds: 0,
      hourly: {
        time: ["2026-12-18T00:00", "2026-12-18T01:00", "2026-12-18T02:00"],
        temperature_2m: [20.5, 20.1, 19.8],
      },
      daily: {
        time: ["2026-12-18"],
        temperature_2m_max: [30],
        temperature_2m_min: [20],
      },
      current: { time: "2026-12-18T04:15", temperature_2m: 21 },
    };

    const result = adapter.adapt(raw, 0, 0);

    expect(result.utcOffsetSeconds).toBe(0);
    expect(result.currentDay.hourly?.[0].hour?.value.toISOString()).toBe(
      "2026-12-18T00:00:00.000Z",
    );
    expect(result.currentDay.hourly?.[0].temperature?.value).toBe(20.5);
    expect(result.currentDay.hourly?.[1].temperature?.value).toBe(20.1);
    expect(result.currentDay.hourly?.[2].temperature?.value).toBe(19.8);
    expect(result.current?.time?.value.toISOString()).toBe(
      "2026-12-18T04:15:00.000Z",
    );
  });

  it("aplica offset positivo y agrupa por medianoche local", () => {
    const raw = buildHourlyResponse({
      days: 2,
      offsetSeconds: 3600,
      timezone: "Europe/Berlin",
    });

    const result = adapter.adapt(raw, 0, 1);

    expect(result.currentDay.day?.value.toISOString()).toBe(
      "2026-11-30T23:00:00.000Z",
    );
    expect(result.currentDay.hourly?.[0].hour?.value.toISOString()).toBe(
      "2026-11-30T23:00:00.000Z",
    );
    expect(result.currentDay.hourly?.[23].hour?.value.toISOString()).toBe(
      "2026-12-01T22:00:00.000Z",
    );
    expect(result.forecast[0].day?.value.toISOString()).toBe(
      "2026-12-01T23:00:00.000Z",
    );
  });

  it("respeta el offset fijo del request aunque la zona tenga DST", () => {
    const raw = buildHourlyResponse({
      days: 2,
      offsetSeconds: 3600,
      timezone: "Europe/Berlin",
      startDate: { year: 2026, month: 7, day: 1 },
    });

    const result = adapter.adapt(raw, 0, 1);

    expect(result.currentDay.day?.value.toISOString()).toBe(
      "2026-06-30T23:00:00.000Z",
    );
    expect(result.currentDay.hourly?.[0].hour?.value.toISOString()).toBe(
      "2026-06-30T23:00:00.000Z",
    );
    expect(result.currentDay.hourly?.[23].hour?.value.toISOString()).toBe(
      "2026-07-01T22:00:00.000Z",
    );
  });
});
