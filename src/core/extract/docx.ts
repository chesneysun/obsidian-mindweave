import mammoth from "mammoth";
import { parse as parseHtml, type Node, type HTMLElement } from "node-html-parser";
import { ExtractionError } from "./errors";
import type { SourceBlock, SourceWarning } from "../types";
import { clampText } from "../text";

export interface DocxExtraction {
  blocks: SourceBlock[];
  warnings: SourceWarning[];
}

function textOf(node: Node): string {
  return (node.textContent ?? "").replace(/\u00a0/gu, " ").replace(/\s+/gu, " ").trim();
}

function elementTag(node: Node): string {
  return (node as HTMLElement).rawTagName?.toLowerCase() ?? "";
}

function isElement(node: Node): node is HTMLElement {
  return typeof (node as HTMLElement).rawTagName === "string";
}

/**
 * Mammoth turns DOCX into semantic HTML (h1–h6, p, ul/ol/li, table).
 * We keep those semantics as block metadata so the model receives explicit
 * heading/list levels instead of a flattened pile of paragraphs.
 */
export async function extractDocx(name: string, bytes: Uint8Array): Promise<DocxExtraction> {
  const warnings: SourceWarning[] = [];
  let html = "";
  const messages: Array<{ type?: string; message?: string }> = [];
  try {
    const result = await mammoth.convertToHtml({ buffer: Buffer.from(bytes) });
    html = result.value;
    messages.push(...result.messages);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ExtractionError(
      "DOCX_READ_FAILED",
      `无法读取 DOCX：${message}`,
      "请确认是未加密的 .docx（不是旧版 .doc），并尝试用 Word 重新另存为 .docx。",
    );
  }

  const root = parseHtml(html);
  const blocks: Array<Omit<SourceBlock, "id" | "order">> = [];

  const pushText = (kind: SourceBlock["kind"], text: string, level?: number): void => {
    if (!text) return;
    blocks.push({ kind, text, ...(level !== undefined ? { level } : {}) });
  };

  const emitList = (listElement: HTMLElement, depth: number): void => {
    for (const child of listElement.childNodes) {
      if (!isElement(child) || elementTag(child) !== "li") continue;
      const directParts: string[] = [];
      const nestedLists: HTMLElement[] = [];
      for (const liChild of child.childNodes) {
        if (isElement(liChild) && (elementTag(liChild) === "ul" || elementTag(liChild) === "ol")) {
          nestedLists.push(liChild);
        } else {
          directParts.push(liChild.textContent ?? "");
        }
      }
      pushText("listItem", directParts.join("").replace(/\s+/gu, " ").trim(), depth);
      for (const nested of nestedLists) emitList(nested, depth + 1);
    }
  };

  const visit = (node: Node): void => {
    if (!isElement(node)) return;
    const tag = elementTag(node);
    const heading = tag.match(/^h([1-6])$/u);
    if (heading) {
      pushText("heading", textOf(node), Number(heading[1]));
      return;
    }
    if (tag === "p") {
      pushText("paragraph", textOf(node));
      return;
    }
    if (tag === "ul" || tag === "ol") {
      emitList(node, 1);
      return;
    }
    if (tag === "table") {
      for (const row of node.querySelectorAll("tr")) {
        const cells = row
          .querySelectorAll("th, td")
          .map((cell) => textOf(cell).replace(/\|/gu, "\\|"));
        if (cells.some(Boolean)) pushText("tableRow", cells.join(" | "));
      }
      return;
    }
    if (tag === "blockquote") {
      pushText("paragraph", textOf(node));
      return;
    }
    for (const child of node.childNodes) visit(child);
  };

  for (const child of root.childNodes) visit(child);

  if (blocks.length && blocks.every((block) => block.kind === "paragraph" && block.text.length < 80)) {
    warnings.push({
      code: "DOCX_NO_SEMANTIC_HEADINGS",
      message: "没有识别到 Word 的标题样式；结构将主要由模型按内容重建。",
    });
  }
  if (root.querySelectorAll("img").length) {
    warnings.push({
      code: "DOCX_IMAGES_SKIPPED",
      message: "v0.1 暂不分析 Word 内嵌图片与图表；如关键规则只在图中，请先补充文字或等待图片理解版本。",
    });
  }
  if (messages.length) {
    warnings.push({
      code: "DOCX_CONVERSION_NOTES",
      message: `Mammoth 转换提示 ${messages.length} 条：${clampText(messages.slice(0, 3).map((item) => item.message ?? "").join("；"), 260)}`,
    });
  }
  warnings.push({
    code: "DOCX_NO_PAGES",
    message: "DOCX 没有稳定页码；v0.1 的来源定位到提取块编号，而不是页码。",
  });

  const textLength = blocks.reduce((sum, block) => sum + block.text.replace(/\s+/gu, "").length, 0);
  if (textLength < 10) {
    throw new ExtractionError("DOCX_EMPTY", "没有从这份 DOCX 中提取到可用的文字内容。");
  }

  return {
    blocks: blocks.map((block, index) => ({
      ...block,
      id: `d-b${String(index + 1).padStart(3, "0")}`,
      order: index,
    })),
    warnings,
  };
}
