import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  server: {
    port: 3000,
    proxy: {
      // Main API — /api/* → Static.API
      "/api": {
        target: "https://localhost:7047",
        changeOrigin: true,
        secure: false,
      },
      // Back-office API — /api-bo/* → Static.API (same host, different prefix)
      "/api-bo": {
        target: "https://localhost:7047",
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    outDir: "dist",
    // Not shipped: they would publish the whole original source next to the bundle.
    sourcemap: false,
  },
});
