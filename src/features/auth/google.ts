import { authApi } from "@/api";
import { ROUTES } from "@/lib/constants";

const STATE_KEY = "orion.google.state";

/** Where Keycloak sends the browser back to. Must be the same value in both halves of the flow. */
export const googleRedirectUri = () => `${window.location.origin}${ROUTES.AUTH_CALLBACK}`;

/**
 * Starts "Continue with Google": asks the API for the sign-in address and goes there.
 *
 * `state` is a random value made up here and kept in this tab. It comes back with the
 * authorization code, and the callback page refuses a response that does not carry it.
 * Without that check, a link crafted by someone else could complete *their* sign-in in
 * this browser and leave the user working inside the wrong account.
 */
export async function startGoogleSignIn(): Promise<void> {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const state = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

  sessionStorage.setItem(STATE_KEY, state);

  const { authUrl } = await authApi.getGoogleAuthUrl(googleRedirectUri(), state);
  window.location.assign(authUrl);
}

/** Whether `state` is the one this tab issued. The stored value is single-use. */
export function consumeGoogleState(state: string | null): boolean {
  const expected = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(STATE_KEY);
  return !!state && !!expected && state === expected;
}
