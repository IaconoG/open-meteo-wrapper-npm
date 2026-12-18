import { FetchError } from "../types/weatherTypes";

export function isFetchError(value: unknown): value is FetchError {
  if (typeof value !== "object" || value === null) return false;

  const candidate = value as Partial<FetchError>;
  return (
    typeof candidate.error === "string" &&
    typeof candidate.errorType === "string" &&
    typeof candidate.type === "string"
  );
}
