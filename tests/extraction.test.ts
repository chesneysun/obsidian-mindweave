import { beforeAll, describe, expect, it } from "vitest";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { extractDocument, ExtractionError, UnsupportedFileError, fileExtension } from "../src/core/extract";
import type { PdfExtractorOptions } from "../src/core/extract/pdf";
import type { SourceDocument } from "../src/core/types";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pdfjsRoot = path.join(root, "node_modules", "pdfjs-dist");
const options: PdfExtractorOptions = {
  workerSrc: pathToFileURL(path.join(pdfjsRoot, "legacy", "build", "pdf.worker.mjs")).href,
  cMapUrl: `${path.join(pdfjsRoot, "cmaps").replace(/\\/gu, "/")}/`,
  standardFontDataUrl: `${path.join(pdfjsRoot, "standard_fonts").replace(/\\/gu, "/")}/`,
};
const baseName = "学习科学：把努力用在记忆的关键处";

let pdf: SourceDocument;
let docx: SourceDocument;

beforeAll(async () => {
  const [pdfBytes, docxBytes] = await Promise.all([
    fs.readFile(path.join(root, "examples", "source-docs", `${baseName}.pdf`)),
    fs.readFile(path.join(root, "examples", "source-docs", `${baseName}.docx`)),
  ]);
  pdf = await extractDocument(`${baseName}.pdf`, new Uint8Array(pdfBytes), options);
  docx = await extractDocument(`${baseName}.docx`, new Uint8Array(docxBytes), options);
}, 120000);

describe("PDF extraction", () => {
  it("extracts a page-addressable block list without scanned/OCR claims", () => {
    expect(pdf.kind).toBe("pdf");
    expect(pdf.pageCount).toBe(2);
    expect(pdf.blocks.length).toBeGreaterThan(30);
    expect(pdf.blocks.every((block) => typeof block.page === "number")).toBe(true);
    expect(new Set(pdf.blocks.map((block) => block.id)).size).toBe(pdf.blocks.length);
    expect(pdf.warnings.some((warning) => warning.code === "PDF_LAYOUT_HEURISTIC")).toBe(true);
  });

  it("recovers headings, list items, and paragraphs while dropping page-number footers", () => {
    const texts = pdf.blocks.map((block) => block.text);
    expect(texts).toContain("学习科学：把努力用在记忆的关键处");
    expect(texts).toContain("一、为什么学完就忘");
    expect(texts).toContain("二、提取练习：先想，再看");
    expect(texts.some((text) => text.startsWith("•"))).toBe(false);
    expect(pdf.blocks.some((block) => block.kind === "listItem" && block.text.startsWith("步骤一"))).toBe(true);
    expect(pdf.blocks.some((block) => block.text.includes("每 3 分钟") || block.text.includes("三分钟"))).toBe(true);
    expect(texts.some((text) => /第\s*\d+\s*页/u.test(text))).toBe(false);
    expect(texts.join("\n")).not.toContain("MindWeave 原创示例");
  });

  it("preserves table-row text and the closing line", () => {
    const joined = pdf.blocks.map((block) => block.text).join("\n");
    expect(joined).toContain("时间 行动");
    expect(joined).toContain("学习后立即 合上材料写 5 个要点");
    expect(joined).toContain("术语 简短解释");
    expect(joined).toContain("记住：让学习变难一点的方法");
  });

  it("produces a deterministic content hash", () => {
    expect(pdf.hash).toMatch(/^[a-f0-9]{64}$/u);
    expect(pdf.hash).not.toBe(docx.hash);
  });
});

describe("DOCX extraction", () => {
  it("keeps semantic headings, list nesting and table rows", () => {
    expect(docx.kind).toBe("docx");
    expect(docx.pageCount).toBeUndefined();
    expect(docx.blocks.length).toBeGreaterThan(30);
    expect(docx.blocks[0]?.kind).toBe("heading");
    expect(docx.blocks[0]?.text).toBe(baseName);
    expect(docx.blocks.find((block) => block.text === "一、为什么学完就忘")?.kind).toBe("heading");
    expect(docx.blocks.find((block) => block.text.includes("步骤一"))?.kind).toBe("listItem");
    const tableRows = docx.blocks.filter((block) => block.kind === "tableRow").map((block) => block.text);
    expect(tableRows).toContain("时间 | 行动");
    expect(tableRows).toContain("提取练习 | 先主动回忆，再核对原文");
    expect(docx.warnings.some((warning) => warning.code === "DOCX_NO_PAGES")).toBe(true);
    expect(docx.warnings.some((warning) => warning.code === "DOCX_IMAGES_SKIPPED")).toBe(false);
  });

  it("has stable d-b### ids", () => {
    expect(docx.blocks[0]?.id).toBe("d-b001");
    expect(docx.blocks.at(-1)?.id).toBe(`d-b${String(docx.blocks.length).padStart(3, "0")}`);
  });

  it("is close in content length to the PDF extraction", () => {
    const pdfChars = pdf.blocks.reduce((sum, block) => sum + block.text.length, 0);
    const docxChars = docx.blocks.reduce((sum, block) => sum + block.text.length, 0);
    expect(Math.abs(pdfChars - docxChars)).toBeLessThan(200);
  });
});

describe("input errors", () => {
  it("rejects unsupported extensions with an actionable error", async () => {
    expect(fileExtension("a.PDF")).toBe("pdf");
    await expect(extractDocument("notes.md", new Uint8Array([1, 2, 3]), options)).rejects.toBeInstanceOf(UnsupportedFileError);
  });

  it("rejects an empty file before parsing", async () => {
    await expect(extractDocument("empty.pdf", new Uint8Array(), options)).rejects.toBeInstanceOf(ExtractionError);
  });

  it("rejects an invalid PDF as a PDF_OPEN_FAILED extraction error", async () => {
    await expect(extractDocument("bad.pdf", new Uint8Array([1, 2, 3, 4]), options)).rejects.toMatchObject({ code: "PDF_OPEN_FAILED" });
  });
});
