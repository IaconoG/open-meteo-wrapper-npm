import { setWeatherFetcher, useWeatherStore } from "../store/useWeatherStore";
import { fetchWeather } from "../services/weatherService";
import { buildWeatherResponse } from "../__tests-utils__/weatherResponseBuilder";

const baseData = buildWeatherResponse();
const fetchParams = { latitude: -34.6, longitude: -58.4 };

describe("useWeatherStore - auto refresh", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-18T02:00:00.000Z"));
    useWeatherStore.getState().setAutoRefresh(false);
    useWeatherStore.setState({
      data: null,
      loading: false,
      error: null,
      autoRefresh: false,
      fetchParams: null,
      lastFetchTime: null,
    });
  });

  afterEach(() => {
    useWeatherStore.getState().setAutoRefresh(false);
    setWeatherFetcher((params) => fetchWeather(params));
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it("programa la próxima medianoche local según utcOffsetSeconds", async () => {
    const fetcher = jest.fn().mockResolvedValue(baseData);
    setWeatherFetcher(fetcher);

    useWeatherStore.setState({
      data: baseData,
      fetchParams,
      autoRefresh: true,
      lastFetchTime: Date.now(),
    });

    useWeatherStore.getState().scheduleAutoRefresh();
    expect(jest.getTimerCount()).toBe(1);

    await jest.advanceTimersByTimeAsync(59 * 60 * 1000);
    expect(fetcher).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(60 * 1000);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(1);
  });

  it("no dispara el refresco antes de la medianoche", async () => {
    jest.setSystemTime(new Date("2026-12-18T12:00:00.000Z"));
    const utcData = buildWeatherResponse({
      timezone: "UTC",
      utcOffsetSeconds: 0,
    });
    const fetcher = jest.fn().mockResolvedValue(utcData);
    setWeatherFetcher(fetcher);

    useWeatherStore.setState({
      data: utcData,
      fetchParams,
      autoRefresh: true,
      lastFetchTime: Date.now(),
    });

    useWeatherStore.getState().scheduleAutoRefresh();
    await jest.advanceTimersByTimeAsync(0);
    expect(fetcher).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(12 * 60 * 60 * 1000 - 1);
    expect(fetcher).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("mantiene un único timer aunque se reprograme varias veces", async () => {
    const fetcher = jest.fn().mockResolvedValue(baseData);
    setWeatherFetcher(fetcher);

    useWeatherStore.setState({
      data: baseData,
      fetchParams,
      autoRefresh: true,
      lastFetchTime: Date.now(),
    });

    const store = useWeatherStore.getState();
    store.scheduleAutoRefresh();
    store.scheduleAutoRefresh();
    store.scheduleAutoRefresh();
    expect(jest.getTimerCount()).toBe(1);

    await jest.advanceTimersByTimeAsync(60 * 60 * 1000);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("cancela el timer al desactivar autoRefresh", async () => {
    const fetcher = jest.fn().mockResolvedValue(baseData);
    setWeatherFetcher(fetcher);

    useWeatherStore.setState({
      data: baseData,
      fetchParams,
      autoRefresh: true,
      lastFetchTime: Date.now(),
    });

    useWeatherStore.getState().scheduleAutoRefresh();
    expect(jest.getTimerCount()).toBe(1);

    useWeatherStore.getState().setAutoRefresh(false);
    expect(jest.getTimerCount()).toBe(0);

    await jest.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("activa el timer al encender autoRefresh con datos disponibles", () => {
    useWeatherStore.setState({
      data: baseData,
      fetchParams,
      autoRefresh: false,
    });

    useWeatherStore.getState().setAutoRefresh(true);

    expect(jest.getTimerCount()).toBe(1);
  });

  it("no programa nada sin datos o con autoRefresh desactivado", () => {
    useWeatherStore.setState({
      data: null,
      fetchParams,
      autoRefresh: true,
    });
    useWeatherStore.getState().scheduleAutoRefresh();
    expect(jest.getTimerCount()).toBe(0);

    useWeatherStore.setState({
      data: baseData,
      fetchParams,
      autoRefresh: false,
    });
    useWeatherStore.getState().scheduleAutoRefresh();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("no reprograma si autoRefresh se desactiva durante el fetch programado", async () => {
    jest.setSystemTime(new Date("2026-12-18T02:59:00.000Z"));
    let resolveFetch!: (value: typeof baseData) => void;
    const fetcher = jest.fn(
      () =>
        new Promise<typeof baseData>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    setWeatherFetcher(fetcher);

    useWeatherStore.setState({
      data: baseData,
      fetchParams,
      autoRefresh: true,
      lastFetchTime: Date.now(),
    });

    useWeatherStore.getState().scheduleAutoRefresh();
    await jest.advanceTimersByTimeAsync(60 * 1000);
    expect(fetcher).toHaveBeenCalledTimes(1);

    useWeatherStore.getState().setAutoRefresh(false);
    resolveFetch(baseData);
    await jest.advanceTimersByTimeAsync(0);

    expect(jest.getTimerCount()).toBe(0);
  });

  it("fuerza el fetch programado aunque el caché siga vigente", async () => {
    jest.setSystemTime(new Date("2026-12-18T02:59:00.000Z"));
    const fetcher = jest.fn().mockResolvedValue(baseData);
    setWeatherFetcher(fetcher);

    useWeatherStore.setState({
      data: baseData,
      fetchParams,
      autoRefresh: true,
      lastFetchTime: Date.now(),
    });

    useWeatherStore.getState().scheduleAutoRefresh();
    await jest.advanceTimersByTimeAsync(60 * 1000);

    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
