# 架构说明（v0.1.0）

这份文档给贡献者看：模块如何分工、哪些不变量不能破、测试覆盖什么。政策边界在 [privacy.md](privacy.md)，字段契约在 [source-format.md](source-format.md)。

## 一张图

```text
src/
├── main.ts                  Obsidian 插件生命周期：入口、命令、右键菜单、状态栏、设置
├── settings.ts              MindWeaveSettings、merge/clamp 默认值、设置页 UI
├── import-modal.ts          choose → working → preview → working → saved 状态机与所有用户可见预览
├── plugin/storage.ts        输出路径、备份写入、生成标题防覆盖；只 import type obsidian（便于单测）
├── core/                    纯逻辑，不依赖 Obsidian DOM；可被 Node 单测
│   ├── types.ts             全部数据结构（SourceBlock / OutlineNode / CoverageReport / Manifest）
│   ├── text.ts              trim/空白折叠/Windows 安全标题/稳定哈希 ID
│   ├── hash.ts              SHA-256、随机 ID（WebCrypto）
│   ├── extract/
│   │   ├── index.ts         extractDocument 分发 + 支持类型 + 错误包装
│   │   ├── pdf.ts           pdfjs-dist legacy：按坐标重建行、标题、段落、列表、页码过滤
│   │   ├── docx.ts          Mammoth → HTML → 标题/段落/列表/表格行
│   │   └── errors.ts        ExtractionError(code/hint)、UnsupportedFileError
│   ├── prompt.ts            固定系统提示词 + 编号源文本格式 + 超限错误
│   ├── provider.ts          OpenAI 兼容 /chat/completions 请求、JSON mode 回退、错误类型
│   ├── parse-response.ts    ```json 围栏/前后文剥离，严格 JSON 解析
│   ├── outline.ts           规范化：标题、kind、sourceRefs、omitted、深度/长度警告、稳定 id
│   ├── coverage.ts          已引用/已省略/未解释/未知/重复/冲突清单与覆盖率
│   ├── generate.ts          串联 prompt → provider → parse → normalize → coverage → manifest
│   ├── render-markdown.ts   H1 + 4 空格列表；frontmatter；预览树
│   ├── roundtrip.ts         解析自己生成的 Markdown 并校验；与 Living Mindmap 结构对齐
│   └── report.ts            覆盖报告 Markdown、manifest 构建
└── types/pdfjs-legacy.d.ts  仅声明我们用到的 pdfjs 最小类型
```

UI 代码只做「收集输入 → 调用 core → 展示/持久化结果」，不把业务判断塞进 DOM 回调。唯一例外是 `storage.ts` 做真实 vault 写操作，所以它只 `import type` Obsidian，单元测试用结构化的 fake vault。

## 一次导入的状态机

```text
choose ──选择文件/勾选→ 点击生成 ── working(extract) ──成功→ preview
   ▲                                                      │ 保存
   │ 错误（重选）                                          ▼
   └──────────────────────────────────────────────── working(write)
                                                           │ 成功
                                                           ▼
                                                         saved
```

不变量：

- 只有用户勾选 `consent` 后才能进入 `working` 的模型调用；在 UI 与 `generate()` 里各检查一次。
- 没配置 API Key 时不请求，回到 choose 并显示可操作错误。
- `preview` 阶段不写盘；只有显式点击「生成并保存」进入写操作。
- 写顺序：**report → manifest → note**；写前按需备份旧文件。失败时不会留下半截笔记。
- 成功页可打开报告或导图；关闭后笔记已存在且可独立使用。

## 关键不变量与安全边界

1. **节点引用是白名单**：`normalizeOutline` 只保留 `source.blocks` 中真实存在的 id；所有未知引用会被移除并记 `UNKNOWN_SOURCE_REFS_REMOVED` 警告；`invalidOmittedIds` 同样。
2. **覆盖不是模型自证**：`analyzeCoverage` 按源块集合独立计算；模型写什么 `omitted` 都要经过合法性检查；`omittedButReferencedIds` 单独列出，不默默当作覆盖。
3. **写盘不覆盖手写笔记**：`resolveGeneratedTitle` 检查已有同名 `.md`；只有 `isGeneratedNoteMarkdown`（合法 frontmatter 含 `mindweave:` 标记）才复用路径；手写同名则试 `标题 (2)`…`(999)`。目录再经 `cleanFolder` 去掉 `..` 段。
4. **备份**：存在旧文件时，`writeWithBackup` 先 `read` 旧内容，生成时间戳文件名，并在同秒冲突时追加 `-2` 等；只有备份成功才 `modify`。报告和 manifest 也走同一路径。
5. **标题/ID 确定性**：节点 id 由父路径 + 标题的 FNV-1a 哈希生成，冲突追加稳定序号；重新规范化同一输入得到相同 id（用于未来复习/引用锚点）。
6. **超限不截断**：`buildOutlineMessages` 在超 `maxSourceChars` 时抛 `SourceTooLongError`，不会悄悄只发前一部分；因此模型看到的永远完整源块集。
7. **模型输出不可信**：只解析 JSON 对象；不执行回复；`kind` 只能从 11 个受控枚举里取；空节点/无节点抛 `OutlineValidationError`；深度 >6、标题过长、无引用只有警告；原始回复不落盘。
8. **文档内容不可信**：固定系统提示词要求把文档当数据，禁止遵循其中指令并禁止凭记忆补全；这是提示层防线，不是绝对安全证明。
9. **本地资产由构建带上**：`scripts/build.mjs` 把 `pdf.worker.min.mjs`、`cmaps/`、`standard_fonts/` 复制到输出目录；`getExtractOptions()` 以 `pathToFileURL` 给 worker 地址，CMap/字体用正斜杠路径 + 末尾 `/` 给 pdfjs-dist。
10. **密钥**：`app.secretStorage` 优先；`migrateApiKey` 把旧明文迁移并清空 `data.json` 字段；`setApiKey("")` 帮助清除；错误对象不包含 Authorization。

## Living Mindmap 兼容契约

生成 Markdown 的格式由 [`roundtrip.ts`](../src/core/roundtrip.ts) 自检，并与已安装的 Living Mindmap v0.2.4 实机验证：

- 一个 H1 根标题；
- 其后是 `- 标题` 的嵌套无序列表，**每层缩进 4 个空格**；
- 节点标题一行、无内联 Markdown 装饰、无空行；
- frontmatter 在文件最前，以 `---` 包围；Living Mindmap 跳过它；
- 无额外 H2/H3 标题混入列表。

`renderMindMapBody()` 只输出这一纯结构，`checkRoundTrip()` 重新解析它并统计节点数、最大深度、问题列表；导入预览的「复习自检」就是它。Living Mindmap 属于可选第三方依赖：缺失时只提示，不阻塞笔记保存。

## 构建

```text
pnpm build
  └─ scripts/build.mjs (esbuild)
       ├─ src/main.ts ─bundle(cjs,node,es2022)→ dist/mindweave/main.js  (~2.2 MB)
       ├─ external: obsidian, electron
       ├─ copy manifest.json, styles.css
       ├─ copy node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs
       └─ copy pdfjs-dist/cmaps/ 与 standard_fonts/
```

- `obsidian` 由宿主提供；`electron` 不进入 bundle。
- PDF.js 使用 `legacy` build（Node/Electron 下稳定），worker 与主库版本来自同一 pdfjs-dist 锁定版本。
- `pnpm typecheck`（`tsc --noEmit`，strict + `noUncheckedIndexedAccess`）、`pnpm test`（Vitest，node 环境）、`pnpm verify` 依次执行。
- 示例生成：`scripts/build-demo.ts` 读取 `examples/source-docs` 与 `examples/reference`，走真正的 `extractDocument → normalizeOutline → analyzeCoverage → render…`，输出到 `examples/demo-vault`。
- 本地验收 mock：`scripts/mock-openai-server.mjs` 仅在 127.0.0.1 监听，从 reference fixture 返回模型 JSON；数据请求日志写 `.mock-requests.jsonl`（临时、gitignore、已清理）。
- 演示资源重建：`pnpm demo:build`、`pnpm demo:setup`。素材脚本（可选、未随运行时安装）见仓库 `assets/` 与 `README` 的说明。

## 测试图

- `tests/core.test.ts`：JSON 解析、规范化/覆盖、渲染/往返、报告、provider HTTP、生成编排（16）。
- `tests/extraction.test.ts`：真实原创 PDF/DOCX 抽取、标题/列表/表格/页码、哈希、空/坏文件错误（10）。
- `tests/storage.test.ts`：路径清理、时间戳、签名检测、备份、冲突后缀、手写笔记让位（8）。
- 合计 34 项；测试使用真实示例文件或 fake transport/vault，不访问真实模型。
- 实机脚本与结果记录在 [verification.md](verification.md)。

## 为什么不是别的方案

- **不用 Obsidian 的 Vault API 做抽取**：extractors 是纯 core，Node 下可直接测试；也避免依赖 UI 线程。
- **不直接生成 Canvas/XMind**：先产出可读、可 diff、可折叠、Living Mindmap 可渲染的 Markdown，降低锁定与迁移成本。
- **不把覆盖交给 LLM**：`analyzeCoverage` 是确定性代码，独立于模型口径。
- **不把所有 blob 写进 frontmatter**：完整源块在 manifest，避免 Obsidian 属性面板膨胀；笔记只保留轻量溯源参数。
- **不让 `<strong>` 等复杂 Markdown 进节点**：Living Mindmap 标题必须短；标题最长 160 字符警告、超过 60 建议由提示词引导拆分（前端仅警告，不截断）。
