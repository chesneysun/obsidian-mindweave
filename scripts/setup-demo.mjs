// Refresh the prebuilt MindWeave files inside the committed demo vault after `pnpm build`.
// The demo's data.json (API endpoint, no key) is intentionally preserved.
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const built = path.join(root, "dist", "mindweave");
const demo = path.join(root, "examples", "demo-vault");
const plugin = path.join(demo, ".obsidian", "plugins", "mindweave");

try {
  await fs.access(path.join(built, "main.js"));
} catch {
  console.error("dist/mindweave/main.js is missing. Run `pnpm build` first.");
  process.exitCode = 1;
  throw new Error("build output missing");
}

await fs.mkdir(plugin, { recursive: true });
const keep = new Set(["data.json"]);
for (const entry of await fs.readdir(built, { withFileTypes: true })) {
  if (keep.has(entry.name)) continue;
  await fs.cp(path.join(built, entry.name), path.join(plugin, entry.name), { recursive: true, force: true });
}

const communityPath = path.join(demo, ".obsidian", "community-plugins.json");
let community = ["mindweave", "living-mindmap"];
try {
  const existing = JSON.parse(await fs.readFile(communityPath, "utf8"));
  if (Array.isArray(existing)) community = [...new Set([...existing, "mindweave", "living-mindmap"])];
} catch {
  // Write the default list below.
}
await fs.mkdir(path.dirname(communityPath), { recursive: true });
await fs.writeFile(communityPath, `${JSON.stringify(community, null, 2)}\n`, "utf8");

try {
  await fs.access(path.join(demo, ".obsidian", "plugins", "living-mindmap", "main.js"));
  console.log("Demo vault refreshed. MindWeave and bundled Living Mindmap 0.2.4 are present.");
} catch {
  console.warn("Demo vault refreshed, but the optional Living Mindmap companion is missing.");
}
