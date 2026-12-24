import { extractPdf, type PdfExtractorOptions } from "./pdf";
import { extractDocx } from "./docx";
import { ExtractionError, UnsupportedFileError } from "./errors";
import { sha256Hex } from "../hash";
import type { SourceDocument, SourceWarning } from "../types";

export interface ExtractOptions extends PdfExtractorOptions {}

export function fileExtension(name: string): string {
  const index = name.lastIndexOf(".");
  return index >= 0 ? name.slice(index + 1).toLowerCase() : "";
}

export async function extractDocument(
  name: string,
  input: ArrayBuffer | Uint8Array,
  options: ExtractOptions,
): Promise<SourceDocument> {
  const bytes = input instanceof Uint8Array ? new Uint8Array(input) : new Uint8Array(input);
  if (!bytes.byteLength) throw new ExtractionError("EMPTY_FILE", "文件是空的。");
  const extension = fileExtension(name);
  if (extension !== "pdf" && extension !== "docx") throw new UnsupportedFileError(extension);

  const hash = await sha256Hex(bytes);
  const warnings: SourceWarning[] = [];
  let blocks;
  let pageCount: number | undefined;

  if (extension === "pdf") {
    const extracted = await extractPdf(name, bytes, options);
    blocks = extracted.blocks;
    pageCount = extracted.pageCount;
    warnings.push(...extracted.warnings);
  } else {
    const extracted = await extractDocx(name, bytes);
    blocks = extracted.blocks;
    warnings.push(...extracted.warnings);
  }

  if (!blocks.length) {
    throw new ExtractionError(
      "NO_CONTENT",
      "没有提取到可用于生成导图的内容。",
      extension === "pdf" ? "如果这是扫描件，请先 OCR；v0.1 只支持文本层。" : "请检查文档是否为空。",
    );
  }

  return {
    name,
    kind: extension,
    size: bytes.byteLength,
    hash,
    blocks,
    pageCount,
    warnings,
  };
}

export { ExtractionError, UnsupportedFileError } from "./errors";
