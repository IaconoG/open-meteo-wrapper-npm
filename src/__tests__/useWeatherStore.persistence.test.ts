import { useWeatherStore } from "../store/useWeatherStore";
import { buildWeatherResponse } from "../__tests-utils__/weatherResponseBuilder";

const STORE_KEY = "weather-store";

describe("useWeatherStore - persistencia", () => {
  beforeEach(() => {
    localStorage.clear();
    useWeatherStore.setState({
      data: null,
      loading: false,
      error: null,
      autoRefresh: true,
      fetchParams: null,
      lastFetchTime: null,
    });
  });

  it("persiste solo autoRefresh y nunca data ni parámetros", () => {
    useWeatherStore.setState({
      data: buildWeatherResponse(),
      fetchParams: { latitude: 1, longitude: 2 },
      lastFetchTime: Date.now(),
      autoRefresh: false,
    });

    const stored = JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}");

    expect(stored.state).toEqual({ autoRefresh: false });
    expect(stored.version).toBe(3);
    expect(JSON.stringify(stored)).not.toContain("latitude");
    expect(JSON.stringify(stored)).not.toContain("utcOffsetSeconds");
  });

  it("descarta data y parámetros de una versión anterior al rehidratar", async () => {
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({
        state: {
          data: buildWeatherResponse(),
          fetchParams: { latitude: 1, longitude: 2 },
          lastFetchTime: 123,
          autoRefresh: false,
        },
        version: 2,
      }),
    );

    await useWeatherStore.persist.rehydrate();

    const state = useWeatherStore.getState();
    expect(state.autoRefresh).toBe(false);
    expect(state.data).toBeNull();
    expect(state.fetchParams).toBeNull();
    expect(state.lastFetchTime).toBeNull();
  });
});
