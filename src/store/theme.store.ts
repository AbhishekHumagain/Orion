import { create } from "zustand";

/** What the user asked for. "system" follows the device's own light/dark setting. */
export type ThemePreference = "light" | "dark" | "system";

/** What is actually on screen. */
export type ResolvedTheme = "light" | "dark";

/**
 * Where the preference is kept. A plain string, not a persisted store, because
 * index.html reads it before any of the app has loaded, to set the theme before the
 * first paint. Keep the two in step.
 */
export const THEME_STORAGE_KEY = "orion-theme";

const systemQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch {
    // Storage blocked: fall through.
  }
  return "system";
}

const resolve = (preference: ThemePreference): ResolvedTheme =>
  preference === "system" ? (systemQuery().matches ? "dark" : "light") : preference;

/** The single place the theme reaches the page: the `dark` class on <html>. */
function apply(theme: ResolvedTheme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

interface ThemeState {
  preference: ThemePreference;
  resolved:   ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
}

export const useThemeStore = create<ThemeState>((set) => {
  const preference = readPreference();
  const resolved   = resolve(preference);
  apply(resolved);

  return {
    preference,
    resolved,
    setPreference: (next) => {
      try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* storage blocked */ }
      const theme = resolve(next);
      apply(theme);
      set({ preference: next, resolved: theme });
    },
  };
});

// While following the system, follow it live: a laptop that switches to dark at sunset
// should take the app with it.
systemQuery().addEventListener("change", () => {
  const { preference } = useThemeStore.getState();
  if (preference !== "system") return;
  const theme = resolve("system");
  apply(theme);
  useThemeStore.setState({ resolved: theme });
});

// Another tab changed the preference: adopt it here too.
window.addEventListener("storage", (event) => {
  if (event.key !== THEME_STORAGE_KEY) return;
  const preference = readPreference();
  const theme = resolve(preference);
  apply(theme);
  useThemeStore.setState({ preference, resolved: theme });
});
