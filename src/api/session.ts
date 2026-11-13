import axios from "axios";
import { BASE_URL, TIMEOUT } from "./config";

/**
 * The signed-in session: where the two tokens are kept, whether they are still
 * good, and how to trade the refresh token for a new pair.
 *
 * Keycloak issues a short-lived access token (minutes) and a longer-lived refresh
 * token. The session is alive for as long as the refresh token is; an expired
 * access token only means it is time to refresh. Everything that needs a token —
 * the Axios client, the route guards, the notifications socket — goes through
 * here, so that rule is applied in one place.
 *
 * This module imports neither the Axios client nor the store, so both can use it.
 */

// ─── Storage ──────────────────────────────────────────────────────────────────

export const TOKEN_KEY   = "orion_access_token";
export const REFRESH_KEY = "orion_refresh_token";

export interface TokenPair {
  access_token:  string;
  refresh_token: string;
}

export const getAccessToken  = (): string | null => localStorage.getItem(TOKEN_KEY);
export const getRefreshToken = (): string | null => localStorage.getItem(REFRESH_KEY);

export function storeTokens(tokens: TokenPair): void {
  localStorage.setItem(TOKEN_KEY,   tokens.access_token);
  localStorage.setItem(REFRESH_KEY, tokens.refresh_token);
}

export function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

// ─── Expiry ───────────────────────────────────────────────────────────────────

/** Refresh this long before the access token expires, so it never lapses mid-request. */
const EXPIRY_MARGIN_SECONDS = 30;

/**
 * Seconds until a JWT's `exp`. Negative once it has passed; null when the token
 * is missing or can't be read, in which case its lifetime is unknown.
 */
export function secondsLeft(token: string | null): number | null {
  try {
    const payload = token?.split(".")[1];
    if (!payload) return null;
    const { exp } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: number };
    return typeof exp === "number" ? exp - Date.now() / 1000 : null;
  } catch {
    return null;
  }
}

function accessTokenIsFresh(): boolean {
  const left = secondsLeft(getAccessToken());
  return left !== null && left > EXPIRY_MARGIN_SECONDS;
}

/**
 * Whether the user is still signed in: the access token is good, or it can be
 * renewed. A refresh token whose expiry can't be read counts as usable — the
 * server gets the final say when it is presented.
 */
export function hasSession(): boolean {
  if (accessTokenIsFresh()) return true;

  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  const left = secondsLeft(refreshToken);
  return left === null || left > 0;
}

// ─── Ending the session ───────────────────────────────────────────────────────

/** The refresh token is missing, expired or was rejected: the user has to sign in again. */
export class SessionExpiredError extends Error {
  constructor() {
    super("The session has expired.");
    this.name = "SessionExpiredError";
  }
}

type SessionEndedListener = () => void;
const sessionEndedListeners = new Set<SessionEndedListener>();

/** Be told when the session ends on its own (not through Log out). */
export function onSessionEnded(listener: SessionEndedListener): () => void {
  sessionEndedListeners.add(listener);
  return () => sessionEndedListeners.delete(listener);
}

/** Drop the tokens and tell the app. Safe to call more than once. */
export function endSession(): void {
  const wasSignedIn = getAccessToken() !== null || getRefreshToken() !== null;
  clearTokens();
  if (wasSignedIn) sessionEndedListeners.forEach((listener) => listener());
}

// ─── Refreshing ───────────────────────────────────────────────────────────────

/** Statuses from the refresh endpoint that mean "this refresh token is no good". */
const REJECTED = new Set([400, 401, 403, 422]);

async function requestNewTokens(refreshToken: string): Promise<TokenPair> {
  // Plain axios, not the API client: its interceptors call back into this module.
  const response = await axios.post<Partial<TokenPair> & { code?: number }>(
    `${BASE_URL}/api/auth/refresh`,
    { refreshToken },
    { timeout: TIMEOUT, validateStatus: () => true },
  );

  // The API reports validation failures as HTTP 200 with the real status in `code`.
  const status = typeof response.data?.code === "number" ? response.data.code : response.status;
  if (REJECTED.has(status)) throw new SessionExpiredError();

  const { access_token, refresh_token } = response.data ?? {};
  if (status >= 400 || !access_token || !refresh_token) {
    // A server or network problem. The session may be fine, so it is left alone.
    throw new Error(`Token refresh failed (${status}).`);
  }
  return { access_token, refresh_token };
}

/** @param seenRefreshToken The refresh token in storage when the refresh was asked for. */
async function refreshOnce(seenRefreshToken: string | null): Promise<string> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new SessionExpiredError();

  // A different refresh token means another tab refreshed while this one waited its
  // turn. Its tokens are in storage already; use them rather than refreshing again.
  if (refreshToken !== seenRefreshToken && accessTokenIsFresh()) return getAccessToken()!;

  const tokens = await requestNewTokens(refreshToken);
  storeTokens(tokens);
  return tokens.access_token;
}

/** One refresh at a time across every tab of the app, where the browser supports it. */
function acrossTabs<T>(task: () => Promise<T>): Promise<T> {
  return typeof navigator !== "undefined" && navigator.locks
    ? (navigator.locks.request("orion-session-refresh", task) as Promise<T>)
    : task();
}

let refreshInFlight: Promise<string> | null = null;

/**
 * Trade the refresh token for a new pair and return the new access token.
 * Callers that arrive while a refresh is running share its result. Ends the
 * session when the server rejects the refresh token; any other failure (network,
 * server error) leaves the session alone and is passed to the caller.
 */
export function refreshSession(): Promise<string> {
  const seenRefreshToken = getRefreshToken();

  refreshInFlight ??= acrossTabs(() => refreshOnce(seenRefreshToken))
    .catch((error: unknown) => {
      if (error instanceof SessionExpiredError) endSession();
      throw error;
    })
    .finally(() => { refreshInFlight = null; });

  return refreshInFlight;
}

/**
 * An access token that is good to send right now, renewing it first if it is
 * about to expire. Null when nobody is signed in.
 */
export async function getFreshAccessToken(): Promise<string | null> {
  if (accessTokenIsFresh()) return getAccessToken();
  if (!getRefreshToken()) return getAccessToken();
  return refreshSession();
}
