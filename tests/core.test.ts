import { describe, expect, it } from "vitest";
import { analyzeCoverage } from "../src/core/coverage";
import { generateOutline } from "../src/core/generate";
import { normalizeOutline } from "../src/core/outline";
import { ModelResponseParseError, parseModelJson } from "../src/core/parse-response";
import { buildOutlineMessages, SourceTooLongError } from "../src/core/prompt";
import { completeChat, ProviderError, type HttpTransport } from "../src/core/provider";
import { renderMindMapBody, renderMindWeaveNote } from "../src/core/render-markdown";
import { renderCoverageReport } from "../src/core/report";
import { checkRoundTrip, parseGeneratedMarkdown } from "../src/core/roundtrip";
import { slugifyTitle } from "../src/core/text";
import type { NoteMetadata, SourceDocument } from "../src/core/types";

function demoSource(): SourceDocument {
  return {
    name: "demo.docx",
    kind: "docx",
    size: 100,
    hash: "abc123",
    blocks: [
      { id: "d-b001", order: 0, kind: "heading", level: 1, text: "学习科学" },
      { id: "d-b002", order: 1, kind: "paragraph", text: "提取练习能提高长期记忆。" },
      { id: "d-b003", order: 2, kind: "listItem", level: 1, text: "先回忆，再核对。" },
      { id: "d-b004", order: 3, kind: "paragraph", text: "页脚：第 1 页" },
    ],
    warnings: [],
  };
}

const validRaw = {
  title: "学习科学",
  nodes: [
    {
      title: "一、提取练习",
      kind: "section",
      sourceRefs: ["d-b001", "d-b002"],
      children: [
        { title: "先回忆，再核对", kind: "requirement", sourceRefs: ["d-b003"], children: [] },
      ],
    },
  ],
  omitted: [{ sourceRefs: ["d-b004"], reason: "页脚" }],
};

const metadata: NoteMetadata = {
  sourceName: "demo.docx",
  sourceKind: "docx",
  sourceHash: "abc123",
  sourceSize: 100,
  createdAt: "2026-01-01T00:00:00.000Z",
  version: "0.1.0",
  nodeCount: 2,
  coverageAccounted: 4,
  coverageTotal: 4,
};

const testConfig = {
  baseUrl: "https://api.example.test/v1/",
  apiKey: "sk-test-secret",
  model: "test-model",
  maxOutputTokens: 1024,
};

describe("model JSON parsing", () => {
  it("accepts strict JSON, fenced JSON, and one sentence around JSON", () => {
    expect(parseModelJson('{"a":1}')).toEqual({ a: 1 });
    expect(parseModelJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseModelJson('好的：\n{"a":1}\n以上。')).toEqual({ a: 1 });
  });

  it("fails clearly on malformed or non-object JSON", () => {
    expect(() => parseModelJson("not json")).toThrow(ModelResponseParseError);
    expect(() => parseModelJson("[1,2]")).toThrow(/顶层不是对象|合法 JSON/);
    expect(() => parseModelJson("   ")).toThrow(ModelResponseParseError);
  });
});

describe("outline normalization and coverage", () => {
  it("normalizes node titles and creates stable path ids", () => {
    const first = normalizeOutline(validRaw, demoSource());
    const second = normalizeOutline(validRaw, demoSource());
    expect(first.outline.title).toBe("学习科学");
    expect(first.stats.nodeCount).toBe(2);
    expect(first.stats.maxDepth).toBe(2);
    expect(first.outline.nodes[0]?.children[0]?.title).toBe("先回忆，再核对");
    expect(first.outline.nodes[0]?.id).toBe(second.outline.nodes[0]?.id);
  });

  it("removes unknown source refs, records warnings, and computes 100% coverage", () => {
    const raw = structuredClone(validRaw);
    raw.nodes[0]!.children.push({
      title: "伪造引用",
      kind: "rule",
      sourceRefs: ["d-b999"],
      children: [],
    });
    const normalized = normalizeOutline(raw, demoSource());
    const coverage = analyzeCoverage(demoSource(), normalized);
    expect(normalized.unknownReferencedIds).toEqual(["d-b999"]);
    expect(normalized.warnings.some((item) => item.code === "UNKNOWN_SOURCE_REFS_REMOVED")).toBe(true);
    expect(normalized.warnings.some((item) => item.code === "UNREFERENCED_NODE")).toBe(true);
    expect(coverage.accountedBlockCount).toBe(4);
    expect(coverage.accountedPercent).toBe(100);
    expect(coverage.unexplainedIds).toEqual([]);
    expect(coverage.unknownReferencedIds).toEqual(["d-b999"]);
  });

  it("reports blocks that are neither referenced nor explicitly omitted", () => {
    const raw = structuredClone(validRaw);
    raw.omitted = [];
    const normalized = normalizeOutline(raw, demoSource());
    const coverage = analyzeCoverage(demoSource(), normalized);
    expect(coverage.unexplainedIds).toEqual(["d-b004"]);
    expect(coverage.accountedPercent).toBe(75);
  });

  it("rejects empty output and non-array nodes", () => {
    expect(() => normalizeOutline({ title: "x", nodes: [] }, demoSource())).toThrow(/没有生成任何有效主题/);
    expect(() => normalizeOutline({ title: "x" }, demoSource())).toThrow(/nodes/);
  });
});

describe("Markdown rendering and round-trip", () => {
  it("renders one H1 plus nested four-space list items and a readable frontmatter", () => {
    const normalized = normalizeOutline(validRaw, demoSource());
    const rendered = renderMindWeaveNote(normalized.outline, metadata);
    expect(rendered.markdown).toContain('mindweave: "0.1.0"');
    expect(rendered.markdown).toContain('mindweave_source_kind: "docx"');
    expect(rendered.markdown).toContain("# 学习科学\n- 一、提取练习\n    - 先回忆，再核对\n");
    expect(renderMindMapBody(normalized.outline)).not.toContain("##");
    const trip = checkRoundTrip(renderMindMapBody(normalized.outline), normalized.outline);
    expect(trip.ok).toBe(true);
    expect(trip.parsedNodeCount).toBe(2);
  });

  it("flags a changed node title or vanished node in round-trip validation", () => {
    const normalized = normalizeOutline(validRaw, demoSource());
    const body = renderMindMapBody(normalized.outline);
    const bad = body.replace("先回忆，再核对", "被改坏");
    const trip = checkRoundTrip(bad, normalized.outline);
    expect(trip.ok).toBe(false);
    expect(trip.issues.join(" ")).toContain("不一致");
  });

  it("parses frontmatter and reports structural issues without crashing", () => {
    const parsed = parseGeneratedMarkdown("---\na: b\n---\n\n# Root\n- one\n  - bad indent\nplain text");
    expect(parsed.rootTitle).toBe("Root");
    expect(parsed.issues.length).toBeGreaterThanOrEqual(2);
  });

  it("slugifies Windows-invalid names and keeps CJK", () => {
    expect(slugifyTitle('  一章：总则 / <测试> ?  ')).toBe("一章：总则 测试");
    expect(slugifyTitle("...", "Fallback")).toBe("Fallback");
  });
});

describe("coverage report and manifest", () => {
  it("reports unexplained blocks and source mappings", () => {
    const raw = structuredClone(validRaw);
    raw.omitted = [];
    const normalized = normalizeOutline(raw, demoSource());
    const coverage = analyzeCoverage(demoSource(), normalized);
    const report = renderCoverageReport(demoSource(), normalized.outline, coverage, normalized.warnings);
    expect(report).toContain("未被任何节点引用、也未明确省略的源块");
    expect(report).toContain("d-b004");
    expect(report).toContain("节点 → 来源映射");
    expect(report).toContain("引用次数");
  });
});

describe("provider request/response", () => {
  const config = {
    baseUrl: "https://api.example.test/v1/",
    apiKey: "sk-test-secret",
    model: "test-model",
    maxOutputTokens: 1024,
  };

  it("normalizes chat completion URLs", async () => {
    const captured: string[] = [];
    const transport: HttpTransport = async (req) => {
      captured.push(req.url);
      return { status: 200, text: JSON.stringify({ choices: [{ message: { content: "{}" } }] }) };
    };
    expect((await completeChat([{ role: "user", content: "hi" }], config, transport)).content).toBe("{}");
    expect(captured).toEqual(["https://api.example.test/v1/chat/completions"]);
  });

  it("sends Bearer auth, JSON mode, and parses fenced content", async () => {
    let body: Record<string, unknown> = {};
    let headers: Record<string, string> = {};
    const transport: HttpTransport = async (req) => {
      body = JSON.parse(req.body) as Record<string, unknown>;
      headers = req.headers;
      return {
        status: 200,
        text: JSON.stringify({
          model: "test-model-2026",
          choices: [{ message: { content: '```json\n{"title":"x","nodes":[]}\n```' } }],
          usage: { prompt_tokens: 12, completion_tokens: 7 },
        }),
      };
    };
    const response = await completeChat([{ role: "user", content: "hi" }], config, transport);
    expect(headers.Authorization).toBe("Bearer sk-test-secret");
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(response.content).toContain('"title":"x"');
    expect(response.model).toBe("test-model-2026");
    expect(response.usage).toEqual({ inputTokens: 12, outputTokens: 7 });
  });

  it("retries once without response_format when provider rejects it", async () => {
    const bodies: Array<Record<string, unknown>> = [];
    const transport: HttpTransport = async (req) => {
      bodies.push(JSON.parse(req.body) as Record<string, unknown>);
      if (bodies.length === 1) {
        return { status: 400, text: JSON.stringify({ error: { message: "response_format is unsupported" } }) };
      }
      return { status: 200, text: JSON.stringify({ choices: [{ message: { content: "{\"ok\":true}" } }] }) };
    };
    const response = await completeChat([{ role: "user", content: "hi" }], config, transport);
    expect(response.content).toBe('{"ok":true}');
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toHaveProperty("response_format");
    expect(bodies[1]).not.toHaveProperty("response_format");
  });

  it("surfaces missing key, HTTP errors, and empty content", async () => {
    await expect(completeChat([], { ...config, apiKey: "" }, async () => ({ status: 200, text: "" }))).rejects.toMatchObject({
      code: "MISSING_API_KEY",
    });
    await expect(
      completeChat([], config, async () => ({ status: 401, text: JSON.stringify({ error: { message: "bad key" } }) })),
    ).rejects.toMatchObject({ code: "HTTP_ERROR", status: 401 });
    await expect(
      completeChat([], config, async () => ({ status: 200, text: JSON.stringify({ choices: [{ message: { content: "" } }] }) })),
    ).rejects.toBeInstanceOf(ProviderError);
  });
});

describe("generation orchestration", () => {
  it("builds a source-grounded prompt and generates a normalized manifest", async () => {
    const source = { ...demoSource(), name: "private-legal-plan-2026.docx" };
    const messages = buildOutlineMessages(source, { maxSourceChars: 5000, outputLanguage: "zh-CN" });
    expect(messages[0]?.role).toBe("system");
    expect(messages[0]?.content).toContain("不得凭训练记忆补充");
    expect(messages[1]?.content).toContain("[d-b002] (P) 提取练习能提高长期记忆。");
    expect(messages[1]?.content).toContain("文档类型：DOCX");
    expect(JSON.stringify(messages)).not.toContain(source.name);
    expect(() => buildOutlineMessages(source, { maxSourceChars: 10 })).toThrow(SourceTooLongError);

    const transport: HttpTransport = async () => ({
      status: 200,
      text: JSON.stringify({ choices: [{ message: { content: JSON.stringify(validRaw) } }], model: "mock" }),
    });
    const result = await generateOutline(source, {
      providerConfig: { ...testConfig, baseUrl: "mock://local" },
      transport,
      version: "0.1.0",
      maxSourceChars: 5000,
      now: () => new Date("2026-01-01T00:00:00.000Z"),
    });
    expect(result.normalized.stats.nodeCount).toBe(2);
    expect(result.coverage.accountedPercent).toBe(100);
    expect(result.manifest.version).toBe("0.1.0");
    expect(result.manifest.source.blocks).toHaveLength(4);
    expect(result.manifest.generation.model).toBe("mock");
  });
});
