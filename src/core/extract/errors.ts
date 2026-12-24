export class ExtractionError extends Error {
  readonly code: string;
  readonly hint?: string;
  constructor(code: string, message: string, hint?: string) {
    super(message);
    this.name = "ExtractionError";
    this.code = code;
    this.hint = hint;
  }
}

export class UnsupportedFileError extends ExtractionError {
  constructor(extension: string) {
    super(
      "UNSUPPORTED_FILE",
      `v0.1 支持 PDF 与 DOCX，暂不支持 ${extension || "未知"} 文件。`,
      "请先另存为有文本层的 PDF 或 DOCX。",
    );
    this.name = "UnsupportedFileError";
  }
}
