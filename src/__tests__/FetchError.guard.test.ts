import { isFetchError } from "../utils/guards";
import { ErrorType, MessageType } from "../types/weatherTypes";

describe("isFetchError", () => {
  it("reconoce un FetchError", () => {
    expect(
      isFetchError({
        error: "No pudimos obtener la información del clima.",
        type: MessageType.WARNING,
        errorType: ErrorType.API_ERROR,
        status: 400,
      }),
    ).toBe(true);
  });

  it("no confunde un payload con campo error", () => {
    expect(isFetchError({ error: true, reason: "invalid" })).toBe(false);
    expect(isFetchError({ error: "some field", reason: "x" })).toBe(false);
    expect(isFetchError(null)).toBe(false);
    expect(isFetchError("error")).toBe(false);
  });
});
