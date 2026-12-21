import { setWeatherFetcher, useWeatherStore } from "../store/useWeatherStore";
import { fetchWeather } from "../services/weatherService";
import {
  ErrorType,
  FetchError,
  MessageType,
  WeatherResponse,
} from "../types/weatherTypes";
import { buildWeatherResponse } from "../__tests-utils__/weatherResponseBuilder";

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const firstParams = { latitude: 1, longitude: 2 };
const secondParams = { latitude: 3, longitude: 4 };

describe("useWeatherStore - concurrencia", () => {
  beforeEach(() => {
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
    setWeatherFetcher((params) => fetchWeather(params));
  });

  it("ignora una respuesta exitosa obsoleta y conserva la más reciente", async () => {
    const first = createDeferred<WeatherResponse>();
    const second = createDeferred<WeatherResponse>();
    const firstData = buildWeatherResponse({ latitude: 1, longitude: 2 });
    const secondData = buildWeatherResponse({ latitude: 3, longitude: 4 });
    const fetcher = jest
      .fn()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    setWeatherFetcher(fetcher);

    const store = useWeatherStore.getState();
    const firstRequest = store.fetchWeather(firstParams);
    const secondRequest = store.fetchWeather(secondParams);

    expect(useWeatherStore.getState().loading).toBe(true);

    second.resolve(secondData);
    await secondRequest;

    expect(useWeatherStore.getState().data).toEqual(secondData);
    expect(useWeatherStore.getState().fetchParams).toEqual(secondParams);
    expect(useWeatherStore.getState().loading).toBe(false);

    first.resolve(firstData);
    await firstRequest;

    expect(useWeatherStore.getState().data).toEqual(secondData);
    expect(useWeatherStore.getState().fetchParams).toEqual(secondParams);
    expect(useWeatherStore.getState().loading).toBe(false);
  });

  it("ignora un error obsoleto después de una respuesta exitosa", async () => {
    const first = createDeferred<FetchError>();
    const second = createDeferred<WeatherResponse>();
    const secondData = buildWeatherResponse({ latitude: 3, longitude: 4 });
    const staleError: FetchError = {
      error: "Error obsoleto",
      status: 500,
      type: MessageType.ERROR,
      errorType: ErrorType.API_ERROR,
    };
    setWeatherFetcher(
      jest
        .fn()
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise),
    );

    const store = useWeatherStore.getState();
    const firstRequest = store.fetchWeather(firstParams);
    const secondRequest = store.fetchWeather(secondParams);

    second.resolve(secondData);
    await secondRequest;
    first.resolve(staleError);
    await firstRequest;

    expect(useWeatherStore.getState().data).toEqual(secondData);
    expect(useWeatherStore.getState().error).toBeNull();
    expect(useWeatherStore.getState().loading).toBe(false);
  });

  it("no compromete fetchParams si la última solicitud devuelve error", async () => {
    const committedData = buildWeatherResponse({
      latitude: 1,
      longitude: 2,
    });
    const committedParams = { latitude: 1, longitude: 2 };
    const requestError: FetchError = {
      error: "Sin datos",
      status: 503,
      type: MessageType.WARNING,
      errorType: ErrorType.API_ERROR,
    };
    useWeatherStore.setState({
      data: committedData,
      fetchParams: committedParams,
      lastFetchTime: Date.now(),
    });
    setWeatherFetcher(jest.fn().mockResolvedValue(requestError));

    await useWeatherStore.getState().fetchWeather(secondParams);

    const state = useWeatherStore.getState();
    expect(state.data).toEqual(committedData);
    expect(state.fetchParams).toEqual(committedParams);
    expect(state.error).toEqual(requestError);
    expect(state.loading).toBe(false);
  });

  it("una consulta resuelta por caché invalida una solicitud anterior en vuelo", async () => {
    const committedData = buildWeatherResponse({ latitude: 1, longitude: 2 });
    const committedParams = { latitude: 1, longitude: 2 };
    const inFlight = createDeferred<WeatherResponse>();
    useWeatherStore.setState({
      data: committedData,
      fetchParams: committedParams,
      lastFetchTime: Date.now(),
    });
    setWeatherFetcher(jest.fn().mockReturnValue(inFlight.promise));

    const pendingRequest = useWeatherStore
      .getState()
      .fetchWeather(secondParams);
    expect(useWeatherStore.getState().loading).toBe(true);

    await useWeatherStore.getState().fetchWeather(committedParams);
    expect(useWeatherStore.getState().loading).toBe(false);

    inFlight.resolve(buildWeatherResponse({ latitude: 3, longitude: 4 }));
    await pendingRequest;

    const state = useWeatherStore.getState();
    expect(state.data).toEqual(committedData);
    expect(state.fetchParams).toEqual(committedParams);
    expect(state.loading).toBe(false);
  });

  it("ignora el rechazo de una solicitud superada", async () => {
    const first = createDeferred<WeatherResponse>();
    const second = createDeferred<WeatherResponse>();
    const secondData = buildWeatherResponse({ latitude: 3, longitude: 4 });
    const fetcher = jest
      .fn()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    setWeatherFetcher(fetcher);

    const store = useWeatherStore.getState();
    const firstRequest = store.fetchWeather(firstParams);
    const secondRequest = store.fetchWeather(secondParams);

    second.resolve(secondData);
    await secondRequest;

    first.reject(new Error("fallo obsoleto"));
    await firstRequest;

    expect(useWeatherStore.getState().data).toEqual(secondData);
    expect(useWeatherStore.getState().error).toBeNull();
    expect(useWeatherStore.getState().loading).toBe(false);
  });
});
