import { WeatherData } from "../types/apiTypes";

const SECONDS_PER_HOUR = 3600;

interface DstResponseOptions {
  latitude: number;
  longitude: number;
  timezone: string;
  utcOffsetSeconds: number;
  startIso: string;
  hours: number;
}

function buildDstResponse({
  latitude,
  longitude,
  timezone,
  utcOffsetSeconds,
  startIso,
  hours,
}: DstResponseOptions): WeatherData {
  const startEpochSeconds = Date.parse(startIso) / 1000;
  const time = Array.from(
    { length: hours },
    (_, index) => startEpochSeconds + index * SECONDS_PER_HOUR,
  );

  return {
    latitude,
    longitude,
    timezone,
    utc_offset_seconds: utcOffsetSeconds,
    elevation: 34,
    hourly_units: {
      time: "unixtime",
      temperature_2m: "°C",
      weather_code: "wmo code",
    },
    hourly: {
      time,
      temperature_2m: time.map((_, index) =>
        Number((10 + (index % 12) * 0.5).toFixed(1)),
      ),
      weather_code: time.map(() => 0),
    },
  };
}

/**
 * Europe/Berlin cruza el fin del horario de verano el 2026-10-25 a las
 * 01:00Z (03:00 CEST → 02:00 CET). La respuesta cubre 36 horas y usa el
 * offset fijo que Open-Meteo resuelve al momento del request (CET, +01:00).
 */
export const berlinDstResponse = buildDstResponse({
  latitude: 52.52,
  longitude: 13.41,
  timezone: "Europe/Berlin",
  utcOffsetSeconds: 3600,
  startIso: "2026-10-24T20:00:00Z",
  hours: 36,
});

/**
 * Pacific/Auckland cruza el inicio del horario de verano el 2026-09-26 a las
 * 14:00Z (02:00 NZST → 03:00 NZDT). La respuesta cubre 12 horas y usa el
 * offset fijo que Open-Meteo resuelve al momento del request (NZDT, +13:00).
 */
export const aucklandDstResponse = buildDstResponse({
  latitude: -36.85,
  longitude: 174.76,
  timezone: "Pacific/Auckland",
  utcOffsetSeconds: 46800,
  startIso: "2026-09-26T10:00:00Z",
  hours: 12,
});
