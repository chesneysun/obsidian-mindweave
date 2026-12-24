import { flattenOutline } from "./outline";
import { markdownExcerpt } from "./render-markdown";
import { coverageSummary, getBlockText, getReferencedByNodes } from "./coverage";
import { oneLine } from "./text";
import type {
  CoverageReport,
  GenerationManifest,
  MindWeaveOutline,
  OutlineWarning,
  SourceDocument,
  SourceWarning,
} from "./types";

function summarizeWarnings(warnings: OutlineWarning[]): string {
  if (!warnings.length) return "无结构警告。";
  const groups = new Map<string, OutlineWarning[]>();
  for (const warning of warnings) {
    const list = groups.get(warning.code) ?? [];
    list.push(warning);
    groups.set(warning.code, list);
  }
  const lines: string[] = [];
  for (const [code, list] of groups) {
    lines.push(`- \`${code}\` × ${list.length}：${list[0]?.message ?? ""}`);
  }
  return lines.join("\n");
}

function renderSourceWarnings(warnings: SourceWarning[]): string {
  if (!warnings.length) return "无提取警告。";
  return warnings.map((warning) => `- \`${warning.code}\`：${warning.message}${warning.page ? `（p.${warning.page}）` : ""}`).join("\n");
}

function renderIdList(ids: string[], source: SourceDocument, max = 20): string {
  if (!ids.length) return "无。";
  const shown = ids.slice(0, max);
  const rows = shown.map((id) => {
    const text = getBlockText(source, id);
    const block = source.blocks.find((candidate) => candidate.id === id);
    return `- \`${id}\`${block?.page ? `（p.${block.page}）` : ""} ${markdownExcerpt(text, 160)}`;
  });
  if (ids.length > max) rows.push(`- …另有 ${ids.length - max} 项，见同名 JSON 清单。`);
  return rows.join("\n");
}

export function renderCoverageReport(
  source: SourceDocument,
  outline: MindWeaveOutline,
  coverage: CoverageReport,
  warnings: OutlineWarning[],
): string {
  const flat = flattenOutline(outline);
  const lines: string[] = [];
  lines.push(`# MindWeave 生成报告｜${oneLine(outline.title)}`, "");
  lines.push("> 本报告只保存在本地知识库中，用于复核结构覆盖与来源引用。", "");
  lines.push("## 概览", "");
  lines.push(`- 主题数：**${flat.length}**`);
  lines.push(`- 源块数：**${source.blocks.length}**`);
  lines.push(`- ${coverageSummary(coverage)}`);
  lines.push(`- 源文件：\`${source.name}\`（${source.kind.toUpperCase()}，${source.size} 字节）`);
  lines.push(`- SHA-256：\`${source.hash}\``);
  if (source.pageCount) lines.push(`- 页数：${source.pageCount}`);
  lines.push("");

  if (coverage.unexplainedIds.length) {
    lines.push("## ⚠ 未被任何节点引用、也未明确省略的源块", "");
    lines.push("这些内容没有进入结构说明。请先复核；v0.1 不会自动判定它们是否真正遗漏。", "");
    lines.push(renderIdList(coverage.unexplainedIds, source), "");
  } else {
    lines.push("## 覆盖结果", "", "每一个源块都已被节点引用或明确标记为省略。", "");
  }

  if (outline.omitted.length) {
    lines.push("## 模型明确省略的源块（请复核）", "");
    for (const item of outline.omitted) {
      const ids = item.sourceRefs.join("、");
      const excerpts = item.sourceRefs.map((id) => markdownExcerpt(getBlockText(source, id), 120)).join(" / ");
      lines.push(`- \`${ids}\`：${item.reason}；原文：${excerpts}`);
    }
    lines.push("");
  }

  lines.push("## 结构警告", "", summarizeWarnings(warnings), "");
  lines.push("## 提取警告", "", renderSourceWarnings(source.warnings), "");

  const refsByBlock = getReferencedByNodes(outline);
  lines.push("## 节点 → 来源映射", "");
  for (const node of flat) {
    const refs = node.sourceRefs.length ? node.sourceRefs.map((id) => `\`${id}\``).join(" ") : "（无来源引用）";
    lines.push(`- ${oneLine(node.title)} → ${refs}`);
  }
  lines.push("");
  lines.push("## 源块编号索引", "");
  lines.push("| 源块 | 类型 | 页 | 摘录 | 引用次数 |");
  lines.push("| --- | --- | ---: | --- | --- |");
  for (const block of source.blocks) {
    const used = (refsByBlock.get(block.id) ?? []).length;
    lines.push(
      `| \`${block.id}\` | ${block.kind} | ${block.page ?? ""} | ${markdownExcerpt(block.text, 110)} | ${used || "—"} |`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

export function buildManifest(
  source: SourceDocument,
  outline: MindWeaveOutline,
  coverage: CoverageReport,
  warnings: OutlineWarning[],
  meta: { version: string; createdAt: string; provider: string; endpoint: string; model: string },
): GenerationManifest {
  return {
    version: meta.version,
    createdAt: meta.createdAt,
    source: {
      name: source.name,
      kind: source.kind,
      size: source.size,
      hash: source.hash,
      pageCount: source.pageCount,
      truncated: source.truncated,
      warnings: source.warnings,
      blocks: source.blocks,
    },
    outline,
    coverage,
    warnings,
    generation: { provider: meta.provider, endpoint: meta.endpoint, model: meta.model },
  };
}
