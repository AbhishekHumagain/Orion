import { useEffect } from "react";
import { endSession, getAccessToken, hasSession, refreshSession, secondsLeft } from "@/api/session";

/** How often to look at the clock. */
const CHECK_EVERY_MS = 30_000;
/** Renew once the access token has less than this left. */
const RENEW_BELOW_SECONDS = 90;
/** Someone who has touched the page this recently is still using it. */
const ACTIVE_WITHIN_MS = 5 * 60_000;

/**
 * Keeps the session alive for someone who is using the app without making API
 * calls — reading a long lesson, say.
 *
 * Keycloak ends a session that has not been refreshed for its idle timeout
 * (30 minutes by default). Requests renew the token as a side effect, but a page
 * that needs no requests would let that clock run out under an active reader.
 * So while there has been recent keyboard, pointer or scroll activity, the token
 * is renewed shortly before it expires. With no activity nothing is renewed, and
 * the idle timeout still signs an unattended browser out as intended.
 */
export function useSessionKeepAlive() {
  useEffect(() => {
    let lastActivity = Date.now();
    const noteActivity = () => { lastActivity = Date.now(); };

    const check = () => {
      if (document.hidden) return;
      if (Date.now() - lastActivity > ACTIVE_WITHIN_MS) return;

      const left = secondsLeft(getAccessToken());
      if (left !== null && left < RENEW_BELOW_SECONDS) {
        // A rejected refresh token ends the session inside refreshSession();
        // a network failure is simply retried on the next check.
        refreshSession().catch(() => {});
      }
    };

    // Coming back to a tab after the session ran out: go to the sign-in page now,
    // instead of leaving a page that fails on the first click.
    const onVisible = () => {
      if (!document.hidden && !hasSession()) endSession();
    };

    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach((name) => window.addEventListener(name, noteActivity, { passive: true }));
    // Scroll doesn't bubble, so listen in the capture phase to hear inner scrollers too.
    window.addEventListener("scroll", noteActivity, { passive: true, capture: true });
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(check, CHECK_EVERY_MS);

    return () => {
      events.forEach((name) => window.removeEventListener(name, noteActivity));
      window.removeEventListener("scroll", noteActivity, { capture: true });
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, []);
}
