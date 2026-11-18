import defaultColors from "tailwindcss/colors";

/**
 * Light and dark mode, as one table.
 *
 * The app's components name their colours directly (`bg-white`, `text-slate-700`,
 * `border-surface-border`). Rather than add a `dark:` variant beside every one of those
 * across every component, the colours themselves are made theme-aware: each class listed
 * here resolves to a CSS variable, and the variable has one value in light mode and
 * another under `.dark`. A component written for light mode is then already correct in
 * dark mode, and new components get it for free.
 *
 * The table is per kind of utility because the same colour means different things in
 * different places: `bg-slate-100` is a pale surface that must become a dark one, while
 * `text-slate-100` is pale text that only ever sits on something dark already.
 *
 *   - Backgrounds and borders: the light shades are remapped to dark surfaces. The dark
 *     shades (700-900) are left alone — they are dark panels in both themes.
 *   - Text: the dark shades (500-900) are remapped to light ones. The pale shades are
 *     remapped to dim ones, since on a light page they mean "barely there".
 *
 * Only the dark value is written out; the light value is whatever the class already
 * meant. A class not listed here is the same in both themes.
 *
 * `.theme-fixed` restores the light values for an element and everything inside it. It
 * marks the parts of the UI that are dark-on-purpose (the code editors, the brand
 * banners) or paper-on-purpose (a rendered diagram), which look the same in both themes.
 */

/** The brand palette. Also used by tailwind.config.ts for the `primary-*` classes. */
export const primary = {
  50:  "#f5f6ed",
  100: "#e8ead4",
  200: "#cdd0aa",
  300: "#B9BBAB",
  400: "#A5A793",
  500: "#91937B",
  600: "#7D7F63",
  700: "#696B4B",
  800: "#555733",
  900: "#41431B",
  950: "#2c2d12",
} as const;

export const surface = {
  DEFAULT: "#ffffff",
  muted:   "#f7f7f2",
  subtle:  "#eeeee6",
  border:  "#d8d9c8",
} as const;

export const semantic = {
  success: "#4a7c59",
  warning: "#b47d2a",
  error:   "#c0392b",
  info:    "#2e6da4",
} as const;

// ─── The dark surfaces, named once ───────────────────────────────────────────
// Warm, slightly olive neutrals so dark mode still reads as Orion rather than as a
// generic blue-grey theme.
const PAGE    = "#14150f"; // behind everything
const CARD    = "#1c1e16"; // what is white in light mode
const RAISED  = "#212319"; // table headers, hover — one step off a card
const SUBTLE  = "#282a20"; // pills, inactive tabs
const STRONG  = "#33362a"; // pressed, dividers used as fills
const LINE    = "#34372b"; // the ordinary border
const LINE_LO = "#2a2d22"; // a fainter border
const LINE_HI = "#474a3c"; // a stronger border, inputs

type Shades = Record<string, string>;
type Table  = Record<string, string | Shades>;

/** Dark-mode values for `bg-*`. */
export const darkBackground: Table = {
  white:   CARD,
  surface: { DEFAULT: CARD, muted: PAGE, subtle: SUBTLE },
  slate:   { 50: RAISED, 100: SUBTLE, 200: STRONG, 300: LINE_HI, 400: "#63675a", 500: "#7d8172" },
  gray:    { 100: SUBTLE },
  primary: { 50: "#23251a", 100: "#2c2f20", 200: "#3b3f29" },

  // Tinted surfaces: status badges, icon tiles, callouts.
  amber:   { 50: "#2b2413", 100: "#3a2f14" },
  blue:    { 50: "#152233", 100: "#1b2e47" },
  emerald: { 50: "#12281f", 100: "#17352a" },
  green:   { 50: "#142a1b", 100: "#1a3823" },
  indigo:  { 50: "#1c1f38" },
  red:     { 50: "#2e1717", 100: "#3d1c1c" },
  violet:  { 50: "#221b36" },
  orange:  { 100: "#3a2413" },
  purple:  { 100: "#2c1d3d" },
  rose:    { 100: "#3d1b25" },
  teal:    { 100: "#143230" },
  yellow:  { 100: "#37300f" },
};

/** Dark-mode values for `text-*`. */
export const darkText: Table = {
  slate: {
    900: "#f2f3ea", 800: "#e4e6da", 700: "#cfd2c2", 600: "#b3b7a5", 500: "#979b88",
    400: "#7f8371", 300: "#5d6152", 200: "#454839", 100: "#33362a",
  },
  gray:    { 500: "#979b88" },
  primary: { 900: "#e8ead4", 800: "#dadcbc", 700: "#cdd0aa", 600: "#babd9c", 500: "#a5a793" },

  amber:   { 900: "#fde68a", 800: "#fcd34d", 700: "#fbbf24", 600: "#fbbf24" },
  blue:    { 700: "#93c5fd", 600: "#60a5fa" },
  emerald: { 700: "#6ee7b7", 600: "#34d399" },
  green:   { 700: "#86efac", 600: "#4ade80" },
  indigo:  { 700: "#a5b4fc", 600: "#818cf8", 500: "#818cf8" },
  orange:  { 700: "#fdba74" },
  purple:  { 700: "#d8b4fe" },
  red:     { 700: "#fca5a5", 600: "#f87171", 500: "#f87171" },
  rose:    { 700: "#fda4af" },
  teal:    { 700: "#5eead4" },
  violet:  { 700: "#c4b5fd" },
  yellow:  { 700: "#fde047" },

  // The semantic colours are tuned for a white page; on a dark one they need lifting.
  error:   "#e8776a",
  success: "#73b58a",
  warning: "#dba24c",
  info:    "#6fa8dc",
};

/** Dark-mode values for `border-*` and `divide-*`. */
export const darkBorder: Table = {
  // Elements with `border` and no colour class use this one.
  DEFAULT: LINE,
  surface: { border: LINE, subtle: LINE_LO },
  slate:   { 50: SUBTLE, 100: LINE_LO, 200: LINE, 300: LINE_HI, 400: "#63675a" },
  primary: { 100: LINE, 300: "#50543d" },

  amber:   { 200: "#5c4a1c" },
  blue:    { 100: "#1f3550", 200: "#27456b" },
  emerald: { 200: "#1f4d3c" },
  green:   { 200: "#235030", 300: "#2e6b3f" },
  orange:  { 200: "#5e3a1c" },
  purple:  { 200: "#44305e" },
  red:     { 300: "#7a2e2e" },
  rose:    { 200: "#5e2a3a" },
  teal:    { 200: "#1f4d49" },
};

/** Dark-mode values for gradient stops (`from-*`, `via-*`, `to-*`). */
export const darkGradient: Table = {
  white:   CARD,
  primary: { 50: "#23251a" },
};

/** Dark-mode values for `ring-*`. */
export const darkRing: Table = {
  slate: { 300: LINE_HI },
};

// ─── Turning the tables into Tailwind theme entries and CSS variables ────────

const own: Record<string, unknown> = {
  primary,
  surface,
  ...semantic,
  white: "#ffffff",
  // What Tailwind uses for a bare `border`.
  DEFAULT: defaultColors.gray[200],
};

function lightValue(colour: string, shade?: string): string {
  // Looked up by name rather than by spreading Tailwind's palette, which would touch its
  // deprecated colour names and print a warning for each.
  const entry = own[colour] ?? (defaultColors as unknown as Record<string, unknown>)[colour];
  const value = shade === undefined ? entry : (entry as Shades | undefined)?.[shade];
  if (typeof value !== "string") throw new Error(`theme.tokens: no light value for ${colour}${shade ? `-${shade}` : ""}`);
  return value;
}

/** "#1c1e16" → "28 30 22", the form Tailwind needs to apply an opacity to a variable. */
function channels(hex: string): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).join(" ");
}

interface Built {
  /** What to hand Tailwind: each class points at its variable. */
  theme: Record<string, unknown>;
  light: Record<string, string>;
  dark:  Record<string, string>;
}

function build(kind: string, table: Table): Built {
  const built: Built = { theme: {}, light: {}, dark: {} };

  const add = (colour: string, shade: string | undefined, darkHex: string) => {
    const name = `--${kind}-${colour}${shade && shade !== "DEFAULT" ? `-${shade}` : ""}`.toLowerCase();
    built.light[name] = channels(lightValue(colour, shade));
    built.dark[name]  = channels(darkHex);
    return `rgb(var(${name}) / <alpha-value>)`;
  };

  for (const [colour, value] of Object.entries(table)) {
    if (typeof value === "string") {
      built.theme[colour] = add(colour, undefined, value);
    } else {
      built.theme[colour] = Object.fromEntries(
        Object.entries(value).map(([shade, hex]) => [shade, add(colour, shade, hex)]),
      );
    }
  }

  return built;
}

const built = {
  bg:       build("bg", darkBackground),
  text:     build("text", darkText),
  border:   build("border", darkBorder),
  gradient: build("gradient", darkGradient),
  ring:     build("ring", darkRing),
};

/** For `theme.extend` in tailwind.config.ts. */
export const themeExtension = {
  backgroundColor:    built.bg.theme,
  textColor:          built.text.theme,
  borderColor:        built.border.theme,
  gradientColorStops: built.gradient.theme,
  ringColor:          built.ring.theme,
  // The gap between an element and its focus ring is the surface it sits on.
  ringOffsetColor:    { DEFAULT: "rgb(var(--bg-white))" },
};

const all = Object.values(built);

/** The variables' values in light mode (and inside `.theme-fixed`). */
export const lightVariables: Record<string, string> = Object.assign({}, ...all.map((b) => b.light));

/** The variables' values under `.dark`. */
export const darkVariables: Record<string, string> = Object.assign({}, ...all.map((b) => b.dark));
