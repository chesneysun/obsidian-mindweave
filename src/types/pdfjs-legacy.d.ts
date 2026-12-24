declare module "pdfjs-dist/legacy/build/pdf.mjs" {
  export interface PdfTextItem {
    str: string;
    hasEOL?: boolean;
    height?: number;
    width?: number;
    transform?: number[];
  }

  export interface PdfTextContent {
    items: Array<PdfTextItem | { str?: string; hasEOL?: boolean }>;
  }

  export interface PdfPageProxy {
    getTextContent(options?: Record<string, unknown>): Promise<PdfTextContent>;
  }

  export interface PdfDocumentProxy {
    numPages: number;
    getPage(pageNumber: number): Promise<PdfPageProxy>;
  }

  export interface PdfLoadingTask {
    promise: Promise<PdfDocumentProxy>;
    destroy(): Promise<void>;
  }

  export const GlobalWorkerOptions: { workerSrc: string; workerPort?: unknown };
  export function getDocument(options: Record<string, unknown>): PdfLoadingTask;
}
