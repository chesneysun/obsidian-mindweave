import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import { ExtractionError } from "./errors";
import type { SourceBlock, SourceWarning } from "../types";
import { clampText } from "../text";

export interface PdfExtractorOptions {
  /** file:// URL of pdf.worker.mjs/min.mjs shipped beside the plugin. */
  workerSrc: string;
  /** Optional local directories used by PDF.js for CJK maps and standard fonts. */
  cMapUrl?: string;
  standardFontDataUrl?: string;
}

export interface PdfExtraction {
  blocks: SourceBlock[];
  pageCount: number;
  warnings: SourceWarning[];
}

interface Line {
  text: string;
  y: number;
  height: number;
  kind: "heading" | "body";
  level?: number;
}

interface TextItemLike {
  str?: string;
  hasEOL?: boolean;
  height?: number;
  transform?: number[];
}

function median(values: number[]): number {
  if (!values.length) return 12;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 12;
}

function isPageNumberLine(text: string): boolean {
  if (text.length > 42) return false;
  return (
    /(?:^|[·|｜—\-]\s*)第\s*\d{1,4}\s*页\s*$/u.test(text) ||
    /^[-—–]\s*\d{1,4}\s*[-—–]$/u.test(text)
  );
}

function headingInfo(text: string, height: number, medianHeight: number): Pick<Line, "kind" | "level"> {
  const compact = text.replace(/\s+/gu, "");
  const isLarge = height > medianHeight * 1.16;
  if (/^第[一二三四五六七八九十百千万零〇\d]+章/u.test(compact) || (isLarge && /^第.+编/u.test(compact))) {
    return { kind: "heading", level: 1 };
  }
  if (/^第[一二三四五六七八九十百千万零〇\d]+节/u.test(compact)) {
    return { kind: "heading", level: 2 };
  }
  if (isLarge && (compact.length <= 50 || /^[一二三四五六七八九十]+、/u.test(compact))) {
    return { kind: "heading", level: /^[一二三四五六七八九十]+、/u.test(compact) ? 3 : 2 };
  }
  if (/^[一二三四五六七八九十]+、/u.test(compact)) return { kind: "heading", level: 3 };
  if (/^（[一二三四五六七八九十]+）/u.test(compact)) return { kind: "heading", level: 4 };
  return { kind: "body" };
}

function joinsWithoutSpace(previous: string): boolean {
  return /[\u3400-\u9fff，、；：,;:]$/u.test(previous);
}

function appendWrapped(previous: string, next: string): string {
  if (!previous) return next;
  if (previous.endsWith("-") && /^[a-z]/u.test(next)) return previous.slice(0, -1) + next;
  if (joinsWithoutSpace(previous)) return previous + next;
  return `${previous} ${next}`;
}

function buildLines(items: TextItemLike[], medianHeight: number, pageNumber: number): Line[] {
  const rawLines: Array<{ text: string; y: number; height: number }> = [];
  let parts: string[] = [];
  let y: number | undefined;
  let height = 0;

  const flush = (): void => {
    const text = parts.join("").replace(/\u00ad/gu, "").replace(/\s+/gu, " ").trim();
    if (text) rawLines.push({ text, y: y ?? 0, height: height || medianHeight });
    parts = [];
    y = undefined;
    height = 0;
  };

  for (const item of items) {
    const str = typeof item.str === "string" ? item.str : "";
    const itemHeight = item.height && item.height > 0 ? item.height : 0;
    const itemY = item.transform?.[5];
    if (str && y !== undefined && typeof itemY === "number") {
      const expectedHeight = height || medianHeight;
      if (Math.abs(itemY - y) > Math.max(2, expectedHeight * 0.55)) flush();
    }
    if (str) {
      parts.push(str);
      if (y === undefined && typeof itemY === "number") y = itemY;
      height = Math.max(height, itemHeight);
    }
    if (item.hasEOL) flush();
  }
  flush();

  // A page number is layout furniture, not knowledge content. Remove it before block ids.
  const filtered = rawLines.filter((line, index) => {
    if (!isPageNumberLine(line.text)) return true;
    const isEdge = index <= 1 || index >= rawLines.length - 2;
    return !isEdge;
  });

  // Normalize tiny superscript/subscript-like OCR artifacts into body height for grouping.
  return filtered.map((line) => {
    const info = headingInfo(line.text, line.height, medianHeight);
    return { ...line, ...info };
  });
}

function blocksForPage(lines: Line[], pageNumber: number): SourceBlock[] {
  const blocks: Array<Omit<SourceBlock, "order" | "id">> = [];
  const medianHeight = median(lines.map((line) => line.height).filter((value) => value > 0)) || 12;
  let paragraph = "";
  let paragraphKind: "paragraph" | "listItem" = "paragraph";
  let previous: Line | undefined;

  const flushParagraph = (): void => {
    const text = paragraph.trim().replace(/^[•·\-]\s*/u, "");
    if (text) blocks.push({ kind: paragraphKind, text, page: pageNumber });
    paragraph = "";
    paragraphKind = "paragraph";
    previous = undefined;
  };

  for (const line of lines) {
    if (line.kind === "heading") {
      flushParagraph();
      blocks.push({ kind: "heading", text: line.text, page: pageNumber, level: line.level });
      continue;
    }

    const tiny = line.height > 0 && line.height < medianHeight * 0.78;
    if (tiny) {
      flushParagraph();
      blocks.push({ kind: "footnote", text: line.text, page: pageNumber });
      continue;
    }

    const looksLikeListItem = /^(?:[（(]?\d{1,2}[）).、]|[-•·]|[①②③④⑤⑥⑦⑧⑨⑩])/u.test(line.text);
    const sentenceEnded = previous ? /[。！？!?]\s*$/u.test(previous.text) : true;
    const verticalGap = previous ? Math.abs(previous.y - line.y) : Infinity;
    const sameParagraph =
      Boolean(previous) &&
      !looksLikeListItem &&
      !sentenceEnded &&
      verticalGap <= Math.max(medianHeight * 1.9, 22);

    if (sameParagraph && previous) {
      paragraph = appendWrapped(paragraph, line.text);
    } else {
      flushParagraph();
      paragraph = line.text;
      paragraphKind = looksLikeListItem ? "listItem" : "paragraph";
    }
    previous = line;
  }
  flushParagraph();

  return blocks.map((block, index) => ({
    ...block,
    id: `p${pageNumber}-b${String(index + 1).padStart(2, "0")}`,
    order: 0,
  }));
}

/**
 * Extract a page-addressable block list from the text layer of a PDF.
 * v0.1 intentionally does not pretend to OCR scanned pages.
 */
export async function extractPdf(
  name: string,
  bytes: Uint8Array,
  options: PdfExtractorOptions,
): Promise<PdfExtraction> {
  if (!options.workerSrc) {
    throw new ExtractionError("PDF_WORKER_MISSING", "PDF 解析组件未就绪：缺少 pdf.worker 路径。");
  }
  GlobalWorkerOptions.workerSrc = options.workerSrc;

  const task = getDocument({
    data: new Uint8Array(bytes),
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
    ...(options.cMapUrl ? { cMapUrl: options.cMapUrl, cMapPacked: true } : {}),
    ...(options.standardFontDataUrl ? { standardFontDataUrl: options.standardFontDataUrl } : {}),
  });

  let pdf;
  try {
    pdf = await task.promise;
  } catch (error) {
    const errorName = error instanceof Error ? error.name : "";
    const message = error instanceof Error ? error.message : String(error);
    if (errorName === "PasswordException") {
      throw new ExtractionError("PDF_ENCRYPTED", "这个 PDF 已加密，无法读取文本。", "请先用合法方式导出无密码版本。");
    }
    throw new ExtractionError("PDF_OPEN_FAILED", `无法打开 PDF：${message}`, "请确认文件未损坏，或尝试重新导出。");
  }

  const warnings: SourceWarning[] = [];
  const blocks: SourceBlock[] = [];
  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const items = content.items as TextItemLike[];
      const heights = items
        .map((item) => item.height ?? 0)
        .filter((value) => value > 0)
        .sort((a, b) => a - b);
      const pageMedian = heights[Math.floor(heights.length / 2)] ?? 12;
      const lines = buildLines(items, pageMedian, pageNumber);
      for (const block of blocksForPage(lines, pageNumber)) {
        blocks.push({ ...block, order: blocks.length });
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ExtractionError("PDF_READ_FAILED", `读取 PDF 文本层失败：${message}`);
  } finally {
    await task.destroy().catch(() => undefined);
  }

  const textLength = blocks.reduce((sum, block) => sum + block.text.replace(/\s+/gu, "").length, 0);
  if (textLength < 20) {
    throw new ExtractionError(
      "PDF_NO_TEXT_LAYER",
      "这个 PDF 没有可用的文字层，可能是扫描件或图片版。",
      "v0.1 暂不内置扫描版 OCR；请先用 OCR 生成可搜索 PDF，或等待后续本地 OCR 组件。",
    );
  }

  if (!blocks.some((block) => block.kind === "paragraph" || block.kind === "listItem")) {
    warnings.push({
      code: "PDF_NO_BODY_PARAGRAPHS",
      message: "PDF 文字层主要是标题或短文本；自动识别可能较粗。",
    });
  }

  if (blocks.length > 900) {
    warnings.push({
      code: "PDF_MANY_BLOCKS",
      message: `共提取 ${blocks.length} 个源块，超过建议的处理规模；超出字符预算的尾部会被截断。`,
    });
  }

  warnings.push({
    code: "PDF_LAYOUT_HEURISTIC",
    message: "PDF 的段落与标题按文字层坐标重建；复杂分栏、文本框与图片内文字可能不完整。",
  });

  // Keep this info available in debug logs without pretending every warning is an error.
  void clampText;
  return { blocks, pageCount: pdf.numPages, warnings };
}
