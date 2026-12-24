export type SourceKind = "pdf" | "docx";

export type SourceBlockKind =
  | "heading"
  | "paragraph"
  | "listItem"
  | "tableRow"
  | "caption"
  | "footnote";

export interface SourceWarning {
  code: string;
  message: string;
  page?: number;
  blockId?: string;
}

export interface SourceBlock {
  /** Stable within this extraction, e.g. p12-b03 or d-b007. */
  id: string;
  order: number;
  kind: SourceBlockKind;
  text: string;
  page?: number;
  /** Heading level or list depth when known. */
  level?: number;
}

export interface SourceDocument {
  name: string;
  kind: SourceKind;
  size: number;
  hash: string;
  blocks: SourceBlock[];
  pageCount?: number;
  warnings: SourceWarning[];
  truncated?: boolean;
}

export const NODE_KINDS = [
  "section",
  "concept",
  "term",
  "rule",
  "requirement",
  "condition",
  "effect",
  "exception",
  "example",
  "comparison",
  "note",
] as const;

export type NodeKind = (typeof NODE_KINDS)[number];

export interface OutlineNode {
  /** Stable path-derived id for manifests and future review tooling. */
  id: string;
  title: string;
  kind: NodeKind;
  sourceRefs: string[];
  children: OutlineNode[];
}

export interface OmittedItem {
  sourceRefs: string[];
  reason: string;
}

export interface MindWeaveOutline {
  title: string;
  nodes: OutlineNode[];
  omitted: OmittedItem[];
}

export interface OutlineWarning {
  code: string;
  message: string;
  nodeId?: string;
}

export interface NormalizedOutline {
  outline: MindWeaveOutline;
  warnings: OutlineWarning[];
  unknownReferencedIds: string[];
  invalidOmittedIds: string[];
  stats: {
    nodeCount: number;
    maxDepth: number;
    referencedBlockCount: number;
  };
}

export interface CoverageReport {
  totalBlocks: number;
  referencedBlockCount: number;
  omittedBlockCount: number;
  accountedBlockCount: number;
  accountedPercent: number;
  referencedIds: string[];
  omittedIds: string[];
  unexplainedIds: string[];
  unknownReferencedIds: string[];
  invalidOmittedIds: string[];
  omittedButReferencedIds: string[];
  duplicateIds: string[];
}

export interface NoteMetadata {
  sourceName: string;
  sourceKind: SourceKind;
  sourceHash: string;
  sourceSize: number;
  pageCount?: number;
  createdAt: string;
  version: string;
  nodeCount: number;
  coverageAccounted: number;
  coverageTotal: number;
}

export interface GenerationManifest {
  version: string;
  createdAt: string;
  source: {
    name: string;
    kind: SourceKind;
    size: number;
    hash: string;
    pageCount?: number;
    truncated?: boolean;
    warnings: SourceWarning[];
    blocks: SourceBlock[];
  };
  outline: MindWeaveOutline;
  coverage: CoverageReport;
  warnings: OutlineWarning[];
  generation: {
    provider: string;
    endpoint: string;
    model: string;
  };
}

export interface ProviderConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  maxOutputTokens: number;
  temperature?: number;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ProviderUsage {
  inputTokens?: number;
  outputTokens?: number;
}

export interface ProviderResponse {
  content: string;
  usage?: ProviderUsage;
  model?: string;
}
