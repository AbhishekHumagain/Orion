/** Where the API lives. Kept apart from the Axios client so the session module can use it too. */
// With no VITE_API_BASE_URL, a development server talks to the API on localhost and a
// production build to its own origin (the proxy in front of it). The localhost default
// used to apply to both, so a production build made without the variable called
// https://localhost:7047 from every visitor's browser.
export const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "https://localhost:7047" : "")
).replace(/\/+$/, "");

/**
 * Always-absolute API origin, for the routes that must bypass `apiClient`'s baseURL.
 *
 * BASE_URL is deliberately empty in deployments where the app and the API share an
 * origin behind a proxy. That makes `${BASE_URL}/api-bo/...` a RELATIVE url, which
 * axios then joins onto this client's `${BASE_URL}/api` baseURL — producing
 * /api/api-bo/... and a 404. Anchoring to the page origin keeps those urls absolute,
 * so axios leaves them untouched. Locally BASE_URL is already absolute and wins.
 */
export const API_ORIGIN = BASE_URL || window.location.origin;

export const TIMEOUT = Number(import.meta.env.VITE_API_TIMEOUT ?? 10_000);
