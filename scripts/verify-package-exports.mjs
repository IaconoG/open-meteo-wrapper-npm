import { access } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import process from "node:process";

const rootDir = fileURLToPath(new URL("..", import.meta.url));
const esmPath = path.join(rootDir, "dist", "index.esm.js");
const cjsPath = path.join(rootDir, "dist", "index.cjs");

const runtimeExports = [
  "useWeather",
  "useWeatherStore",
  "fetchWeather",
  "DailyParams",
  "HourlyParams",
  "CurrentParams",
  "Minutely15Params",
  "WeatherQueryMode",
  "MessageType",
  "ErrorType",
  "UvRiskLevels",
  "WeatherDescriptions",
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
];

const expectedEnumValues = [
  ["DailyParams", "TemperatureMax", "temperature_2m_max"],
  ["HourlyParams", "Temperature", "temperature_2m"],
  ["CurrentParams", "Temperature", "temperature_2m"],
  ["Minutely15Params", "Temperature", "temperature_2m"],
  ["WeatherQueryMode", "TimeInterval", "time_interval"],
  ["MessageType", "WARNING", "warning"],
  ["ErrorType", "API_ERROR", "api_error"],
  ["UvRiskLevels", "HIGH", "Alto"],
  ["WeatherDescriptions", "clear_sky", "Cielo despejado"],
];

function assertRuntimeExports(label, module) {
  const missing = runtimeExports.filter((name) => module[name] === undefined);

  if (missing.length > 0) {
    throw new Error(`${label} no exporta en runtime: ${missing.join(", ")}.`);
  }

  for (const [enumName, key, expectedValue] of expectedEnumValues) {
    const actualValue = module[enumName]?.[key];
    if (actualValue !== expectedValue) {
      throw new Error(
        `${label}: ${enumName}.${key} es "${actualValue}" y se esperaba "${expectedValue}".`,
      );
    }
  }
}

async function main() {
  await access(esmPath);
  await access(cjsPath);

  const esmModule = await import(pathToFileURL(esmPath).href);
  const require = createRequire(import.meta.url);
  const cjsModule = require(cjsPath);

  assertRuntimeExports("dist/index.esm.js", esmModule);
  assertRuntimeExports("dist/index.cjs", cjsModule);

  console.log(
    "Exports runtime verificados en dist/index.esm.js y dist/index.cjs.",
  );
}

main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message
      : "No se pudieron verificar los exports.",
  );
  process.exitCode = 1;
});
