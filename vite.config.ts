import { defineConfig } from "vite";
export default defineConfig({
  root: "site",
  base: "./",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 600,
    // One entry bundle with no dynamic imports needs no preload polyfill.
    modulePreload: { polyfill: false },
  },
});
