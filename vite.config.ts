import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const report = {
  fileName: "deodorant-research.md",
  path: fileURLToPath(new URL("./docs/research/deodorant-report.md", import.meta.url)),
};
const publicDocuments = [
  report,
  ...["LICENSE", "CC0-1.0.txt", "NOTICE"].map((fileName) => ({
    fileName,
    path: fileURLToPath(new URL(fileName, import.meta.url)),
  })),
];

export default defineConfig({
  root: "site",
  base: "./",
  plugins: [
    {
      name: "balanced-batches-public-documents",
      configureServer(server) {
        const reportUrl = `${server.config.base}${report.fileName}`;
        server.middlewares.use(async (request, response, next) => {
          if (
            request.url?.split("?", 1)[0] !== reportUrl ||
            (request.method !== "GET" && request.method !== "HEAD")
          ) {
            next();
            return;
          }
          try {
            const contents = await readFile(report.path);
            response.setHeader("Content-Type", "text/plain; charset=utf-8");
            response.setHeader("Content-Length", contents.length);
            response.end(request.method === "HEAD" ? undefined : contents);
          } catch (error) {
            next(error);
          }
        });
      },
      buildStart() {
        for (const { path } of publicDocuments) this.addWatchFile(path);
      },
      async generateBundle() {
        const contents = await Promise.all(publicDocuments.map(({ path }) => readFile(path)));
        for (const [index, { fileName }] of publicDocuments.entries()) {
          this.emitFile({ type: "asset", fileName, source: contents[index] });
        }
      },
    },
  ],
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 600,
    // One entry bundle with no dynamic imports needs no preload polyfill.
    modulePreload: { polyfill: false },
  },
});
