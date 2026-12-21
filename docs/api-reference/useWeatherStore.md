# API Reference - Open Meteo Wrapper

## Store

### `useWeatherStore`

El store `useWeatherStore` almacena y expone los datos meteorológicos del contrato v2. Utiliza Zustand para el estado
global, `zustand/middleware` para persistir una parte del estado e `immer` para producir cambios inmutables.

La información persistida se guarda en el almacenamiento local del navegador con la versión `3` del store. Solo se
persiste `autoRefresh`; `data`, `fetchParams` y `lastFetchTime` nunca se guardan. Al migrar desde una versión
anterior se descartan los datos y parámetros guardados para evitar reutilizar el contrato v1.

### Estado del store

<!-- prettier-ignore-start -->
| Nombre | Tipo | Descripción |
| ------ | ---- | ----------- |
| `data` | `WeatherResponse \| null` | Datos meteorológicos normalizados de la API Open-Meteo. |
| `loading` | `boolean` | Indica si se está realizando una solicitud. |
| `error` | `FetchError \| null` | Error de la última solicitud, si existe. |
| `autoRefresh` | `boolean` | Indica si la actualización automática está habilitada. |
| `fetchParams` | `FetchWeatherProps \| null` | Parámetros de la última solicitud exitosa. |
| `lastFetchTime` | `number \| null` | Momento de la última respuesta exitosa. |
| `cacheDuration` | `number` | Duración de la caché en milisegundos. |
<!-- prettier-ignore-end -->

### Acciones del store

<!-- prettier-ignore-start -->
| Nombre | Tipo | Descripción |
| ------ | ---- | ----------- |
| `fetchWeather` | `(params: FetchWeatherProps) => Promise<void>` | Realiza una solicitud y actualiza `data` o `error`. |
| `isLoading` | `() => boolean` | Indica si hay una solicitud en curso. |
| `hasError` | `() => boolean` | Indica si existe un error. |
| `getError` | `() => FetchError \| null` | Devuelve el error actual. |
| `clearError` | `() => void` | Limpia el error actual. |
| `setAutoRefresh` | `(value: boolean) => void` | Habilita o deshabilita la actualización automática. |
| `scheduleAutoRefresh` | `() => void` | Programa la próxima actualización a la medianoche local. |
| `getAllWeatherData` | `() => WeatherResponse \| null` | Devuelve todos los datos almacenados. |
| `getCurrentHourWeather` | `(nowMs?: number) => WeatherPoint<HourlyValues> \| null` | Devuelve el punto horario de la hora local actual. |
<!-- prettier-ignore-end -->

#### `fetchWeather`

`fetchWeather` reutiliza la respuesta si los parámetros no cambiaron y `lastFetchTime` sigue dentro de
`cacheDuration`. Cada llamada avanza un `requestId` creciente: si una solicitud anterior termina después de una más
reciente, su resultado o error se descarta y no pisa el estado comprometido. Una consulta resuelta por caché también
invalida solicitudes anteriores en vuelo y deja `loading` en `false`.

Si necesita una nueva solicitud, marca `loading`, limpia el error y llama al fetcher configurado. `fetchParams` y
`lastFetchTime` solo se actualizan cuando la última solicitud devuelve un `WeatherResponse`; un `FetchError` actualiza
`error` y conserva los datos y parámetros exitosos anteriores.

```typescript
const canUseCachedData =
  state.fetchParams &&
  areFetchParamsEqual(state.fetchParams, params) &&
  state.data &&
  state.lastFetchTime !== null &&
  now - state.lastFetchTime < state.cacheDuration;
const requestId = ++requestSequence;

if (canUseCachedData) return;

// ...
const result = await defaultFetcher(params);
if (requestId !== requestSequence) return;
```

#### `isLoading`, `hasError`, `getError` y `clearError`

```typescript
isLoading: () => get().loading,
hasError: () => get().error !== null,
getError: () => get().error,
clearError: () =>
  set(
    produce((draft) => {
      draft.error = null;
    }),
  ),
```

#### `setAutoRefresh` y `scheduleAutoRefresh`

`setAutoRefresh(true)` activa la actualización automática y programa el próximo fetch; `setAutoRefresh(false)` lo
desactiva y cancela el timer pendiente. `scheduleAutoRefresh` calcula la próxima medianoche local con
`data.utcOffsetSeconds`, mantiene un único timer a nivel de módulo y, al dispararse, invalida `lastFetchTime` para
forzar un fetch real antes de reprogramarse.

```typescript
const offsetSeconds = Number.isFinite(data.utcOffsetSeconds)
  ? data.utcOffsetSeconds
  : 0;
const delayMs = millisecondsUntilNextLocalMidnight(Date.now(), offsetSeconds);
```

#### `getAllWeatherData`

Devuelve el `WeatherResponse` almacenado o `null` si todavía no hay datos.

```typescript
getAllWeatherData: () => get().data,
```

#### `getCurrentHourWeather`

Devuelve el punto de la serie `hourly` correspondiente a la hora local actual. El resultado es un
`WeatherPoint<HourlyValues>` con `time` en epoch seconds y `values` alineados, o `null` si no hay serie horaria o no
se encuentra la hora.

```typescript
getCurrentHourWeather(nowMs = Date.now()) {
  const { data } = get();
  const hourly = data?.hourly;
  if (!data || !hourly) return null;

  const offsetSeconds = Number.isFinite(data.utcOffsetSeconds)
    ? data.utcOffsetSeconds
    : 0;
  return getCurrentSeriesPoint(hourly, nowMs, offsetSeconds);
}
```

### Persistencia

Se persiste únicamente `autoRefresh`. `data`, `fetchParams`, `lastFetchTime`, `loading`, `error` y `cacheDuration`
no se guardan en el almacenamiento local. El nombre de la clave es `weather-store`, la versión actual es `3` y el
`merge` del middleware solo acepta `autoRefresh` booleano; cualquier `data` o parámetros de una versión anterior se
descarta. La caché (`cacheDuration`, 10 minutos por defecto) es solo en memoria.
