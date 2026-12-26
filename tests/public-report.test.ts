import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { createServer } from "vite";

test("Vite serves the current report at the relative link under its configured base", async (t) => {
  const report = await readFile(new URL("../docs/research/deodorant-report.md", import.meta.url));
  for (const base of ["./", "/BalancedBatches/"]) {
    await t.test(base, async () => {
      const server = await createServer({
        base,
        logLevel: "silent",
        optimizeDeps: { noDiscovery: true, include: [] },
        server: { host: "127.0.0.1", port: 0, ws: false },
      });
      try {
        await server.listen();
        const address = server.httpServer?.address();
        assert.ok(address && typeof address === "object");
        const homeUrl = new URL(server.config.base, `http://127.0.0.1:${address.port}`);
        const headers = { Accept: "text/html" };
        const home = await fetch(homeUrl, { headers });
        assert.equal(home.status, 200);
        const link = (await home.text()).match(/href="(\.\/deodorant-research\.md)"/);
        assert.ok(link);
        const reportUrl = new URL(link[1], homeUrl);
        reportUrl.searchParams.set("download", "1");

        const response = await fetch(reportUrl, { headers });
        assert.equal(response.status, 200);
        assert.match(response.headers.get("content-type") ?? "", /^text\/plain\b/);
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), report);

        const head = await fetch(reportUrl, { method: "HEAD", headers });
        assert.equal(head.status, 200);
        assert.equal(head.headers.get("content-length"), String(report.length));
        assert.equal(await head.text(), "");
      } finally {
        await server.close();
      }
    });
  }
});
