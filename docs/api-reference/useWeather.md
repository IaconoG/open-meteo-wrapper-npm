# API Reference - Open Meteo Wrapper

## Hooks

### `useWeather`

El hook `useWeather` permite manejar datos meteorológicos obtenidos de la API Open-Meteo. Utiliza el store global
`useWeatherStore` (Zustand) con selectores atómicos para evitar re-renders innecesarios.

- Obtén más información sobre el uso del store en [useWeatherStore](./useWeatherStore.md).

#### Retorno del hook

El hook devuelve un objeto con las siguientes propiedades y acciones:

<!-- prettier-ignore-start -->
| Nombre | Tipo | Descripción |
| ------ | ---- | ----------- |
| `data` | `WeatherResponse \| null` | Todos los datos meteorológicos obtenidos. |
| `current` | `CurrentWeather \| null` | Bloque `current` del contrato v2; solo existe si fue solicitado. |
| `currentHour` | `WeatherPoint<HourlyValues> \| null` | Punto de la serie horaria de la hora local actual; se recalcula al cambiar de hora. |
| `isLoading` | `boolean` | Indica si la solicitud de datos meteorológicos está en curso. |
| `error` | `FetchError \| null` | Error de la última solicitud, si existe. |
| `fetchWeather` | `(params: FetchWeatherProps) => Promise<void>` | Obtiene datos meteorológicos según los parámetros indicados. |
| `setAutoRefresh` | `(value: boolean) => void` | Habilita o deshabilita la actualización automática de los datos meteorológicos. |
| `clearError` | `() => void` | Limpia el error actual del store. |
<!-- prettier-ignore-end -->

`currentHour` contiene `time` en epoch seconds y `values` alineados con las variables horarias solicitadas. Para
vistas derivadas por día o por rango temporal usa los selectores puros exportados (`selectDayView`, `selectCurrent`,
`selectPast`, `selectFuture`; consulta [selectores](./selectors.md)). No existen `currentDay`, `pastDays` ni
`forecast` en el contrato v2.

#### Ejemplo de uso

```tsx
import { useEffect } from "react";
import {
  useWeather,
  CurrentParams,
  HourlyParams,
  DailyParams,
} from "@i-giann/open-meteo-wrapper";

const WeatherComponent = () => {
  const { data, current, currentHour, isLoading, error, fetchWeather } =
    useWeather();

  useEffect(() => {
    void fetchWeather({
      latitude: 40.7128,
      longitude: -74.006,
      current: [CurrentParams.Temperature, CurrentParams.WeatherCode],
      hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
      daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
    });
  }, [fetchWeather]);

  if (isLoading) return <div>Cargando...</div>;
  if (error) return <div>Error: {error.error}</div>;

  return (
    <div>
      <h1>Clima actual</h1>
      <p>
        Temperatura actual: {current?.temperature_2m ?? "—"}{" "}
        {data?.currentUnits?.temperature_2m}
      </p>
      <p>
        Hora actual: {currentHour?.time ?? "—"} · Temperatura:{" "}
        {currentHour?.values.temperature_2m ?? "—"}
      </p>
    </div>
  );
};

export default WeatherComponent;
```

> **Nota:** `currentHour` se recalcula en cada cambio de hora local usando `utcOffsetSeconds` de los datos. El hook
> usa selectores individuales y no se suscribe a cambios no seleccionados del store (por ejemplo, `lastFetchTime` o
> `fetchParams`).
