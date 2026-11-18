import axios, { AxiosError, type AxiosInstance } from "axios";
import type { ProblemDetails } from "@/types";
import { BASE_URL, API_ORIGIN, TIMEOUT } from "./config";
import {
  TOKEN_KEY,
  REFRESH_KEY,
  getAccessToken,
  getFreshAccessToken,
  refreshSession,
} from "./session";

// Re-exported so existing imports from "@/api/client" keep working.
export { BASE_URL, API_ORIGIN, TOKEN_KEY, REFRESH_KEY };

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

// ─── Axios instance ───────────────────────────────────────────────────────────
export const apiClient: AxiosInstance = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: TIMEOUT,
  headers: { "Content-Type": "application/json" },
});

// ─── Request interceptor — attach a JWT that is still good ───────────────────
// Signing in and refreshing are how a token is obtained, so they never wait for
// one, and a 401 from them is an answer rather than a stale token.
const TOKEN_ENDPOINTS = ["/auth/login", "/auth/refresh", "/auth/google"];
const obtainsToken = (url?: string) => TOKEN_ENDPOINTS.some((path) => url?.startsWith(path));

apiClient.interceptors.request.use(async (config) => {
  let token: string | null;
  try {
    // Renews the access token first when it is about to expire, so a request is
    // not sent with a token the server will turn down.
    token = obtainsToken(config.url) ? getAccessToken() : await getFreshAccessToken();
  } catch {
    // Either the session just ended (the tokens are gone, so this is null and the
    // request goes out anonymously — which is right for public endpoints), or the
    // refresh hit a network or server problem (send the token we have; if the
    // server refuses it, the 401 handler below gets another go).
    token = getAccessToken();
  }

  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor — normalise errors + refresh on 401 ─────────────────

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

/** Status names the API uses in its other error envelope, `{ success: false, error }`. */
const STATUS_BY_NAME: Record<string, number> = {
  BadRequest: 400, Unauthorized: 401, Forbidden: 403, NotFound: 404, Conflict: 409,
  UnprocessableEntity: 422, TooManyRequests: 429, InternalServerError: 500,
};

function wrappedError(body: unknown): WrappedApiError | null {
  if (typeof body !== "object" || body === null) return null;
  const candidate = body as Partial<WrappedApiError>;
  if (typeof candidate.code === "number" && candidate.code >= 400) return candidate as WrappedApiError;

  // The second shape, used when a request cannot even be bound (a malformed id, an
  // unknown enum value): `{ success: false, error: { code: "BadRequest", message } }`.
  // It also arrives as HTTP 200, and was being taken for a successful response.
  const failed = body as { success?: unknown; error?: { code?: unknown; message?: unknown } };
  if (failed.success === false && typeof failed.error === "object" && failed.error !== null) {
    const name = typeof failed.error.code === "string" ? failed.error.code : "";
    return {
      code:    STATUS_BY_NAME[name] ?? 400,
      message: typeof failed.error.message === "string" ? failed.error.message : undefined,
    };
  }

  return null;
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

    // ── 401 → the server turned the token down; refresh once and retry ──────
    // The request interceptor normally renews in time. This covers what it can't
    // foresee: a session revoked elsewhere, or clocks that disagree.
    if (error.response?.status === 401 && original && !original._retry && !obtainsToken(original.url)) {
      original._retry = true;
      try {
        const token = await refreshSession();
        original.headers.Authorization = `Bearer ${token}`;
        return apiClient(original);
      } catch {
        // If the refresh token was rejected, refreshSession() has already ended the
        // session and the app is on its way to the sign-in page. If it failed for
        // another reason the user stays signed in. Either way the caller gets the
        // 401 it was owed.
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);
