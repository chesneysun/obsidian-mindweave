import { flattenOutline } from "./outline";
import type {
  CoverageReport,
  MindWeaveOutline,
  NormalizedOutline,
  SourceDocument,
} from "./types";

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

export function analyzeCoverage(
  source: SourceDocument,
  normalized: NormalizedOutline,
): CoverageReport {
  const outline = normalized.outline;
  const allIds = source.blocks.map((block) => block.id);
  const allIdSet = new Set(allIds);
  const duplicateIds = unique(allIds.filter((id, index) => allIds.indexOf(id) !== index));

  const refs = unique(flattenOutline(outline).flatMap((node) => node.sourceRefs));
  const referencedIds = refs.filter((id) => allIdSet.has(id));
  const omittedRefs = unique(outline.omitted.flatMap((item) => item.sourceRefs));
  const omittedIds = omittedRefs.filter((id) => allIdSet.has(id));
  const referencedSet = new Set(referencedIds);
  const omittedSet = new Set(omittedIds);
  const accountedIds = unique([...referencedIds, ...omittedIds]);
  const accountedIdSet = new Set(accountedIds);

  const unexplainedIds = allIds.filter((id) => !accountedIdSet.has(id));
  const omittedButReferencedIds = omittedIds.filter((id) => referencedSet.has(id));
  const unknownReferencedIds = unique(normalized.unknownReferencedIds);
  const invalidOmittedIds = unique(normalized.invalidOmittedIds);

  return {
    totalBlocks: allIds.length,
    referencedBlockCount: referencedIds.length,
    omittedBlockCount: omittedIds.length,
    accountedBlockCount: accountedIds.length,
    accountedPercent: allIds.length ? Math.round((accountedIds.length / allIds.length) * 1000) / 10 : 100,
    referencedIds,
    omittedIds,
    unexplainedIds,
    unknownReferencedIds,
    invalidOmittedIds,
    omittedButReferencedIds,
    duplicateIds,
  };
}

export function coverageSummary(report: CoverageReport): string {
  return `${report.accountedBlockCount}/${report.totalBlocks} 个源块已交代（${report.accountedPercent}%）；其中引用 ${report.referencedBlockCount}，明确省略 ${report.omittedBlockCount}，未解释 ${report.unexplainedIds.length}。`;
}

export function hasCoverageFindings(report: CoverageReport): boolean {
  return (
    report.unexplainedIds.length > 0 ||
    report.unknownReferencedIds.length > 0 ||
    report.invalidOmittedIds.length > 0 ||
    report.duplicateIds.length > 0 ||
    report.omittedButReferencedIds.length > 0
  );
}

export function getBlockText(source: SourceDocument, id: string): string {
  return source.blocks.find((block) => block.id === id)?.text ?? "";
}

export function getReferencedByNodes(outline: MindWeaveOutline): Map<string, string[]> {
  const byBlock = new Map<string, string[]>();
  const flat = flattenOutline(outline);
  for (const node of flat) {
    for (const ref of node.sourceRefs) {
      const current = byBlock.get(ref) ?? [];
      current.push(node.id);
      byBlock.set(ref, current);
    }
  }
  return byBlock;
}
