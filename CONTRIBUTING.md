# 贡献指南 / Contributing

谢谢愿意一起改进知序 MindWeave！这是一个 v0.1 预览项目：小而完整、可核对，比“看起来功能多”更重要。

English summary: issues and PRs are welcome. Read this guide, keep fixtures original/public-domain, never include secrets or private documents, run `pnpm verify`, and describe the user-visible contract your change protects.

## 开始之前

- 先搜现有 [issues](../../issues)（如果已经发布仓库）；Bug 用模板提交，功能建议先讨论使用场景。
- 小修复可直接开 PR；涉及数据格式、隐私边界、覆盖规则、写入顺序的改动，请先开 issue 对齐，因为这些是 v0.1 的核心契约。
- 不要在 issue/PR/测试里放真实 API Key、私人笔记、未授权教材或商业资料。示例请自编或使用明确许可的内容。
- 安全问题不要先开公共 issue，见 [SECURITY.md](SECURITY.md)。

## 本地开发

需要 Node.js 20+、pnpm（仓库锁定 `pnpm@11.28.5`）。

```bash
pnpm install
pnpm verify          # tsc --noEmit && vitest run && node scripts/build.mjs
pnpm dev             # esbuild watch 到 dist/mindweave
pnpm test            # vitest run
pnpm test:watch
```

开发/验收可选：

```bash
pnpm mock:server     # 127.0.0.1:8787 本地 OpenAI-compatible mock；不会发外部请求
pnpm demo:build      # 从 examples/reference 确定性重建 demo 笔记/报告/清单
pnpm demo:setup      # 把 dist/mindweave 刷新进 examples/demo-vault
pnpm licenses list --prod
```

把构建目录 `dist/mindweave/` 复制到测试 vault 的 `.obsidian/plugins/mindweave/`，或直接打开 `examples/demo-vault`（首次信任提示会被 Obsidian 显示）。本地 mock 设置：Base URL `http://127.0.0.1:8787/v1`，模型 `mock-mindweave`，Key `test-only-mock-key`（**仅测试**；测试后请用设置页清除）。详细见 [docs/architecture.md](docs/architecture.md)、[docs/verification.md](docs/verification.md)。

## 代码地图

- `src/core/**`：纯逻辑、无 Obsidian DOM。新抽取/规范化/覆盖/渲染逻辑优先放这里并加单测。
- `src/main.ts` / `settings.ts` / `import-modal.ts`：Obsidian 适配，保持薄层。
- `src/plugin/storage.ts`：写盘安全不变式（备份、路径、防覆盖）。
- `src/core/extract/pdf.ts` / `docx.ts`：本地抽取。只在测试中使用 `enableEval` 等不必要选项；不使用网络。
- `tests/`：Vitest（node）；fixtures 在 `examples/source-docs/` 与 `tests/`。
- `scripts/build.mjs`：esbuild bundle + 复制 pdf worker/CMaps/fonts/许可证；若新增运行时资产记得沿同样路径复制。

## 不可破坏的契约

- 没有用户勾选知情确认，不发送请求。
- 原始文件/路径/文件名/其他笔记/遥测不入模型请求；API Key 只发给用户配置端点，不写进 prompt 或笔记。
- 最终节点的 sourceRefs 必须是现存源块 ID；未知引用剔除并产生警告。
- 覆盖由独立 `analyzeCoverage` 计算，不相信模型自报。
- 写盘前备份；手写同名笔记不得覆盖；报告/清单先于笔记写入。
- 生成 Markdown 继续保持一个 H1 + 4 空格缩进列表，兼容 Living Mindmap。
- 超限是明确错误而不是悄悄截断。

## 测试要求

- 每个新测试要说明它防的是哪个**用户可观察的回退**（输入→输出、状态转换、错误映射、边界/优先级），而不是复制实现细节。
- 涉及提取器：用自编/公开许可 fixture；不提交真实教材或私人文档。PDF 与 DOCX 最好都有。
- 涉及写盘：用 fake vault；涉及网络：用 fake `HttpTransport`，不要真实请求。
- 不要在测试里加入真实密钥；`tests`/`examples` 不可引用 `%APPDATA%`、用户 vault 等本机路径。
- 运行 `pnpm verify`；提交 demo/资源改动时同时重建 `examples/demo-vault` 并检查 `git diff` 不包含多余数据。

## PR 检查清单

- [ ] 说明问题、用户影响、方案与取舍；
- [ ] 新增/更新测试（或解释为什么只改文档/素材）；
- [ ] `pnpm verify` 通过；
- [ ] 若改 UI/数据流/隐私/路线图，同步 README（中英）与对应 docs；
- [ ] 若改数据格式，更新 `docs/source-format.md` 与迁移说明；
- [ ] 若新增第三方依赖或素材，更新 `THIRD_PARTY_NOTICES.md` / `licenses/` 并确认许可证兼容；
- [ ] 没有提交 `.tmp`、`node_modules`、测试 Key、日志或私人内容；
- [ ] 若是从演示文件派生新截图，确保裁掉无关个人资料并在说明写清 mock/真实环境。

## 评审期望

- 在 v0.1 阶段，优先修**正确性、可追溯性、数据安全、易用性**；新功能需对应路线图阶段或先讨论。
- 代码尽量小、直接、可测；避免为未到来功能过度抽象。
- 中文 UI/文档为主，英文 README 同步；提交说明中英均可。

## 许可

提交贡献即表示你同意以 [MIT License](LICENSE) 授权你的贡献。请勿提交你无权再许可的代码、字体、教材或图片。
