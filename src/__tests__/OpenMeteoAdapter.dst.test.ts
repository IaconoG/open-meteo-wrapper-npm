import { WeatherData } from "../types/apiTypes";
import { OpenMeteoAdapter } from "../services/adapters/OpenMeteoAdapter";
import { HourlyParams } from "../types/weatherTypes";
import {
  getCurrentSeriesPoint,
  getLocalDayKey,
  getSeriesLocalDays,
} from "../utils/selectors";
import {
  aucklandDstResponse,
  berlinDstResponse,
} from "../__tests-utils__/dstResponses";

const SECONDS_PER_HOUR = 3600;
const epochSeconds = (iso: string): number => Date.parse(iso) / 1000;

function localHour(epoch: number, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(epoch * 1000));
}

function localDate(epoch: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(epoch * 1000));

  const read = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${read("year")}-${read("month")}-${read("day")}`;
}

function adapt(raw: WeatherData) {
  return new OpenMeteoAdapter().adapt(raw, {
    latitude: raw.latitude,
    longitude: raw.longitude,
    hourly: [HourlyParams.Temperature],
  });
}

describe("OpenMeteoAdapter - cruce de horario de verano", () => {
  it("conserva los epoch absolutos de Europe/Berlin y repite la hora local 02:00", () => {
    const result = adapt(berlinDstResponse);
    const time = result.hourly?.time ?? [];

    expect(result.utcOffsetSeconds).toBe(3600);
    expect(time).toEqual(berlinDstResponse.hourly?.time);
    expect(result.hourly?.values.temperature_2m).toEqual(
      berlinDstResponse.hourly?.temperature_2m,
    );

    for (let index = 1; index < time.length; index++) {
      expect(time[index]).toBe(time[index - 1] + SECONDS_PER_HOUR);
    }

    const wallClock = time.map((epoch) => localHour(epoch, "Europe/Berlin"));
    const october25 = wallClock.slice(2, 27);
    expect(october25.filter((hour) => hour === "02:00")).toHaveLength(2);
    expect(wallClock[3]).toBe("01:00");
    expect(wallClock[4]).toBe("02:00");
    expect(wallClock[5]).toBe("02:00");
    expect(wallClock[6]).toBe("03:00");
  });

  it("conserva los epoch absolutos de Pacific/Auckland y omite la hora local 02:00", () => {
    const result = adapt(aucklandDstResponse);
    const time = result.hourly?.time ?? [];

    expect(result.utcOffsetSeconds).toBe(46800);
    expect(time).toEqual(aucklandDstResponse.hourly?.time);

    for (let index = 1; index < time.length; index++) {
      expect(time[index]).toBe(time[index - 1] + SECONDS_PER_HOUR);
    }

    const wallClock = time.map((epoch) => localHour(epoch, "Pacific/Auckland"));
    expect(wallClock).not.toContain("02:00");

    const oneAmIndex = wallClock.indexOf("01:00");
    expect(oneAmIndex).toBeGreaterThanOrEqual(0);
    expect(wallClock[oneAmIndex + 1]).toBe("03:00");
  });

  it("agrupa por día local con el offset fijo del request", () => {
    const berlin = adapt(berlinDstResponse);
    const berlinDays = getSeriesLocalDays(
      berlin.hourly!,
      berlin.utcOffsetSeconds,
    );

    expect(berlinDays.map((day) => day.indices)).toEqual([
      [0, 1, 2],
      Array.from({ length: 24 }, (_, index) => index + 3),
      Array.from({ length: 9 }, (_, index) => index + 27),
    ]);

    const berlinBoundary = berlin.hourly!.time[2];
    expect(localDate(berlinBoundary, "Europe/Berlin")).toBe("2026-10-25");
    expect(getLocalDayKey(berlinBoundary, berlin.utcOffsetSeconds)).toBe(
      getLocalDayKey(epochSeconds("2026-10-24T00:00:00Z"), 3600),
    );

    const auckland = adapt(aucklandDstResponse);
    const aucklandDays = getSeriesLocalDays(
      auckland.hourly!,
      auckland.utcOffsetSeconds,
    );

    expect(aucklandDays.map((day) => day.indices)).toEqual([
      [0],
      Array.from({ length: 11 }, (_, index) => index + 1),
    ]);

    const aucklandBoundary = auckland.hourly!.time[1];
    expect(localDate(aucklandBoundary, "Pacific/Auckland")).toBe("2026-09-26");
    expect(getLocalDayKey(aucklandBoundary, auckland.utcOffsetSeconds)).toBe(
      getLocalDayKey(epochSeconds("2026-09-27T00:00:00Z"), 46800),
    );
  });

  it("selecciona el bucket actual por instante absoluto durante la transición", () => {
    const berlin = adapt(berlinDstResponse);
    const point = getCurrentSeriesPoint(
      berlin.hourly!,
      Date.parse("2026-10-25T01:30:00Z"),
      berlin.utcOffsetSeconds,
    );

    expect(point?.time).toBe(epochSeconds("2026-10-25T01:00:00Z"));
    expect(localHour(point!.time, "Europe/Berlin")).toBe("02:00");
  });
});
