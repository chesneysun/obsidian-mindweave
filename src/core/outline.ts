import { fnv1a32, cleanNodeTitle, cleanReason, clampText } from "./text";
import {
  NODE_KINDS,
  type MindWeaveOutline,
  type NodeKind,
  type NormalizedOutline,
  type OmittedItem,
  type OutlineNode,
  type OutlineWarning,
  type SourceDocument,
} from "./types";

const NODE_KIND_SET = new Set<string>(NODE_KINDS);
const MAX_TITLE_WARNING_LENGTH = 160;

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asStringArray(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

export class OutlineValidationError extends Error {
  readonly code = "OUTLINE_INVALID";
  constructor(message: string) {
    super(message);
    this.name = "OutlineValidationError";
  }
}

export function flattenOutline(outline: MindWeaveOutline): OutlineNode[] {
  const result: OutlineNode[] = [];
  const walk = (nodes: OutlineNode[]): void => {
    for (const node of nodes) {
      result.push(node);
      walk(node.children);
    }
  };
  walk(outline.nodes);
  return result;
}

export function deriveTitleFromName(name: string): string {
  return cleanNodeTitle(name.replace(/\.[^.]+$/u, "")) || "MindWeave 导图";
}

/**
 * Normalize a parsed model response into our canonical outline.
 * This is deliberately strict about structure and transparent about repair.
 */
export function normalizeOutline(
  raw: unknown,
  source: SourceDocument,
  options: { fallbackTitle?: string } = {},
): NormalizedOutline {
  if (!isRecord(raw)) throw new OutlineValidationError("模型返回的顶层不是对象。");
  if (!Array.isArray(raw.nodes)) throw new OutlineValidationError("模型 JSON 缺少 nodes 数组。");

  const validIds = new Set(source.blocks.map((block) => block.id));
  const warnings: OutlineWarning[] = [];
  const unknownReferencedIds: string[] = [];
  const invalidOmittedIds: string[] = [];
  const titleFromModel = cleanNodeTitle(raw.title);
  const title = titleFromModel || options.fallbackTitle || deriveTitleFromName(source.name);
  let generatedId = 0;
  const usedIds = new Set<string>();

  const filterRefs = (values: unknown, owner: string): string[] => {
    const valid: string[] = [];
    for (const value of asStringArray(values)) {
      const ref = value.trim();
      if (!ref) continue;
      if (validIds.has(ref)) valid.push(ref);
      else unknownReferencedIds.push(ref);
    }
    const uniqueValid = unique(valid);
    if (!uniqueValid.length && asStringArray(values).length) {
      warnings.push({
        code: "ALL_REFS_UNKNOWN",
        message: `${owner} 的 sourceRefs 均不存在于原文块编号中，已移除。`,
      });
    }
    return uniqueValid;
  };

  const normalizeNode = (value: unknown, depth: number, parentKey: string): OutlineNode | null => {
    let rawNode: UnknownRecord;
    if (typeof value === "string") {
      rawNode = { title: value };
      warnings.push({
        code: "STRING_NODE_COERCED",
        message: `模型把节点返回成了字符串，已按标题处理：${clampText(value, 50)}`,
      });
    } else if (isRecord(value)) {
      rawNode = value;
    } else {
      warnings.push({ code: "NON_OBJECT_NODE_SKIPPED", message: "已忽略无法识别的节点。" });
      return null;
    }

    const nodeTitle = cleanNodeTitle(rawNode.title ?? rawNode.text);
    if (!nodeTitle) {
      warnings.push({ code: "EMPTY_NODE_SKIPPED", message: "已忽略空标题节点。" });
      return null;
    }
    if (nodeTitle.length > MAX_TITLE_WARNING_LENGTH) {
      warnings.push({
        code: "VERY_LONG_NODE_TITLE",
        message: `节点标题超过 ${MAX_TITLE_WARNING_LENGTH} 字符，建议拆分：${clampText(nodeTitle, 60)}`,
      });
    }
    if (depth > 6) {
      warnings.push({
        code: "DEEP_BRANCH",
        message: `节点层级超过 6 层：${clampText(nodeTitle, 50)}`,
      });
    }

    const sourceRefs = filterRefs(rawNode.sourceRefs ?? rawNode.source_refs, `节点「${clampText(nodeTitle, 32)}」`);
    if (!sourceRefs.length) {
      warnings.push({
        code: "UNREFERENCED_NODE",
        message: `节点没有可追溯的来源块：${clampText(nodeTitle, 50)}`,
      });
    }

    const kindValue = typeof rawNode.kind === "string" ? rawNode.kind : "";
    let kind: NodeKind;
    if (NODE_KIND_SET.has(kindValue)) kind = kindValue as NodeKind;
    else {
      kind = "concept";
      if (kindValue) {
        warnings.push({
          code: "UNKNOWN_NODE_KIND",
          message: `未知节点类型「${kindValue}」已回退为 concept。`,
        });
      }
    }

    generatedId += 1;
    const key = `${parentKey}/${nodeTitle.toLocaleLowerCase()}`;
    let id = `mw-${fnv1a32(key)}`;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `mw-${fnv1a32(key)}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);

    const childValues = Array.isArray(rawNode.children) ? rawNode.children : [];
    const children = childValues
      .map((child) => normalizeNode(child, depth + 1, key))
      .filter((child): child is OutlineNode => Boolean(child));

    return { id, title: nodeTitle, kind, sourceRefs, children };
  };

  const nodes = raw.nodes
    .map((node) => normalizeNode(node, 1, title.toLocaleLowerCase()))
    .filter((node): node is OutlineNode => Boolean(node));

  if (!nodes.length) throw new OutlineValidationError("模型没有生成任何有效主题。");

  let omittedInput: unknown[] = [];
  if (Array.isArray(raw.omitted)) omittedInput = raw.omitted;
  else if (raw.omitted !== undefined && raw.omitted !== null) {
    warnings.push({ code: "INVALID_OMITTED", message: "omitted 不是数组，已忽略。" });
  }

  const omitted: OmittedItem[] = [];
  for (const item of omittedInput) {
    if (!isRecord(item)) {
      warnings.push({ code: "INVALID_OMITTED_ITEM", message: "已忽略无法识别的 omitted 条目。" });
      continue;
    }
    const refs = asStringArray(item.sourceRefs ?? item.source_refs ?? item.ids)
      .map((value) => value.trim())
      .filter(Boolean);
    const validRefs = refs.filter((ref) => validIds.has(ref));
    const badRefs = refs.filter((ref) => !validIds.has(ref));
    if (badRefs.length) invalidOmittedIds.push(...badRefs);
    if (!validRefs.length) {
      warnings.push({ code: "EMPTY_OMISSION_REFS", message: "有一条 omitted 没有有效 sourceRefs，已忽略。" });
      continue;
    }
    const reason = cleanReason(item.reason) || "未说明原因";
    omitted.push({ sourceRefs: unique(validRefs), reason });
  }

  const flat = flattenOutline({ title, nodes, omitted });
  const referenced = unique(flat.flatMap((node) => node.sourceRefs)).filter((ref) => validIds.has(ref));
  if (unknownReferencedIds.length) {
    warnings.push({
      code: "UNKNOWN_SOURCE_REFS_REMOVED",
      message: `模型引用了 ${unique(unknownReferencedIds).length} 个不存在的源块编号，已从节点移除：${unique(unknownReferencedIds).slice(0, 12).join("、")}`,
    });
  }
  if (invalidOmittedIds.length) {
    warnings.push({
      code: "INVALID_OMITTED_REFS_REMOVED",
      message: `omitted 中有 ${unique(invalidOmittedIds).length} 个不存在的源块编号，已忽略：${unique(invalidOmittedIds).slice(0, 12).join("、")}`,
    });
  }

  let maxDepth = 0;
  const walkDepth = (list: OutlineNode[], depth: number): void => {
    for (const node of list) {
      maxDepth = Math.max(maxDepth, depth);
      walkDepth(node.children, depth + 1);
    }
  };
  walkDepth(nodes, 1);

  return {
    outline: { title, nodes, omitted },
    warnings,
    unknownReferencedIds: unique(unknownReferencedIds),
    invalidOmittedIds: unique(invalidOmittedIds),
    stats: {
      nodeCount: flat.length,
      maxDepth,
      referencedBlockCount: referenced.length,
    },
  };
}
