import { useEffect } from "react";
import { useRouteError } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";

const RELOADED_KEY = "orion.reloaded-for-update";

/**
 * A page's code is fetched the first time the page is opened. After a deployment the
 * file names change, so a tab that was already open asks for files that no longer exist
 * and the import fails. That is not a bug in the page: loading the app again fixes it.
 */
function isStaleBuild(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|ChunkLoadError/i.test(message);
}

/**
 * What the router shows when a page throws while rendering or its code cannot be loaded,
 * in place of React Router's developer-facing default.
 */
export function RouteError() {
  const error = useRouteError();
  const stale = isStaleBuild(error);

  useEffect(() => {
    if (!stale) {
      console.error("[RouteError]", error);
      return;
    }

    // Reload once on the user's behalf. The flag stops a loop if reloading does not help
    // (the server is down, say): the second time, the message below is shown instead.
    try {
      if (sessionStorage.getItem(RELOADED_KEY)) return;
      sessionStorage.setItem(RELOADED_KEY, "1");
      window.location.reload();
    } catch {
      // Storage unavailable: fall through to the manual button.
    }
  }, [error, stale]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface-muted px-4 text-center">
      <h1 className="text-2xl font-bold text-slate-900">
        {stale ? "Orion has been updated" : "Something went wrong"}
      </h1>
      <p className="mt-2 text-slate-500 text-sm max-w-sm">
        {stale
          ? "This tab is running an older version. Reload to get the new one."
          : "This page ran into a problem. Reloading usually fixes it; your saved work is not affected."}
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Button onClick={() => window.location.reload()}>Reload</Button>
        {!stale && (
          <Button variant="outline" onClick={() => window.location.assign(ROUTES.DASHBOARD)}>
            Back to Dashboard
          </Button>
        )}
      </div>
    </div>
  );
}

/** Called once the app has started, so the next stale-build failure may reload again. */
export function clearReloadGuard() {
  try { sessionStorage.removeItem(RELOADED_KEY); } catch { /* ignore */ }
}
