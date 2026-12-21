# API Reference - Selectores puros

Los selectores viven en `src/utils/selectors.ts` y se exportan desde `@i-giann/open-meteo-wrapper`. No mutan el
store ni crean datos: recorren las series v2 (`TimeSeries<TValues>`) y conservan la alineación temporal. Un hueco
real se mantiene como `null`.

## `selectDayView`

```typescript
selectDayView<TValues>(
  series: TimeSeries<TValues>,
  day: LocalDayInput,
  offsetSeconds: number,
): LocalDaySeries<TValues> | null;
```

Recorta una serie al día local indicado usando el offset fijo `utcOffsetSeconds`. `LocalDayInput` acepta:

- `number`: `dayKey` local (días desde epoch, tal como lo devuelve `getLocalDayKey`).
- `Date`: se convierte al día local correspondiente usando `offsetSeconds`.
- `string`: fecha local `YYYY-MM-DD`.

El resultado es una `TimeSeries` con `time`, `values` y `units` recortados, más `dayKey`, `startEpochSeconds` y
`endEpochSeconds`. Devuelve `null` si el día no existe en la serie o la entrada es inválida.

## `selectCurrent`

```typescript
selectCurrent<TValues>(
  series: TimeSeries<TValues>,
  nowMs?: number,
  offsetSeconds?: number,
): WeatherPoint<TValues> | null;

selectCurrent(
  response: WeatherResponse,
  nowMs?: number,
): CurrentWeather | WeatherPoint<HourlyValues> | WeatherPoint<Minutely15Values> | null;
```

Con una `WeatherResponse` devuelve, en este orden, el bloque `current` si existe, el punto horario actual o el punto
15-minutal actual. Con una serie devuelve directamente el punto de la hora local actual. Si no hay coincidencia
devuelve `null`.

## `selectPast` y `selectFuture`

```typescript
selectPast<TValues>(
  series: TimeSeries<TValues>,
  nowMs: number,
  offsetSeconds: number,
): TimeSeries<TValues>;

selectFuture<TValues>(
  series: TimeSeries<TValues>,
  nowMs: number,
  offsetSeconds: number,
): TimeSeries<TValues>;
```

Devuelven vistas recortadas de la serie: `selectPast` incluye los puntos anteriores al bucket actual y
`selectFuture` los posteriores; ambos excluyen el bucket actual. Si el instante cae en un hueco de la serie, el corte
se hace comparando el epoch de cada punto contra `nowMs`.

## Selectores de bajo nivel

| Selector                                              | Descripción                                                               |
| ----------------------------------------------------- | ------------------------------------------------------------------------- |
| `getLocalDayKey(epochSeconds, offsetSeconds)`         | `dayKey` local del instante.                                              |
| `getSeriesLocalDays(series, offsetSeconds)`           | Días locales de la serie con `dayKey`, límites e índices.                 |
| `getSeriesDayIndices(series, offsetSeconds, dayKey)`  | Índices de la serie que pertenecen a un día local.                        |
| `getSeriesPoint(series, index)`                       | Punto `WeatherPoint` en un índice; `null` si no existe.                   |
| `getResolutionIntervalSeconds(resolution)`            | `900` para `minutely_15`, `3600` para `hourly`, `undefined` para `daily`. |
| `findSeriesIndexForNow(series, nowMs, offsetSeconds)` | Índice del bucket actual o `null`.                                        |
| `getCurrentSeriesPoint(series, nowMs, offsetSeconds)` | Punto del bucket actual o `null`.                                         |
| `getWindAt(series, index)`                            | `WindData` con solo las propiedades presentes; no fabrica `speed`.        |

## Tipos exportados

El entrypoint exporta los tipos `LocalDayInput` (`number | Date | string`), `LocalDaySeries<TValues>`,
`LocalDaySlice` y `SelectedCurrent`. `LocalDaySeries` extiende `TimeSeries<TValues>` con `dayKey`,
`startEpochSeconds` y `endEpochSeconds`; `SelectedCurrent` es la unión de `CurrentWeather`,
`WeatherPoint<HourlyValues>` y `WeatherPoint<Minutely15Values>`.

## `isFetchError`

```typescript
import { isFetchError } from "@i-giann/open-meteo-wrapper";

const result = await fetchWeather({ latitude: 10, longitude: 20 });

if (isFetchError(result)) {
  console.error(result.errorType, result.error, result.info);
}
```

El guard comprueba que el objeto tenga `error`, `type` y `errorType` de tipo string para discriminar
`FetchError` de `WeatherResponse` sin lanzar excepciones.
