import type { Config } from "tailwindcss";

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
        primary: {
          50:  "#f5f6ed",
          100: "#e8ead4",
          200: "#cdd0aa",   // lighter tint
          300: "#B9BBAB",   // Shade7
          400: "#A5A793",   // Shade6
          500: "#91937B",   // Shade5
          600: "#7D7F63",   // Shade4
          700: "#696B4B",   // Shade3
          800: "#555733",   // Shade2
          900: "#41431B",   // Shade1 / brand base
          950: "#2c2d12",   // deepest
        },
        // Gradient helper tokens
        gradient: {
          from: "#41431B",
          to:   "#AEB784",
          mid:  "#696B4B",
        },
        // Semantic
        success: "#4a7c59",
        warning: "#b47d2a",
        error:   "#c0392b",
        info:    "#2e6da4",
        // Surface — warm neutral tints derived from brand
        surface: {
          DEFAULT: "#ffffff",
          muted:   "#f7f7f2",   // warm off-white
          subtle:  "#eeeee6",   // light olive tint
          border:  "#d8d9c8",   // warm border
        },
      },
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
  plugins: [],
};

export default config;
