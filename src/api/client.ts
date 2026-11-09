import axios, { AxiosError, type AxiosInstance } from "axios";
import type { ProblemDetails } from "@/types";

export const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "https://localhost:7047").replace(/\/+$/, "");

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

/**
 * Resolves a URL that may be an API-relative path.
 *
 * Values such as an avatar's `/api/profile/photo/{id}` are stored relative, because the
 * API's own origin differs between environments. In production the app and API share an
 * origin and a relative path would resolve correctly on its own; in development the app
 * is on :3000 while the API is elsewhere, so it has to be anchored explicitly. Absolute
 * URLs (an external picture from the identity provider, say) are returned untouched.
 */
export function resolveApiUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  return url.startsWith("/") ? `${API_ORIGIN}${url}` : url;
}
const TIMEOUT  = Number(import.meta.env.VITE_API_TIMEOUT ?? 10_000);

// ─── Storage keys ─────────────────────────────────────────────────────────────
export const TOKEN_KEY   = "orion_access_token";
export const REFRESH_KEY = "orion_refresh_token";

// ─── Axios instance ───────────────────────────────────────────────────────────
export const apiClient: AxiosInstance = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: TIMEOUT,
  headers: { "Content-Type": "application/json" },
});

// ─── Request interceptor — attach JWT ────────────────────────────────────────
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Response interceptor — normalise errors + silent token refresh ───────────
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject:  (err: unknown)  => void;
}> = [];

const flushQueue = (err: unknown, token: string | null = null) => {
  failedQueue.forEach((p) => (err ? p.reject(err) : p.resolve(token!)));
  failedQueue = [];
};

/**
 * Error envelope the API's exception middleware returns **with HTTP 200**.
 *
 * Validation failures and unhandled exceptions are caught server-side and written as a
 * body carrying the real status in `code`, while the HTTP status stays 200. Axios treats
 * that as success, so without the check below a rejected save looks like a successful
 * one and the envelope lands wherever the caller expected its data.
 */
interface WrappedApiError {
  code:     number;
  message?: string;
  type?:    string;
  details?: Array<{ propertyName?: string; errorMessages?: string[] }>;
}

function wrappedError(body: unknown): WrappedApiError | null {
  if (typeof body !== "object" || body === null) return null;
  const candidate = body as Partial<WrappedApiError>;
  return typeof candidate.code === "number" && candidate.code >= 400
    ? (candidate as WrappedApiError)
    : null;
}

/** Prefers the first field-level validation message, falling back to the summary. */
function messageFor(wrapped: WrappedApiError): string {
  const firstFieldError = wrapped.details?.find((d) => d.errorMessages?.length)?.errorMessages?.[0];
  return firstFieldError ?? wrapped.message ?? "The request could not be completed.";
}

apiClient.interceptors.response.use(
  (response) => {
    // A 200 carrying an error envelope is a failure; surface it as one so callers'
    // onError paths run and nothing downstream mistakes it for data.
    const wrapped = wrappedError(response.data);
    if (wrapped) {
      const error = new AxiosError<ProblemDetails>(
        messageFor(wrapped),
        String(wrapped.code),
        response.config,
        response.request,
        // Restated with the status the server meant, so existing status-based handling
        // (including the 401 refresh path below) behaves as if it had been sent that way.
        { ...response, status: wrapped.code, data: wrapped as unknown as ProblemDetails },
      );
      return Promise.reject(error);
    }

    return response;
  },
  async (error: AxiosError<ProblemDetails>) => {
    const original = error.config as typeof error.config & { _retry?: boolean };

    // ── 401 → attempt silent refresh ─────────────────────────────────────────
    if (error.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        // Queue subsequent requests until refresh completes
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers!.Authorization = `Bearer ${token}`;
          return apiClient(original);
        });
      }

      original._retry = true;
      isRefreshing    = true;

      const refreshToken = localStorage.getItem(REFRESH_KEY);
      if (!refreshToken) {
        isRefreshing = false;
        redirectToLogin();
        return Promise.reject(error);
      }

      try {
        // Static.API refresh endpoint — expects { refreshToken }
        const { data } = await axios.post<{ access_token: string; refresh_token: string }>(
          `${BASE_URL}/api/auth/refresh`,
          { refreshToken }
        );

        const newAccess  = data.access_token;
        const newRefresh = data.refresh_token;

        localStorage.setItem(TOKEN_KEY,   newAccess);
        localStorage.setItem(REFRESH_KEY, newRefresh);
        apiClient.defaults.headers.common.Authorization = `Bearer ${newAccess}`;

        flushQueue(null, newAccess);
        original.headers!.Authorization = `Bearer ${newAccess}`;
        return apiClient(original);
      } catch (refreshError) {
        flushQueue(refreshError);
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_KEY);
        redirectToLogin();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

function redirectToLogin() {
  // Use replace so the back button doesn't loop
  window.location.replace("/login");
}
