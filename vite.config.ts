/// <reference types="vitest/config" />
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// The app CSS must not block the first paint: until React mounts, the screen is
// the inline-styled boot splash. Load the stylesheet as a preload that applies
// itself; src/main.tsx keeps the splash up until it has loaded (no unstyled flash).
const nonBlockingAppCss: Plugin = {
  name: "non-blocking-app-css",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler: (html) =>
      html.replace(
        /<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/,
        `<link rel="preload" as="style" crossorigin href="$1" data-app-css onload="this.onload=null;this.rel='stylesheet'">` +
          `<noscript><link rel="stylesheet" crossorigin href="$1"></noscript>`,
      ),
  },
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), nonBlockingAppCss],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    manifest: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/scheduler/")
          ) {
            return "react-vendor";
          }
          // Motion is a large, rarely-changing animation runtime shared by every
          // route; a dedicated chunk keeps the app entry under the 500 kB budget
          // and lets browsers cache it across deploys.
          if (
            id.includes("node_modules/motion/") ||
            id.includes("node_modules/framer-motion/") ||
            id.includes("node_modules/motion-dom/") ||
            id.includes("node_modules/motion-utils/")
          ) {
            return "motion-vendor";
          }
        },
      },
    },
  },
  test: {
    setupFiles: ["./src/test-setup.ts"],
  },
  server: {
    proxy: {
      "/api": {
        // VITE_PROXY_TARGET lets `vite preview` measure a production build
        // against a deployed API; the default is the local backend.
        target: process.env.VITE_PROXY_TARGET || "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
});
