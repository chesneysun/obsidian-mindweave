# 验收记录（v0.1.0）

时间：2026-12-23 至 2026-12-24（Asia/Shanghai）。本文件只记录**实际做过**的检查；未做的写在最后。

## 环境

| 项 | 值 |
| --- | --- |
| OS | Windows 11 家庭版 中文版（NT 10.0.26300） |
| Obsidian | 1.16.2（desktop；安装器版本号 1.12.7 不代表 app 版本） |
| Node.js | v24.22.3（bundled runtime）与 v22.23.2（PATH）；两者 `pnpm verify` 均通过 |
| pnpm | 11.28.5（仓库 `packageManager` 锁定） |
| 模型端点 | 仅本机 `http://127.0.0.1:8787/v1` 的 OpenAI-compatible mock；未使用真实 API Key |

## 可复现的自动验证

```powershell
# 在仓库根目录（本次使用 bundled node/pnpm）
pnpm install
pnpm verify       # tsc --noEmit && vitest run && node scripts/build.mjs
```

最终结果：**3 个测试文件 / 34 项测试全部通过；typecheck 0 错误；build 退出 0**。

- `tests/core.test.ts` — 16 项
  - JSON 围栏/前后文/坏 JSON/空输出；规范化与 stable id；未知引用清洗；100% 覆盖；unexplained；空 nodes 拒绝；渲染与 round-trip；slug；报告；provider URL、Bearer、JSON mode、一次兼容回退、错误处理；生成编排；**prompt 不含文件名/路径**。
- `tests/extraction.test.ts` — 10 项
  - 真实原创 PDF（2 页，41 源块）与 DOCX（41 源块）；标题、列表、表格行、页脚清理、稳定 ID、hash、内容长度相近；不支持扩展、空文件、坏 PDF 错误。
- `tests/storage.test.ts` — 8 项
  - 路径清理、输出路径、时间戳、生成签名识别、新文件创建、备份、同秒冲突 `-2`、手写笔记让位 `(2)` 与生成笔记复用。

构建产物（`dist/mindweave/`）：`main.js` ≈2.2 MB（esbuild CJS），`pdf.worker.min.mjs` ≈1.3 MB，以及 `manifest.json`、`styles.css`、`cmaps/`、`standard_fonts/`。pdfjs-dist 的字体加载警告出现在测试 stderr（TT undefined function），不影响文本抽取；源级 warnings 仅为 `PDF_LAYOUT_HEURISTIC` 与 `DOCX_NO_PAGES`。

## 实机验收（Obsidian 1.16.2）

说明：这是在本机已有的、已信任的测试 vault 中安装当前构建进行的验收。新建的示例库 `examples/demo-vault` 首次打开会触发 Obsidian 的“信任仓库作者？”安全提示；按规则未替用户点这个提示，因此没有在自动验收中启用示例库。示例库内容由同一套 `build-demo` 代码和已实测的构建组成。

### 步骤与观察

1. 将 `dist/mindweave/` 安装至测试 vault 的 `.obsidian/plugins/mindweave/`，在 `community-plugins.json` 启用；重启后右下角出现 `知序 MindWeave` 状态栏入口。
2. 从状态栏打开导入窗口：显示当前模型服务 `http://127.0.0.1:8787/v1 · mock-mindweave`、v0.1 支持范围、两份数据去向说明与必须勾选的知情确认。
3. 通过原生文件选择器选择 `examples/source-docs/学习科学：把努力用在记忆的关键处.docx`。选后只显示文件名、大小与「已选择 / 更换文件」，不再残留“未选择任何文件”的旧文案（这是自动验收中发现并修复的 UI 问题）。
4. 勾选确认 → 点「开始生成预览」。本地抽取出 **41 个源块**；mock 模型返回参考结构。
5. 预览显示：**44 个主题 · 4 层 · 41/41 源块已交代（100%）· 引用 39 · 明确省略 2 · 未解释 0**；复习自检：通过；提取警告：DOCX 无稳定页码。未写盘。
6. 点击「生成并保存到 Obsidian」。写入 `MindWeave/学习科学：把努力用在记忆的关键处.md`、`MindWeave/Reports/…report.md`、`MindWeave/Reports/…manifest.json`；Obsidian 弹出生成完成通知。
7. 点击成功页「打开思维导图」：Living Mindmap 视图打开，窗口标题变为 `学习科学：把努力用在记忆的关键处 — Mindmap - law - Obsidian 1.16.2`，完整导图可见。截图记录在 `assets/screenshots/04-living-mindmap.png`（裁掉 vault 侧栏以保护无关资料）。
8. 检查生成文件：笔记 frontmatter 与 H1+4空格列表正确；覆盖报告包含 41 行源块索引与节点映射；manifest 有完整 41 个源块、源 hash、coverage 与生成元数据。
9. 检查 mock 请求日志：1 次请求，2 条消息，含源块编号，`Authorization` 存在，字符量 3,204（该次试跑构建）。**未发现原文件字节、vault 其他内容、API Key 出现在 prompt/日志正文中。**
10. 清理并还原测试 vault：通过设置页「清除 Key」移除 dummy SecretStorage key（界面弹出“已清除 MindWeave API Key。”，输入框恢复占位符）；恢复默认 Base URL `https://api.deepseek.com/v1`、模型 `deepseek-chat`、outputLanguage `source`；删除临时输出 `MindWeave测试/`；验收结束后**卸载临时安装的 mindweave 插件、删除 `MindWeave/` 示例输出、把 `community-plugins.json` 和 workspace 还原为测试前的原始笔记单标签**，并删除 Obsidian 的插件脚本缓存。测试前曾切换打开过 `examples/demo-vault` 的首次信任界面（未点信任），随后已将 `obsidian.json` 还原并重新打开 law vault。公开示例仅保留在仓库的 `examples/demo-vault`。

### 自动验收中发现并修复的问题

- `isGeneratedNoteMarkdown` 导出缺失 → 补全并加入单测。
- `openAsMindmap` 重复打开 Markdown 标签 → 若当前已激活目标笔记则不再新开。
- 首次选择文件后界面仍显示原生“未选择任何文件” → 改为选中后只显示文件行和「更换文件」。
- 预览中重复/无用的样式变量清理。
- `pnpm verify` 自调用 `pnpm` 在部分环境失败 → 改为 `tsc --noEmit && vitest run && node scripts/build.mjs`。
- 提示词中移除来源文件名（并加单测），使“不发送文件名/路径”的文档承诺与实现一致。
- `build` 默认只带 worker/CMap/fonts → 更新为同时带许可证与第三方声明。

### 未验证 / 已知缺口

- **真实 DeepSeek（或其他远程模型）请求未验**：本次只有本地 mock 协议验证；因此不宣称“DeepSeek 实际生成质量已验证”。填写真实 Key 后的首次请求、限流、超时与模型 JSON 质量需用户实测。
- **v0.1 无真实云端上传**，只有 mock 本地请求；`requestUrl` 与 JSON mode fallback 用单元测试/类型覆盖。
- **右键菜单/命令面板的 toggle 回程**：`toggleMindmapView` 逻辑存在，但实机只验证了“成功页打开 Living Mindmap”（走同一 `executeCommandById` 命令路径）。未单独完成右键点击切回大纲的实机验证；默认快捷键也尚未做完整键盘走查。
- **扫描版 PDF、OCR、复杂 PDF 布局、超大文档、跨平台、移动端、真实大库性能**未验。
- 示例库首次打开的信任提示未由自动化点击（应由用户本人决定）；其预编译插件与笔记渲染用构建/文件检查验证，未在该库内重新走一次信任后的界面导入。
- GIF 是真实界面截图拼接的 30 秒动画（非录屏、无音频）；帧内 mock URL 为测试环境。

## 证据文件

- 视觉：`assets/demo.gif`、`assets/comparison-source-mindmap.png`、`assets/screenshots/01…05`。
- 生成结果：`examples/demo-vault/MindWeave/…`。
- 自动测试：`tests/*.test.ts`；构建脚本：`scripts/build.mjs`。
- 原文件与参考大纲：`examples/source-docs/`、`examples/reference/学习科学.outline.json`。

> 这些记录是内部验收说明，不构成安全审计或对所有环境的保证。
