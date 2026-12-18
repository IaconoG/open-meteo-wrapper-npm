---
name: test-msw
description: "Pattern for writing Jest tests with msw and fixtures from src/__tests-utils__, following the src/__tests__ structure."
---

# Tests with msw and fixtures

Use when adding or modifying tests that need to simulate HTTP against Open-Meteo.

## Project context

- Runner: Jest + ts-jest, `testEnvironment: "jest-fixed-jsdom"`.
- `@/` alias mapped to `<rootDir>/src/` in `jest.config.ts` and `tsconfig.json`.
- msw `^2.7.3` is in `devDependencies`. There is no global `setupFiles` in `jest.config.ts`: configure the msw server per test file (or in a helper under `src/__tests-utils__/`).
- Tests live in `src/__tests__/` named `<Subject>.<aspect>.test.ts` (e.g., `OpenMeteoClient.timeout.test.ts`, `OpenMeteoAdapter.current.test.ts`).
- Fixtures live in `src/__tests-utils__/`. `fullHourlyResponse.ts` provides a base `WeatherData`; extend it with spreads or add specific fixtures there.
- `AGENTS.md` rule: use fixtures from `src/__tests-utils__/` and msw to mock HTTP; do not hardcode large responses inside a test.
- Do not import anything from `deprecated/`. Do not edit `dist/`.

## msw v2 pattern

```ts
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { OpenMeteoClient } from "../services/api/OpenMeteoClient";
import fullHourlyResponse from "../__tests-utils__/fullHourlyResponse";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it("sends the current parameter and builds the URL", async () => {
  let requestedUrl: URL | undefined;

  server.use(
    http.get("https://api.open-meteo.com/v1/forecast", ({ request }) => {
      requestedUrl = new URL(request.url);
      return HttpResponse.json(fullHourlyResponse);
    }),
  );

  const client = new OpenMeteoClient();
  const result = await client.fetchRaw({
    latitude: 10,
    longitude: 20,
    hourly: [],
    daily: [],
    current: [],
    timezone: "UTC",
    past_days: 0,
    forecast_days: 0,
  });

  expect(requestedUrl?.searchParams.get("latitude")).toBe("10");
  expect(result).toMatchObject({ latitude: 10, longitude: 20 });
});
```

Key msw v2 points:

- Import `http` and `HttpResponse` from `"msw"` and `setupServer` from `"msw/node"`.
- Handlers use `http.get(url, resolver)` and `HttpResponse.json(body, { status })`; do not use the v1 API (`rest`, `res(ctx.json(...))`).
- `onUnhandledRequest: "error"` prevents accidental real network calls.
- Call `server.resetHandlers()` in `afterEach` to isolate tests and `server.close()` in `afterAll`.
- For HTTP errors: `return new HttpResponse(null, { status: 500 })` or `HttpResponse.json({}, { status: 400 })`.
- For timeouts: use `jest.useFakeTimers()` and a handler that never resolves or takes too long; restore timers in `afterEach`. Keep in mind the client uses `AbortController` + `setTimeout(REQUEST_TIMEOUT)`, so advance timers carefully and clean up in `finally`.
- The client uses global `fetch`; msw intercepts the native `fetch`. If a previous test replaced `global.fetch` with a mock, restore it before using msw.

## What to cover

- URL construction: `latitude`, `longitude`, `hourly`, `daily`, `current`, `timezone`.
- Modes: `forecast_length` (`past_days`, `forecast_days`) vs `time_interval` (`start_date`, `end_date`, without `past_days`/`forecast_days`).
- `current` omitted when the array is empty.
- Errors: 5xx, 4xx, 408, and network/timeout failures return `FetchError` with the correct `errorType`/`type`.
- Adapter: data normalization, units, missing hours, timezone, and optional `current`. For a pure adapter test, no msw is needed: pass a `WeatherData` fixture directly.

## Fixtures

- Create/update `WeatherData` objects in `src/__tests-utils__/` typed with `src/types/apiTypes.ts`.
- Derive from `fullHourlyResponse` with spread for targeted variations.
- Export a named export (and default if following the current style).
- Use descriptive scenario names (`fullHourlyResponse`, `currentOnlyResponse`, etc.).

## Running tests

```bash
npm test -- src/__tests__/OpenMeteoClient.test.ts
```

Before closing a code change, run the full verification:

```bash
npm run lint
npm test
npm run build
npm run format:check
```
