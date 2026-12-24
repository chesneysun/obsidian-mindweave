import { flattenOutline } from "./outline";
import type { MindWeaveOutline } from "./types";

export interface RoundTripReport {
  ok: boolean;
  issues: string[];
  parsedNodeCount: number;
  expectedNodeCount: number;
  parsedMaxDepth: number;
}

interface ParsedNode {
  title: string;
  depth: number;
  children: ParsedNode[];
}

function frontmatterEnd(lines: string[]): number {
  if (lines[0]?.trim() !== "---") return 0;
  for (let index = 1; index < lines.length; index += 1) {
    if (lines[index]?.trim() === "---") return index + 1;
  }
  return 0;
}

/**
 * Deliberately mirrors Living Mindmap's handling of our generated subset:
 * frontmatter ignored, a single H1 root is hoisted, list indentation forms the tree.
 */
export function parseGeneratedMarkdown(markdown: string): {
  rootTitle: string;
  nodes: ParsedNode[];
  issues: string[];
} {
  const lines = markdown.split(/\r?\n/);
  const start = frontmatterEnd(lines);
  const issues: string[] = [];
  const roots: ParsedNode[] = [];
  const stack: ParsedNode[] = [];
  let rootTitle = "";

  for (let index = start; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    if (!line.trim()) continue;
    const heading = line.match(/^#\s+(.+?)\s*$/u);
    if (heading) {
      if (rootTitle) issues.push(`第 ${index + 1} 行出现多个 H1。`);
      rootTitle = heading[1] ?? "";
      continue;
    }
    if (/^#{2,6}\s+/u.test(line)) {
      issues.push(`第 ${index + 1} 行出现二级以下标题，Living Mindmap 树将偏离预期。`);
      continue;
    }
    const bullet = line.match(/^( *)- (.+)$/u);
    if (!bullet) {
      issues.push(`第 ${index + 1} 行不是可识别的列表项：${line.slice(0, 50)}`);
      continue;
    }
    const indent = bullet[1]?.length ?? 0;
    if (indent % 4 !== 0) issues.push(`第 ${index + 1} 行缩进不是 4 的倍数。`);
    const depth = Math.floor(indent / 4) + 1;
    const node: ParsedNode = { title: bullet[2] ?? "", depth, children: [] };
    while (stack.length && (stack.at(-1)?.depth ?? 0) >= depth) stack.pop();
    const parent = stack.at(-1);
    if (parent) {
      if (depth > parent.depth + 1) issues.push(`第 ${index + 1} 行层级跳跃。`);
      parent.children.push(node);
    } else {
      if (depth !== 1) issues.push(`第 ${index + 1} 行缺少一级父节点。`);
      roots.push(node);
    }
    stack.push(node);
  }

  if (!rootTitle) issues.push("缺少 H1 根标题。");
  return { rootTitle, nodes: roots, issues };
}

export function checkRoundTrip(markdown: string, outline: MindWeaveOutline): RoundTripReport {
  const expected = flattenOutline(outline);
  const parsed = parseGeneratedMarkdown(markdown);
  const issues = [...parsed.issues];
  const parsedFlat: Array<{ title: string; depth: number }> = [];
  const walk = (list: ParsedNode[]): void => {
    for (const node of list) {
      parsedFlat.push({ title: node.title, depth: node.depth });
      walk(node.children);
    }
  };
  walk(parsed.nodes);

  if (parsed.rootTitle !== outline.title) {
    issues.push(`根标题不一致：解析为「${parsed.rootTitle}」，期望「${outline.title}」。`);
  }
  if (parsedFlat.length !== expected.length) {
    issues.push(`主题数不一致：解析出 ${parsedFlat.length}，期望 ${expected.length}。`);
  }
  const maxExpectedDepth = (() => {
    let max = 0;
    const depthWalk = (nodes: MindWeaveOutline["nodes"], depth: number): void => {
      for (const node of nodes) {
        max = Math.max(max, depth);
        depthWalk(node.children, depth + 1);
      }
    };
    depthWalk(outline.nodes, 1);
    return max;
  })();
  const parsedMaxDepth = parsedFlat.reduce((max, node) => Math.max(max, node.depth), 0);
  if (parsedMaxDepth !== maxExpectedDepth) {
    issues.push(`最大深度不一致：解析为 ${parsedMaxDepth}，期望 ${maxExpectedDepth}。`);
  }
  for (let index = 0; index < Math.min(expected.length, parsedFlat.length); index += 1) {
    if (expected[index]?.title !== parsedFlat[index]?.title) {
      issues.push(`第 ${index + 1} 个主题不一致：「${parsedFlat[index]?.title}」≠「${expected[index]?.title}」。`);
      break;
    }
  }

  return {
    ok: issues.length === 0,
    issues,
    parsedNodeCount: parsedFlat.length,
    expectedNodeCount: expected.length,
    parsedMaxDepth,
  };
}
