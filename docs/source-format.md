# 数据格式与溯源契约（v0.1）

本文档描述 v0.1 写出的三种产物与模型 JSON 的字段约定。字段在 0.x 阶段可能演进；如用于外部脚本，请固定 `version` 并做兼容判断。示例见 `examples/demo-vault/MindWeave/`。

## 1. 源块（SourceBlock）

抽取后，一份文档是一组按顺序排列的源块：

```json
{
  "id": "p1-b04",
  "order": 3,
  "kind": "paragraph",
  "text": "记忆不是一次写入的录音……",
  "page": 1
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | **节点溯源锚点**。PDF：`p{页码}-b{该页两位序号}`（如 `p1-b04`、`p12-b03`）；DOCX：`d-b{文档内三位序号}`（如 `d-b001`）。在**同一次提取**内唯一、稳定（由顺序/页与块序号决定） |
| `order` | number | 从 0 开始的全文档顺序 |
| `kind` | `heading \| paragraph \| listItem \| tableRow \| caption \| footnote` | 源块的粗略类型；PDF 为启发式判断，DOCX 来自语义标签 |
| `text` | string | 去首尾空白后的源文本；PDF 已清理页码行，DOCX 的表格行用 ` \| ` 连接单元格 |
| `page` | number? | PDF 页码（1 起）；DOCX 不提供 |
| `level` | number? | 标题层级 / 列表深度（如果可知） |

- 源块 ID 只在本次导入的报告中有效；重新导入同一文件会得到相同 ID（PDF 分页/抽取保持一致时），但 v0.1 不承诺跨版本完全稳定。
- 源 hash：完整文件字节的 SHA-256（WebCrypto），用于判定来源版本；不是内容规范化后的 hash。
- 抽取警告 `SourceWarning {code, message, page?, blockId?}` 会进入报告，并随 manifest 保存。常见 code：`PDF_LAYOUT_HEURISTIC`、`DOCX_NO_PAGES`、`DOCX_IMAGES_SKIPPED`、`DOCX_CONVERSION_NOTES`、`PDF_NO_TEXT_LAYER`（失败时抛错而非出报告）。
- 源块与原始文件不放在笔记正文中（除非模型把它们写进节点标题）；完整源块在 manifest。

## 2. 模型返回的原始 JSON（内部约束）

系统提示词要求模型只输出：

```json
{
  "title": "文档标题",
  "nodes": [
    {
      "title": "一、章节标题",
      "kind": "section",
      "sourceRefs": ["d-b003"],
      "children": [
        { "title": "一个要点", "kind": "concept", "sourceRefs": ["d-b004"], "children": [] }
      ]
    }
  ],
  "omitted": [
    { "sourceRefs": ["d-b001"], "reason": "标题已作为根标题" }
  ]
}
```

规范化器 `normalizeOutline` 的容错规则：

- `title` 规范化空白/去 Markdown 前缀；空时回退到本地文件名 stem（**不发送给模型**）。
- `nodes` 必须是非空数组；字符串子节点会被包成 `{title}` 并警告（v0.1 兼容宽容输入）。
- `kind` 非法 → 回退 `concept` + `UNKNOWN_NODE_KIND` 警告；缺失视为 `concept`。
- 每层标题去多余空白；超过 160 字符记 `VERY_LONG_NODE_TITLE` 警告（不截断）；`sourceRefs` 去重。
- 未知 `sourceRefs` 移除并记 `UNKNOWN_SOURCE_REFS_REMOVED`；无任何有效引用的节点记 `UNREFERENCED_NODE` 警告（仍保留，因为可能有价值但需复核）。
- `omitted` 中未知 id 记 `INVALID_OMITTED_REFS_REMOVED`；同 id 既引用又省略时在覆盖中单列 `omittedButReferencedIds`，不悄悄消除。
- 超过 6 层记 `DEEP_BRANCH`（不丢弃）；空标题/完全无节点会抛出 `OutlineValidationError`，不保存。
- 节点 id：`mw-` + 基于父路径 + 标题的 FNV-1a 32-bit 十六进制；同层冲突在末尾加 `-2` 等，保证可重复生成。

## 3. 节点（OutlineNode）与 `kind`

| `kind` | 用途 |
| --- | --- |
| `section` | 章节 / 部分 |
| `concept` | 概念 / 概述 |
| `term` | 定义 / 术语 |
| `rule` | 规则 / 原则 |
| `requirement` | 构成要件 / 条件 |
| `condition` | 条件 / 期限 |
| `effect` | 效果 / 后果 |
| `exception` | 例外 / 排除 |
| `example` | 例子（有规则启示时） |
| `comparison` | 易混对比 |
| `note` | 补充提示 |

节点有 `id`、`title`、`kind`、`sourceRefs: string[]`、`children: OutlineNode[]` **五个字段**。`id` 是内部锚点，v0.1 的 Markdown 大纲不会输出它；`sourceRefs` 在报告里显示为 `→ d-b012`。

## 4. 笔记 Markdown

```markdown
---
mindweave: "0.1.0"
mindweave_source: "学习科学：把努力用在记忆的关键处.docx"
mindweave_source_kind: "docx"
mindweave_source_hash: "53f6e5..."
mindweave_source_size: 38770
mindweave_created: "2026-12-23T15:40:00.000Z"
mindweave_nodes: 44
mindweave_coverage: "41/41"
tags:
  - mindweave
---

# 学习科学：把努力用在记忆的关键处
- 一、为什么学完就忘
    - 记忆不是一次写入的录音，而会在提取和间隔中重新巩固
    - 遗忘曲线：……
```

- frontmatter 使用 JSON 字符串转义，避免标题中的引号/冒号破坏 YAML。
- 正文恰好一个 H1；其后为 `- ` 列表，嵌套缩进 **4 个空格**；每节点一行；不输出空行或 H2。
- 该格式可直接被 Living Mindmap 读取；也兼容 Obsidian 的大纲折叠。
- 文件名（`<输出目录>/<标题>.md`）：标题经 Windows 非法字符清理与长度限制（最长 72 左右，详见 `slugifyTitle`）；若同名文件是手写笔记或不是 MindWeave 生成，则使用 `标题 (2).md`。

## 5. 覆盖报告 `*.report.md`

人读 Markdown，包含：

1. 标题、概览（主题数、源块数、百分比、源文件、大小、SHA-256）；
2. 覆盖结果（是否每个源块都交代过）；
3. 模型明确省略的源块（列 id、理由与原摘录；需人复核）；
4. 结构警告（规范化产生的 `UNREFERENCED_NODE`、`DEEP_OUTLINE` 等）；
5. 提取警告（PDF 启发式、DOCX 无页码等）；
6. 节点 → 来源映射（扁平顺序，多引用以空格分隔）；
7. 源块编号索引表：id、类型、页、摘录、引用次数。

报告不是权威结论；它只核对“源块是否被引用/省略”，不判断模型的语义是否正确。

## 6. 溯源清单 `*.manifest.json`

```jsonc
{
  "version": "0.1.0",
  "createdAt": "2026-12-23T15:40:00.000Z",
  "source": {
    "name": "…docx",
    "kind": "docx",
    "size": 38770,
    "hash": "sha256…",
    "pageCount": 2,                 // 仅 PDF 有
    "warnings": [ /* SourceWarning[] */ ],
    "blocks": [ /* SourceBlock[] 完整 */ ]
  },
  "outline": { "title": "…", "nodes": [ /* 含内部 id */ ], "omitted": [] },
  "coverage": {
    "totalBlocks": 41,
    "referencedBlockCount": 39,
    "omittedBlockCount": 2,
    "accountedBlockCount": 41,
    "accountedPercent": 100,
    "referencedIds": [], "omittedIds": [],
    "unexplainedIds": [], "unknownReferencedIds": [],
    "invalidOmittedIds": [], "omittedButReferencedIds": [], "duplicateIds": []
  },
  "warnings": [
    { "code": "UNREFERENCED_NODE", "message": "…", "nodeId": "mw-…" }
  ],
  "generation": {
    "provider": "openai-compatible-chat-completions",
    "endpoint": "https://api.deepseek.com/v1",
    "model": "deepseek-chat"
  }
}
```

- `source.name`、`source.hash` 等只存在本地清单；不发送到模型（v0.1 的提示词不包含文件名/路径）。
- 不保存 API Key，不保存原始模型响应文本。
- `coverage.accountedPercent` 四舍五入到整数；`accountedBlockCount = |referencedIds ∪ omittedIds|`。
- `unexplainedIds` 非空表示漏项；`unknownReferencedIds` 非空表示模型编造了引用（已从 outline 清除）；`invalidOmittedIds` 同理。
- `duplicateIds` 为规范化前的重复源块 id（源抽取通常不会产生）。
- 这是 v0.1 报告与调试格式，不是长期稳定的对外 API 合同；若做脚本请按 `version` 适配。

## 7. 验收与不可变约定

- 不存在源块 id 的 `sourceRefs` 永远不出现在最终 outline 中（清理并记录 warning）。
- `omitted` 只解释未引用块；与引用重叠的块会被标记，不会自动移除。
- 覆盖百分比由源块集合与最终 outline 独立算出，不采信模型宣称的数字。
- 写入顺序固定（报告 → 清单 → 笔记），覆盖前对目标存在则备份。
