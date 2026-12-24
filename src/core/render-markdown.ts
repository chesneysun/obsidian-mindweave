import { cleanNodeTitle, clampText } from "./text";
import type { MindWeaveOutline, NoteMetadata, OutlineNode } from "./types";

function yamlString(value: string): string {
  // JSON double-quoted strings are valid YAML scalars and safely escape newlines/quotes.
  return JSON.stringify(value);
}

export function renderFrontmatter(meta: NoteMetadata): string {
  const lines = [
    "---",
    "mindweave: " + yamlString(meta.version),
    "mindweave_source: " + yamlString(meta.sourceName),
    "mindweave_source_kind: " + yamlString(meta.sourceKind),
    "mindweave_source_hash: " + yamlString(meta.sourceHash),
    "mindweave_source_size: " + String(meta.sourceSize),
    ...(meta.pageCount !== undefined ? ["mindweave_source_pages: " + String(meta.pageCount)] : []),
    "mindweave_created: " + yamlString(meta.createdAt),
    "mindweave_nodes: " + String(meta.nodeCount),
    "mindweave_coverage: " + yamlString(`${meta.coverageAccounted}/${meta.coverageTotal}`),
    "tags:",
    "  - mindweave",
    "---",
  ];
  return lines.join("\n");
}

/**
 * Render a tree as the Markdown subset supported by Living Mindmap and by
 * Obsidian's native nested-list folding: one H1 root followed by indented
 * unordered list items. No paragraphs or headings appear below the root.
 */
export function renderMindMapBody(outline: Pick<MindWeaveOutline, "title" | "nodes">): string {
  const lines: string[] = [`# ${cleanNodeTitle(outline.title) || "MindWeave 导图"}`];
  const walk = (nodes: OutlineNode[], depth: number): void => {
    for (const node of nodes) {
      lines.push(`${"    ".repeat(depth)}- ${cleanNodeTitle(node.title)}`);
      walk(node.children, depth + 1);
    }
  };
  walk(outline.nodes, 0);
  return lines.join("\n");
}

export interface RenderNoteResult {
  markdown: string;
  title: string;
}

export function renderMindWeaveNote(
  outline: MindWeaveOutline,
  meta: NoteMetadata,
): RenderNoteResult {
  const title = cleanNodeTitle(outline.title) || "MindWeave 导图";
  const body = renderMindMapBody({ title, nodes: outline.nodes });
  return {
    title,
    markdown: `${renderFrontmatter(meta)}\n\n${body}\n`,
  };
}

export function renderPreviewTree(nodes: OutlineNode[], maxNodes = 40): string {
  const lines: string[] = [];
  let emitted = 0;
  const walk = (list: OutlineNode[], depth: number): void => {
    for (const node of list) {
      if (emitted >= maxNodes) return;
      lines.push(`${"  ".repeat(depth)}${node.title}`);
      emitted += 1;
      walk(node.children, depth + 1);
    }
  };
  walk(nodes, 0);
  if (emitted >= maxNodes) lines.push(`…（预览仅显示前 ${maxNodes} 个主题）`);
  return lines.join("\n");
}

export function markdownExcerpt(text: string, maxChars = 140): string {
  return clampText(text.replace(/\s+/gu, " ").trim(), maxChars).replace(/\|/gu, "\\|").replace(/\r?\n/gu, " ");
}
