import * as fs from "node:fs/promises";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { extractDocument } from "../src/core/extract";
import { normalizeOutline } from "../src/core/outline";
import { analyzeCoverage } from "../src/core/coverage";
import { renderMindWeaveNote } from "../src/core/render-markdown";
import { buildManifest, renderCoverageReport } from "../src/core/report";
import { slugifyTitle } from "../src/core/text";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = path.join(root, "examples", "source-docs", "学习科学：把努力用在记忆的关键处.docx");
const referencePath = path.join(root, "examples", "reference", "学习科学.outline.json");
const vault = path.join(root, "examples", "demo-vault");
const pdfjsRoot = path.join(root, "node_modules", "pdfjs-dist");

async function main(): Promise<void> {
  const source = await extractDocument("学习科学：把努力用在记忆的关键处.docx", new Uint8Array(await fs.readFile(sourcePath)), {
    workerSrc: pathToFileURL(path.join(pdfjsRoot, "legacy", "build", "pdf.worker.mjs")).href,
    cMapUrl: `${path.join(pdfjsRoot, "cmaps").replace(/\\/gu, "/")}/`,
    standardFontDataUrl: `${path.join(pdfjsRoot, "standard_fonts").replace(/\\/gu, "/")}/`,
  });
  const raw: unknown = JSON.parse(await fs.readFile(referencePath, "utf8"));
  const normalized = normalizeOutline(raw, source, { fallbackTitle: "学习科学" });
  const coverage = analyzeCoverage(source, normalized);
  if (coverage.unexplainedIds.length || normalized.warnings.length) {
    console.error("Reference outline did not validate cleanly:", {
      unexplained: coverage.unexplainedIds,
      warnings: normalized.warnings,
    });
    process.exitCode = 1;
  }
  const createdAt = "2026-12-23T15:40:00.000Z";
  const manifest = buildManifest(source, normalized.outline, coverage, normalized.warnings, {
    version: "0.1.0",
    createdAt,
    provider: "reference-fixture",
    endpoint: "local-reference",
    model: "hand-authored-reference",
  });
  const meta = {
    sourceName: source.name,
    sourceKind: source.kind,
    sourceHash: source.hash,
    sourceSize: source.size,
    pageCount: source.pageCount,
    createdAt,
    version: "0.1.0",
    nodeCount: normalized.stats.nodeCount,
    coverageAccounted: coverage.accountedBlockCount,
    coverageTotal: coverage.totalBlocks,
  };
  const note = renderMindWeaveNote(normalized.outline, meta);
  const report = renderCoverageReport(source, normalized.outline, coverage, normalized.warnings);
  const title = slugifyTitle(normalized.outline.title);
  const noteDir = path.join(vault, "MindWeave");
  const reportDir = path.join(noteDir, "Reports");
  await fs.mkdir(reportDir, { recursive: true });
  await fs.writeFile(path.join(noteDir, `${title}.md`), note.markdown, "utf8");
  await fs.writeFile(path.join(reportDir, `${title}.report.md`), report, "utf8");
  await fs.writeFile(path.join(reportDir, `${title}.manifest.json`), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({ title, nodes: normalized.stats.nodeCount, coverage }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
