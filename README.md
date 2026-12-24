<div align="center">
  <img src="assets/logo.svg" width="88" alt="知序 MindWeave" />
  <h1>知序 MindWeave</h1>
  <p><strong>从文档到知识体系，再到能背下来的结构。</strong><br />把 PDF、Word 变成有层级、可折叠、能回到原文的 Markdown 大纲与思维导图。</p>
  <p>开源 Obsidian 插件 · <a href="https://github.com/chesneysun/obsidian-mindweave"><code>chesneysun/obsidian-mindweave</code></a> · v0.1.0 预览版</p>
  <p>
    <a href="README.md">简体中文</a> ·
    <a href="README.en.md">English</a> ·
    <a href="docs/privacy.md">隐私</a> ·
    <a href="docs/roadmap.md">路线图</a> ·
    <a href="CONTRIBUTING.md">贡献</a>
  </p>
  <p>
    <img alt="version" src="https://img.shields.io/badge/version-v0.1.0-6d4aff" />
    <img alt="license" src="https://img.shields.io/badge/license-MIT-22c55e" />
    <img alt="Obsidian" src="https://img.shields.io/badge/Obsidian-1.11.4%2B-7c3aed" />
    <img alt="status" src="https://img.shields.io/badge/status-preview-f59e0b" />
    <img alt="built for recall" src="https://img.shields.io/badge/built%20for-recall-6d4aff" />
    <a href="https://github.com/chesneysun/obsidian-mindweave/actions/workflows/verify.yml"><img alt="Verify" src="https://github.com/chesneysun/obsidian-mindweave/actions/workflows/verify.yml/badge.svg" /></a>
  </p>
</div>

> **背书最难的从来不是“没看过”，而是知识没有骨架、回忆没有线索、记错时无从核对。**
> 知序 MindWeave 把厚材料变成一张**能背的地图**：用导图看全局，用折叠大纲逐点回忆，卡住时回到原文核对。v0.1 先把结构、来源、覆盖和编辑安全做好；遮挡背诵、主动回忆与掌握度标记已列入 v0.4，不提前宣称。

## 为什么适合背书

它不是“一键摘要”工具，而是把学习资料整理成**能反复回忆、能核对来源**的知识结构。

| 背书时的好处 | v0.1 怎么做 |
| --- | --- |
| **先搭骨架，再填细节** | 把长段落整理成「章节 → 主题 → 要点」的层级树；节点是短标题，适合先记框架，再逐层往里填 |
| **定义、要件、效果、例外不容易被摘要吞掉** | 结构化提示词明确要求保留定义、构成要件、效果、例外、数字与对比；节点带 `term` / `rule` / `requirement` / `exception` 等受控类型 |
| **同一份笔记，既能看全貌也能逐点背** | Living Mindmap 看整章分支；Markdown 大纲可折叠，先遮住子分支回忆，再展开对照；两种视图用的是同一份 `.md`，不会多出一套副本 |
| **卡住时能回原文找依据** | 每个主题绑定来源块（如 `p1-b04`、`d-b003`）；覆盖报告列出节点→来源，manifest 保存完整源块，不用凭印象猜 |
| **结构上漏没漏，心里有数** | 每个源块都要被引用或明确省略；有遗漏、未知引用、结构警告都会在预览与报告里指出，100% 覆盖也可以一眼核对 |
| **敢反复生成，也敢手改** | 先预览再保存；重跑先备份；手写同名笔记绝不覆盖；纯 Markdown 可读可 diff，不锁在某个工具里 |

> 覆盖是“源块是否被交代”的结构核对，不等于语义绝对正确；重点结论仍要回到原文。

### 一套大纲，三种背法（v0.1 就能用）

1. **搭框架——先看导图**：打开 Living Mindmap，先记“这一章分哪几块、彼此什么关系”，别一上来抠字。
2. **逐层回忆——折叠大纲**：回到 Markdown 大纲，折叠子分支，先默写要点再展开；这是零成本的手动回忆练习（自动遮挡与掌握度标记在 v0.4 路线图中）。
3. **回原文校准——看溯源**：卡壳或不确定的地方，按覆盖报告的「节点 → 来源」回到源块核对，别让 AI 的概括替代原书。

**尤其适合**法考、考研、医学、金融等“定义多、要件多、例外多、需要多轮复盘”的科目，也适合把长报告、书稿整理成可复用的知识框架。
**少花时间抄大纲，多花时间背下来。** 遮挡背诵、主动回忆、掌握度标记这些更强的背诵工具，是 v0.4 的下一步——v0.1 先把最值得背的“骨架”做可靠。

## 30 秒看全流程

![真实 v0.1 界面制作的 30 秒演示](assets/demo.gif)

> GIF 用真实 v0.1 界面截图制作（30 秒，8 帧）；自动验收使用本机 OpenAI-compatible **mock** 模型端，不会调用真实模型。图中 `http://127.0.0.1:8787/v1` 是本机测试地址，不代表默认配置。

### 一图看懂：原始 PDF → 可编辑导图

[![原始 PDF 与生成的 Living Mindmap 对照](assets/comparison-source-mindmap.png)](assets/comparison-source-mindmap.png)

左边是自编的原创示例文档，右边是 v0.1 实际生成的 Living Mindmap。41 个源块被整理成 44 个主题、4 层，覆盖报告显示 41/41 已交代（引用 39，明确省略 2，未解释 0）。

## 这是什么

大多数 PDF→Markdown 工具只给你一堆文字；而「看懂、记住、再次找到」需要的是**结构**。知序 MindWeave 是一个 Obsidian 插件：它在本地抽取 PDF / Word 的文字层，把带编号的原文块交给**你自己配置的** OpenAI 兼容模型整理成层级大纲，再生成：

- 一份可折叠、可继续编辑的 Markdown 大纲（同时是 Living Mindmap 的输入）；
- 一份覆盖报告：哪些原文被引用、哪些被明确省略、哪些没有被解释；
- 一份溯源清单（JSON）：保存原始源块、节点→来源映射、模型与版本等元数据。

**原文件不会上传。** 只有在你勾选知情确认后，抽取出的文本块（含源块编号）与文档基本信息才会发送到你配置的模型服务。详见[隐私政策](docs/privacy.md)与[数据流](docs/data-flow.md)。

## v0.1 现在能做什么

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 文字层 PDF 导入 | ✅ | `pdfjs-dist` 本地抽取；按页面坐标重建标题、段落、项目符号；页码/页脚会被清理 |
| 标准 DOCX 导入 | ✅ | Mammoth 转 HTML；保留标题层级、列表层级、表格行文本；忽略图片（并给出警告） |
| 结构化大纲 | ✅ | 通过 OpenAI 兼容 `/chat/completions` 生成；严格规范化为受控 `kind`，过滤不存在的 sourceRefs |
| 来源溯源 | ✅ | 每个节点 `sourceRefs`；PDF 用 `pXY-bNN`，DOCX 用 `d-bNNN`；报告列出节点→来源映射 |
| 覆盖核对 | ✅ | 区分已引用、明确省略、未解释、未知引用、已省略又被引用等；预览中显示百分比与站内自检 |
| 预览后再保存 | ✅ | 先看标题、结构、主题数、层数、覆盖与警告；不直接改动知识库 |
| 编辑安全 | ✅ | 重跑同名 MindWeave 笔记时先备份；手写同名笔记**永不覆盖**，改用 `标题 (2).md`；报告与清单先于笔记写入 |
| 一键查看报告 | ✅ | 保存成功页可打开报告；命令面板/文件菜单可打开当前笔记的覆盖报告 |
| 大纲 ↔ 思维导图 | ✅ | 生成页可直接打开 Living Mindmap；同一份 H1 + 4 空格列表 Markdown；可一键切回 Markdown 大纲 |
| 模型设置 | ✅ | 自定义 Base URL、模型名、API Key；测试连接；输出语言、输出目录、源文字上限、最大输出、是否备份 |
| API Key 保管 | ✅ | 优先 Obsidian SecretStorage（1.11.4+）；无法使用时回退到本机插件 `data.json`；不写进笔记/报告/manifest |
| 示例与文档 | ✅ | 原创 PDF + DOCX 示例、可直接打开的示例库、覆盖报告、路线图、隐私/数据流、贡献与反馈模板 |
| 自动测试与构建 | ✅ | 34 项 Vitest 测试；typecheck；esbuild 单文件产物；PDF worker、CMap、标准字体随构建输出 |

### v0.1 明确**不**做

- **不做扫描件 OCR / 图片文字识别**。只有文字层的 PDF 才能处理；纯扫描 PDF 会明确报错并提示先 OCR，不假装成功。图片、公式、手写批注不会进入模型。
- **不保证模型理解绝对正确**。覆盖报告能核对“每个源块是否被交代”，不能证明模型的概括没有偏差；请先看预览与报告。结构化输出已做严格校验，但 v0.1 没有人工逐句引证界面。
- **不内置向量数据库、不自动增量更新、不直接改幕布**。幕布等外部工具的兼容导出是 v0.3 的候选方向，不是当前功能。
- **不做主动回忆/遮挡背诵/掌握度标记**，这些属于 v0.4。
- **不官宣跨平台支持**。v0.1 在 Windows 11 + Obsidian 1.16.2 实机验证；Obsidian 最低版本声明为 1.11.4。macOS/Linux 尚待验证。
- **尚未上架 Obsidian 社区插件市场**。当前是源码预览版；可按[安装](#安装)从构建产物安装。

## 安装

### 先决条件

- Obsidian 桌面版 **1.11.4 或更新**（实机验证版本：1.16.2；Explorer）
- 构建需要 Node.js 20+ 与 pnpm（仓库锁定 `pnpm@11.28.5`）
- 可选但推荐：[Living Mindmap](https://github.com/Chansocheat-Tieng/obsidian-living-mindmap) 0.2.4+，用于把生成的 Markdown 笔记渲染成可编辑思维导图。不装也能得到完整 Markdown 大纲、报告与清单。

### 方式 A：打开可直接看的示例库（不配置 API Key 也能看）

1. 在 Obsidian 中选择「打开其他仓库 / Open folder as vault」，选中 `examples/demo-vault`；
2. 首次打开会弹出「是否信任这个仓库的作者？」——因为示例库内置了预编译插件。你可以在检查源码后选择信任；不想信任就选安全模式，仍可阅读笔记；
3. 打开 `开始这里.md`，点击示例笔记与覆盖报告；无需 API Key 即可查看已生成结果，并可试用「切换大纲 / 导图」；
4. 想自己导入 `examples/source-docs/` 的原文件时，在 **设置 → 第三方插件 → 知序 MindWeave** 填入自己的密钥。

示例库里的 `MindWeave` 与 Living Mindmap 是这份仓库的构建产物（Living Mindmap 为 MIT 第三方插件，原许可保存在 `licenses/`）。

### 方式 B：从源码安装到自己的知识库

```bash
pnpm install
pnpm verify          # typecheck + 34 项测试 + build
pnpm build           # 产出 dist/mindweave（含 main.js、worker、cmaps、字体、manifest、styles）
```

把 **整个 `dist/mindweave/` 目录**复制到：

```text
<你的知识库>/.obsidian/plugins/mindweave/
```

也可以直接解压本仓库已经打好的 [`dist/obsidian-mindweave-0.1.0.zip`](dist/obsidian-mindweave-0.1.0.zip)：压缩包内是 `mindweave/` 目录，把它放进 `<你的知识库>/.obsidian/plugins/` 即可。

然后打开 Obsidian → 设置 → 第三方插件 → 启用 **知序 MindWeave**。重新打开已有知识库后，右下角会出现 `知序 MindWeave` 状态栏入口；在任意 Markdown 文件右键菜单、命令面板也能找到 MindWeave 命令。

要重建示例库里的预编译插件，可在 `pnpm build` 后运行：

```bash
pnpm demo:setup
```

> 仓库地址：<https://github.com/chesneysun/obsidian-mindweave>。v0.1.0 当前通过源码与 `dist/` 预构建分发，尚未创建签名的 GitHub Release；下载 zip 或按上面的步骤安装即可。

## 配置模型

点击 **设置 → 第三方插件 → 知序 MindWeave**（或右下角状态栏入口后进入设置），填写：

| 设置 | 默认值 | 说明 |
| --- | --- | --- |
| API Base URL | `https://api.deepseek.com/v1` | 任何 OpenAI 兼容的 `/chat/completions` 服务；也可填本机代理 |
| 模型名称 | `deepseek-chat` | 以你选择的服务为准 |
| API Key | 空 | 推荐 DeepSeek，也可用其他兼容服务；保存后优先进入 Obsidian SecretStorage |
| 输出文件夹 | `MindWeave` | 生成的笔记、报告、清单、备份都放在这里 |
| 输出语言 | 跟随原文 | 可选 `跟随原文` / `简体中文` / `English` |
| 单次最大源字符 | `60000` | 超过会直接提示拆章，而不是静默截断 |
| 最大输出 tokens | `8192` | 传给 `/chat/completions` 的 `max_tokens` |
| 覆盖前备份 | 开 | 重跑同名 MindWeave 产物前，把旧版写入 `Backups/` |

填写后可点 **测试连接**：它只发送一条极小的中文测试请求，不读取任何笔记内容。API Key 输入框永不显示明文；**清除 Key** 会同步清除 SecretStorage 中的值。

![MindWeave 设置界面](assets/screenshots/05-settings.png)

## 使用流程

1. **打开导入**：点击右下角状态栏 `知序 MindWeave`，或右键文件 → `知序 MindWeave：导入 PDF / Word`，或命令面板运行 `知序 MindWeave：导入 PDF / Word 生成思维导图`。
2. **选择文件并确认数据去向**：选择 PDF / DOCX；勾选「我知悉并将待抽取文本发送至 …」。未勾选时生成按钮保持禁用。
3. **本地抽取**：PDF.js / Mammoth 在本机提取文字层；显示页数、源块数、警告。
4. **模型生成**：只发送带源块编号的抽取文本与文档基本信息（不发送原文件、不发送 API Key 给模型之外的任何地方）。
5. **预览后再保存**：查看标题、44 个主题、层级、覆盖率、复习自检、提取警告与结构预览。可重新选择文件。
6. **保存**：生成 `.md`、`report.md`、`manifest.json`；成功后打开笔记，并可点击「打开思维导图」或「打开覆盖报告」。

![导入与知情确认](assets/screenshots/01-import-and-consent.png)
![结构预览与覆盖](assets/screenshots/02-preview-and-coverage.png)
![保存成功](assets/screenshots/03-saved-note-report-manifest.png)
![Living Mindmap 结果](assets/screenshots/04-living-mindmap.png)

### 生成的目录结构

```text
MindWeave/
├── 学习科学：把努力用在记忆的关键处.md
├── Reports/
│   ├── 学习科学：把努力用在记忆的关键处.report.md
│   └── 学习科学：把努力用在记忆的关键处.manifest.json
└── Backups/                         # 仅存在旧产物时
    ├── 20261224-000000-学习科学：把努力用在记忆的关键处.md
    ├── 20261224-000000-……report.md
    └── 20261224-000000-……manifest.json
```

- **笔记**：YAML frontmatter（`mindweave` 版本、来源名、来源类型、SHA-256、创建时间、节点数、覆盖等）+ 一个 H1 根标题 + 4 空格缩进的嵌套无序列表。它既是 Obsidian 可折叠大纲，也是 Living Mindmap 可直接渲染的格式。
- **覆盖报告**：概览、覆盖结果、模型明确省略、结构警告、提取警告、节点→来源映射、带引用次数的源块索引。
- **溯源清单**：完整源块文本、来源 hash、覆盖结果、模型名/端点、版本与时间；便于复查「这句话从哪里来」。字段说明见 [docs/source-format.md](docs/source-format.md)。

### 溯源与覆盖怎么读

| 情况 | 含义 |
| --- | --- |
| ✅ 已引用 | 至少一个节点 `sourceRefs` 指向该源块 |
| 📝 明确省略 | 模型在 `omitted` 中说明理由（如页眉页脚、重复标题；**不能**借省略隐藏规则/定义/数字） |
| ⚠️ 未解释 | 既未引用也未列明省略；表示结构生成有漏，需复核 |
| ⛔ 未知引用 | 模型引用了不存在的块编号；规范化时会剔除并产生警告，不会留着假装可追溯 |
| ⚠️ 已省略又被引用 | 同一块同时出现在两边；报告会单列，需人工判断 |

覆盖率 =（已引用 ∪ 明确省略）÷ 源块数。**100% 覆盖只说明每个源块被交代过，不代表每句话都被正确理解。** 请仍以「节点→原文」对比与覆盖报告为准。

### 大纲与导图切换

- 生成成功页：点击 **打开思维导图** —— 首次验证时已实际打开 Living Mindmap 并展示完整导图。
- 在 Markdown 文件上：右键 → **知序 MindWeave：切换大纲 / 导图**。
- 命令面板：**知序 MindWeave：一键切换大纲 / 导图**（从导图返回时，如果同一文件已有 Markdown 标签页，会优先切回它）。
- 没有安装 Living Mindmap 时：提示安装，并明确告知当前笔记仍是可折叠的 Markdown 大纲；不会报错退出。

## 隐私与数据流

**最重要的一句话：原文件不上传；在你确认之前不会发送任何文档内容；没有遥测。**

1. **本地**：PDF / DOCX 字节只进入本机 `pdfjs-dist` / `mammoth` 抽取器，转为带编号的源块；源 hash 与完整源块只写入本地笔记的 manifest。
2. **你确认后**：通过 Obsidian `requestUrl` 向 **你配置的** `/chat/completions` 端点发送：系统提示词、抽取文本（含源块编号）、文档类型、页数、源块数、输出语言、模型名；请求头携带你配置的 API Key（只发给该端点）。
3. **不发送**：原始 PDF/DOCX 字节、文件路径、笔记库中的其他笔记、API Key 到其他端点、遥测/使用统计。**v0.1 不发送文件名。**
4. **模型返回后**：JSON 只在本机规范化与校验；写入你的知识库。报告、清单、备份都在本地；v0.1 没有云端存储。
5. **第三方边界**：使用 DeepSeek 或其他远程模型时，抽取文本会离开本机并受该服务条款约束；敏感资料请使用你被授权的服务或本机兼容模型端。
6. **密钥**：Obsidian SecretStorage 优先。旧环境回退到 `data.json` 明文（本机、不随仓库发布）；从不在日志、报告或笔记中写入 Key。设置页有一键清除与连接测试。

详细政策见 [docs/privacy.md](docs/privacy.md)，逐步数据流见 [docs/data-flow.md](docs/data-flow.md)。**截图中的 `127.0.0.1:8787` 是本机 mock 验收端点，不是默认值。**

## 路线图

| 版本 | 主题 | 状态 / 本次调整 |
| --- | --- | --- |
| **v0.1** | PDF / Word 导入、Markdown 转换、双视图与折叠 | ✅ 已在本仓库落地；并把**基础溯源、覆盖报告、预览确认、备份与不覆盖手写笔记**提前进 v0.1，让第一版可被信任 |
| **v0.2** | 原文溯源、状态记忆、编辑稳定性、数据备份 | ⏳ 下一步：源块高亮/跳转、节点级查看原文、备份恢复向导、重生成冲突处理、跨会话状态记忆 |
| **v0.3** | 聚焦模式、节点详情、快捷键、导入导出 | 计划：聚焦分支、节点面板、快捷键方案、**可逆导出/外部大纲兼容（含幕布格式的候选评估）** |
| **v0.4** | 主动回忆、遮挡背诵、掌握程度标记 | 计划：先有稳定结构再做练习；遮挡与回忆结果只保存在本地 |
| **v0.5** | 增量更新、AI 局部处理、自定义学科模板 | 计划：按章节局部重生成、差异合并、模板化结构；仍以人工预览为闸门 |
| **v1.0** | 性能优化、跨平台验证、完整文档、正式发布 | 目标：长文档与大库性能、Windows/macOS/Linux 验证、无障碍、稳定 API、正式发布 |

完整说明与「v0.1 为什么提前做覆盖与安全」见 [docs/roadmap.md](docs/roadmap.md)。路线图是方向不是承诺；欢迎用 issue 讨论优先级。

## 示例与原创声明

- `examples/source-docs/学习科学：把努力用在记忆的关键处.pdf` 与同名 `.docx` 是 **MindWeave 自编原创演示资料**，可用 `scripts/generate_demo_docs.py` 重新生成；可用于自由学习与再分发。**仓库不包含任何商业法考教材、用户私人文档或由此生成的导图。**
- `examples/reference/学习科学.outline.json` 是为可重复 demo 手工编写的参考大纲；`pnpm demo:build` 会把它通过真正的规范化、覆盖与渲染代码生成示例库。真实模型输出不保证与它一致。
- 截图与 30 秒 GIF 来自 v0.1 在本机 Obsidian 1.16.2 上的实际验收界面（模型端为本地 mock）；见 [docs/verification.md](docs/verification.md)。
- 示例库内置的 Living Mindmap 0.2.4 版权与许可见 `licenses/living-mindmap.LICENSE.txt`；我们未修改其代码。其他第三方许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 测试与验证

- `pnpm verify`：TypeScript 严格 typecheck + **34 项测试** + esbuild 生产构建通过。
- 抽取：同一份原创 2 页 PDF 与 DOCX 都得到 41 个源块；验证了标题/段落/列表/表格行、页码过滤、错误类型与稳定 ID。
- 规范化与覆盖：未知引用清洗、未解释块检测、100% 覆盖、已知/未知/重复/已省略又引用分类、稳定节点 ID。
- 模型层：URL 规范化、Bearer 头、JSON mode 与一次无 `response_format` 的兼容重试、缺 Key / HTTP 错误 / 空响应。
- 保存安全：备份路径、同一秒碰撞、手写笔记让位、MindWeave 笔记复用路径。
- 实机：在本机 Obsidian 1.16.2（Windows 11）从状态栏入口打开导入，选 DOCX → mock 模型 → 预览 44 主题 / 41 个源块 / 100% 覆盖 → 保存到 `MindWeave/` → 打开 Living Mindmap 看到完整导图。验收后已清除测试 Key、恢复默认配置，并卸载临时测试插件/删除临时输出、还原测试 vault 的社区插件列表与标签页；公开示例保留在 `examples/demo-vault`。详见 [docs/verification.md](docs/verification.md)。
- **尚未验证**：真实 DeepSeek 账号请求（本轮用本地 mock 验证协议与 UI 全链路）、macOS/Linux、超大文件性能与移动端。欢迎在 issue 报告你的环境。

细节与可复现命令见 [docs/verification.md](docs/verification.md)。开发时可用 `pnpm mock:server` 启动零网络的本地 OpenAI 兼容 mock，再配置 `http://127.0.0.1:8787/v1` 体验完整流程。

## 已知限制

- 仅支持**有文字层**的 PDF 与标准 DOCX；扫描件/图片 PDF 请先用 OCR（v0.1 明确报错，不宣称支持）。
- PDF 的标题/段落/列表是按文字层坐标做启发式重建；多栏、侧栏、表格、脚注、公式可能还原不佳。PDF 表格行与 DOCX 表格行都作为普通文本块送入模型。
- DOCX 图片、脚注、批注、修订、公式不会被抽取；出现图片时会给出 `DOCX_IMAGES_SKIPPED` 警告。DOCX 没有稳定页码，溯源定位到块编号。
- 单次源文本默认上限 60,000 字符；超限不会截断，而是要求拆章。长书应拆分为章节使用。
- 模型输出存在随机性；报告只做「源块是否已被交代」的结构性核对，不能保证语义完全正确。请人工复核，重要结论回到原文。
- 仅有 OpenAI 兼容的非流式 chat completion；尚不支持其他专用 SDK、函数调用或本地内置模型。
- v0.1 的 `toggle` 从导图返回优先已有的同文件 Markdown 叶子；若没有则新开标签。连续反复切换可能留下多个标签页（后续优化）。
- 只面向 Obsidian 桌面端；未做移动端适配。Obsidian 1.11.4 为最低版本，但仅在 1.16.2 实机验证。

## 参与贡献

- 发现 Bug：请用 [Bug 反馈模板](../../issues/new?template=bug_report.yml)，附 Obsidian 版本、系统、复现步骤与最小示例（勿上传私人文档或密钥）。
- 想法/路线图：用 [功能建议模板](../../issues/new?template=feature_request.yml) 说明使用场景与优先级。
- 提交代码前请读 [CONTRIBUTING.md](CONTRIBUTING.md)、[架构说明](docs/architecture.md) 与 [数据格式](docs/source-format.md)，运行 `pnpm verify`。
- 安全问题请按 [SECURITY.md](SECURITY.md) 私下报告，不要先开公共 issue。
- 这个项目最需要帮助的方向：真实文档的抽取鲁棒性、覆盖/引用质量评估、跨平台实机验证、无障碍与中文可用性。

## 许可证与致谢

- 本项目代码与原创文档、示例文字：**[MIT License](LICENSE)**（© 2026 MindWeave contributors）。
- 感谢 [Obsidian](https://obsidian.md/)、[Living Mindmap](https://github.com/Chansocheat-Tieng/obsidian-living-mindmap)、[PDF.js](https://mozilla.github.io/pdf.js/)、[Mammoth](https://github.com/mwilliamson/mammoth.js) 与所有开源依赖。第三方许可与归属见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 与 `licenses/`。
- 变更记录见 [CHANGELOG.md](CHANGELOG.md)。

<p align="center"><sub>从文档到知识体系。把努力用在记忆的关键处。</sub></p>
