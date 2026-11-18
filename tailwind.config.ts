import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import {
  darkVariables, lightVariables, primary, semantic, surface, themeExtension,
} from "./theme.tokens";

const config: Config = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // ─── Brand palette ────────────────────────────────────────────────────
        // Shade1 = 41431B · Shade2 = 555733 · Shade3 = 696B4B
        // Shade4 = 7D7F63 · Shade5 = 91937B · Shade6 = A5A793 · Shade7 = B9BBAB
        // Gradient end = AEB784
        // Defined in theme.tokens.ts, which also holds their dark-mode counterparts.
        primary,
        // Gradient helper tokens
        gradient: {
          from: "#41431B",
          to:   "#AEB784",
          mid:  "#696B4B",
        },
        // Semantic
        ...semantic,
        // Surface — warm neutral tints derived from brand
        surface,
      },
      // Light/dark: these classes resolve to CSS variables. See theme.tokens.ts.
      ...themeExtension,
      fontFamily: {
        sans: ["Lato", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "0.875rem" }],
      },
      boxShadow: {
        card:   "0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.06)",
        "card-md": "0 4px 6px -1px rgb(0 0 0 / 0.08), 0 2px 4px -2px rgb(0 0 0 / 0.06)",
        modal:  "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.08)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      spacing: {
        "18": "4.5rem",
        "68": "17rem",
        "72": "18rem",
        "80": "20rem",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to:   { opacity: "1" },
        },
        "slide-in-right": {
          from: { transform: "translateX(100%)" },
          to:   { transform: "translateX(0)" },
        },
        "slide-down": {
          from: { transform: "translateY(-8px)", opacity: "0" },
          to:   { transform: "translateY(0)", opacity: "1" },
        },
      },
      animation: {
        "fade-in":        "fade-in 0.15s ease-out",
        "slide-in-right": "slide-in-right 0.2s ease-out",
        "slide-down":     "slide-down 0.15s ease-out",
      },
    },
  },
  plugins: [
    // The variables behind the theme-aware classes. Order matters: `.theme-fixed` comes
    // last so that it wins over `.dark` and restores the light values for its subtree.
    plugin(({ addBase }) => {
      addBase({
        ":root":        { ...lightVariables, "color-scheme": "light" },
        ".dark":        { ...darkVariables,  "color-scheme": "dark" },
        ".theme-fixed": { ...lightVariables, "color-scheme": "light" },
      });
    }),
  ],
};

export default config;
