# API Reference - Open Meteo Wrapper

## Hooks

### `useWeather`

El hook `useWeather` permite manejar datos meteorológicos obtenidos de la API Open-Meteo. Utiliza el store global `useWeatherStore` (Zustand) con selectores atómicos para evitar re-renders innecesarios.

- Obtén más información sobre el uso del store en [useWeatherStore](./useWeatherStore.md).

#### Retorno del hook:

El hook devuelve un objeto con las siguientes propiedades y acciones:

<!-- prettier-ignore-start -->
| Nombre | Tipo | Descripción |
| ------ | ---- | ----------- |
| `data` | `StructureWeatherData \| null` | Todos los datos meteorológicos obtenidos. |
| `currentDay` | `DailyWeatherData \| null` | Datos del día actual. |
| `pastDays` | `DailyWeatherData[] \| null` | Datos de los días pasados. |
| `forecast` | `DailyWeatherData[] \| null` | Pronóstico de los próximos días. |
| `currentHour` | `HourlyWeatherData \| null` | Datos de la hora local actual; se recalcula al cambiar de hora. |
| `isLoading` | `boolean` | Indica si la solicitud de datos meteorológicos está en curso. |
| `error` | `FetchError \| null` | Error de la última solicitud, si existe. |
| `fetchWeather` | `(params: FetchWeatherProps) => Promise<void>` | Obtiene datos meteorológicos según los parámetros indicados. |
| `setAutoRefresh` | `(value: boolean) => void` | Habilita o deshabilita la actualización automática de los datos meteorológicos. |
| `clearError` | `() => void` | Limpia el error actual del store. |
<!-- prettier-ignore-end -->

#### Ejemplo de uso:

```tsx
import { useEffect } from "react";
import {
  useWeather,
  HourlyParams,
  DailyParams,
} from "@i-giann/open-meteo-wrapper";

const WeatherComponent = () => {
  const { data, isLoading, error, fetchWeather } = useWeather();

  useEffect(() => {
    void fetchWeather({
      latitude: 40.7128,
      longitude: -74.006,
      hourly: [HourlyParams.Temperature, HourlyParams.WeatherCode],
      daily: [DailyParams.TemperatureMax, DailyParams.TemperatureMin],
    });
  }, [fetchWeather]);

  if (isLoading) return <div>Cargando...</div>;
  if (error) return <div>Error: {error.error}</div>;

  return (
    <div>
      <h1>Clima actual</h1>
      <p>Temperatura máxima: {data?.currentDay.temperatureMax?.value}ºC</p>
      <pre>{JSON.stringify(data?.currentDay.hourly, null, 2)}</pre>
    </div>
  );
};

export default WeatherComponent;
```

> **Nota:** `currentHour` se recalcula en cada cambio de hora local usando `utcOffsetSeconds` de los datos. El hook no se suscribe a cambios no seleccionados del store (por ejemplo, `lastFetchTime`).
