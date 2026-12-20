import { setWeatherFetcher, useWeatherStore } from "../store/useWeatherStore";
import { fetchWeather } from "../services/weatherService";
import {
  buildWeatherResponse,
  DEFAULT_TEST_PARAMS,
} from "../__tests-utils__/weatherResponseBuilder";

describe("Weather store with injected fetcher", () => {
  afterEach(() => {
    setWeatherFetcher((params) => fetchWeather(params));
  });

  it("usa el fetcher inyectado", async () => {
    const weatherResponse = buildWeatherResponse();
    const mockFetcher = jest.fn().mockResolvedValue(weatherResponse);
    setWeatherFetcher(mockFetcher);
    useWeatherStore.setState({
      data: null,
      fetchParams: null,
      lastFetchTime: null,
    });

    const store = useWeatherStore.getState();
    await store.fetchWeather(DEFAULT_TEST_PARAMS);

    expect(mockFetcher).toHaveBeenCalledWith(DEFAULT_TEST_PARAMS);
    expect(useWeatherStore.getState().data).toEqual(weatherResponse);
  });
});
