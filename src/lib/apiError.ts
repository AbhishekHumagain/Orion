import { isAxiosError } from "axios";

/**
 * A sentence fit to show a user for a failed API call.
 *
 * The API explains its 4xx responses (a taken username, a wrong current password, a
 * document that is gone), and those explanations are worth showing. A 5xx or a network
 * failure carries nothing a user can act on, so those get the caller's fallback rather
 * than "Request failed with status code 500".
 */
export function apiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (!isAxiosError(error)) return fallback;

  // No response at all: offline, DNS, CORS, or the request timed out.
  if (!error.response) return "Could not reach the server. Check your connection and try again.";

  const status = error.response.status;
  if (status >= 500) return fallback;

  const body = error.response.data as { detail?: unknown; message?: unknown; title?: unknown } | undefined;
  for (const candidate of [body?.detail, body?.message]) {
    if (typeof candidate === "string" && candidate.trim()) return candidate;
  }

  if (status === 429) return "Too many attempts. Please wait a moment and try again.";
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "That item no longer exists.";
  return fallback;
}

/** The HTTP status of a failed API call, when there was a response. */
export function apiErrorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}
