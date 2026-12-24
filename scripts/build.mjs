import * as esbuild from "esbuild";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "dist", "mindweave");
const watch = process.argv.includes("--watch");

async function copyRuntimeAssets() {
  await fs.mkdir(outDir, { recursive: true });
  const pdfjsRoot = path.join(root, "node_modules", "pdfjs-dist");
  const copies = [
    ["manifest.json", "manifest.json"],
    ["styles.css", "styles.css"],
    ["LICENSE", "LICENSE"],
    ["THIRD_PARTY_NOTICES.md", "THIRD_PARTY_NOTICES.md"],
    [path.join("node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.min.mjs"), "pdf.worker.min.mjs"],
  ];
  for (const [from, to] of copies) {
    try {
      await fs.copyFile(path.join(root, from), path.join(outDir, to));
    } catch (error) {
      if (from === "LICENSE" || from === "THIRD_PARTY_NOTICES.md") {
        console.warn(`Optional distribution file not found yet: ${from}`);
        continue;
      }
      throw error;
    }
  }
  try {
    await fs.cp(path.join(root, "licenses"), path.join(outDir, "licenses"), { recursive: true });
  } catch {
    // The notices are optional in a source-only checkout.
  }
  for (const dir of ["cmaps", "standard_fonts"]) {
    await fs.cp(path.join(pdfjsRoot, dir), path.join(outDir, dir), { recursive: true });
  }
}

const buildOptions = {
  entryPoints: [path.join(root, "src", "main.ts")],
  outfile: path.join(outDir, "main.js"),
  bundle: true,
  external: ["obsidian", "electron"],
  platform: "node",
  format: "cjs",
  target: "es2022",
  sourcemap: watch ? "inline" : false,
  minify: false,
  logLevel: "info",
  define: {
    "process.env.NODE_ENV": JSON.stringify(watch ? "development" : "production"),
  },
};

await copyRuntimeAssets();

if (watch) {
  const context = await esbuild.context(buildOptions);
  await context.watch();
  console.log(`MindWeave watcher running. Output: ${outDir}`);
} else {
  await esbuild.build(buildOptions);
  console.log(`MindWeave build ready: ${outDir}`);
}
