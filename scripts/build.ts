import { copyFile } from "node:fs/promises";
import { build } from "vite";
await build();
await copyFile("docs/research/deodorant-report.md", "dist/deodorant-research.md");
for (const file of ["LICENSE", "CC0-1.0.txt", "NOTICE"]) {
  await copyFile(file, `dist/${file}`);
}
console.log("Built dist with local assets, the current report, and license files.");
