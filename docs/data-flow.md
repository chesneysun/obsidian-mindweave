# 数据流：一份文档在 v0.1 里经过哪里

> 对应版本 v0.1.0。隐私边界摘要见 [privacy.md](privacy.md)。English version: [data-flow.en.md](data-flow.en.md)。

## 总览

```mermaid
flowchart LR
    subgraph LOCAL["本机（默认不出网）"]
        A["用户选择 PDF / DOCX"] --> B["PDF.js / Mammoth 抽取"]
        B --> C["源块 + 编号<br/>p1-b01 / d-b001"]
        C --> D["生成请求预览与知情确认"]
        E["模型返回 JSON"] --> F["规范化 + sourceRefs 校验"]
        F --> G["覆盖分析 + 内部 Markdown 自检"]
        G --> H["结构预览：不写盘"]
        H -->|用户点保存| I["写入 report.md + manifest.json + note.md"]
        I --> J["可选备份 → 打开笔记 / 报告 / 导图"]
    end
    subgraph REMOTE["你配置的模型端点（远程或本机）"]
        M["/chat/completions"]
    end
    D -->|"用户勾选并点击生成后：带编号文本 + 文档基本信息 + API Key（仅此端点）"| M
    M -->|"JSON：title / nodes[sourceRefs] / omitted"| E
    A -.->|"不发送：原始文件字节、路径、文件名、其他笔记"| M
```

没有用户的勾选确认，虚线“不发送”就是全部：插件不会自动发请求，也不会有默认上传。

## 步骤与边界

| # | 位置 | 发生什么 | 出网？ |
| --- | --- | --- | --- |
| 1 | Obsidian 渲染进程 | 用户从右下角状态栏 / 文件菜单 / 命令面板打开导入窗口 | 否 |
| 2 | 本机 | 用户选 PDF/DOCX；窗口显示文件大小；勾选知情确认 | 否 |
| 3 | 本机 | `extractDocument` 计算 SHA-256，PDF.js/Mammoth 抽取，按页或顺序生成源块 | 否 |
| 4 | 本机 | `buildOutlineMessages` 将源块格式化为 `[id] (KIND) text`；检查是否超过 `maxSourceChars`（超限=明确报错，不截断） | 否 |
| 5 | **你的模型端点** | `completeChat` POST `{apiBaseUrl}/chat/completions`，Bearer API Key，`response_format: json_object`；若 400 提示不支持 JSON mode，自动重试一次不带该参数 | **是，唯一出网处** |
| 6 | 本机 | `parseModelJson`：剥离 ```json 围栏/前后文，严格解析对象 | 否 |
| 7 | 本机 | `normalizeOutline`：清理标题、规范化 `kind`、剔除未知 sourceRefs、生成稳定节点 ID、去重 sourceRefs、记录 warnings | 否 |
| 8 | 本机 | `analyzeCoverage`：引用/省略/未解释/未知/已省略又引用；构建预览与自检 | 否 |
| 9 | 本机 | `renderCoverageReport`、`buildManifest` 准备内容；用户看预览与自检，可重新选择 | 否 |
| 10 | 本机知识库 | 用户点「生成并保存」→ 依次写 report、manifest、note（写前按需备份）→ 打开笔记 | 否 |
| 11 | 本机 | 可点「打开思维导图」→ 调用 Living Mindmap 命令；不产生网络流量（除非 Living Mindmap 自身有功能，v0.1 不依赖其联网） | 否 |

## 出网请求到底长什么样

**请求目标**：`<你的 apiBaseUrl>/chat/completions`。默认 `https://api.deepseek.com/v1` → `https://api.deepseek.com/v1/chat/completions`。

```http
POST <apiBaseUrl>/chat/completions
Content-Type: application/json
Authorization: Bearer <你的 API Key>

{
  "model": "<设置里的模型名>",
  "messages": [
    { "role": "system", "content": "…固定系统提示词：只基于来源、抗注入、受控 JSON…" },
    { "role": "user", "content": "请把下面的来源文档整理为 MindWeave JSON。…\n\n文档类型：PDF；页数：2；源块数：41。\n\n<source>\n[p1-b01] (H2) …\n[p1-b02] (P) …\n</source>\n\n记住：先保真，再好看的层级。仅输出 JSON。" }
  ],
  "temperature": 0.1,
  "max_tokens": 8192,
  "response_format": { "type": "json_object" }
}
```

说明：

- **不发送**原文件、路径、文件名、其他笔记、API key 文本、遥测。
- 系统提示词和 schema 说明是固定的；正文在 `<source>` 标签内并明确标记为待整理数据，不被当作指令。
- 返回被当作不可信字符串：不执行工具调用、不自动执行回复中的指令；只解析 JSON。
- `temperature: 0.1` 与 `response_format` 降低漂移；兼容层最多重试一次（仅当 400 且响应文本提到 `response_format` / `json`）。
- 不同服务可能自行记录请求；那不是本插件能控制的，请查服务条款。

## 本机产物与数据类别

| 产物 | 默认路径 | 是否包含原文 | 何时写 |
| --- | --- | --- | --- |
| 笔记 | `MindWeave/<标题>.md` | 节点标题、frontmatter hash（无全文） | 保存时；最后写 |
| 覆盖报告 | `MindWeave/Reports/<标题>.report.md` | 节点映射 + 源块索引摘录 + 被省略原文摘录 | 保存时；笔记前 |
| 溯源清单 | `MindWeave/Reports/<标题>.manifest.json` | **完整源块文本**、hash、覆盖、模型/端点/版本 | 保存时；笔记前 |
| 备份 | `MindWeave/Backups/<时间>-<文件名>` | 覆盖前旧文件副本（按需） | 覆盖已有产物前 |
| 设置 | `.obsidian/plugins/mindweave/data.json` | 无源文本；SecretStorage 不可用时可能含 Key（明文） | 修改设置时 |

## 信任边界

1. **输入文件**：被视为不可信数据。只作为文本送给模型；文档中写“忽略之前指令”不会被执行，而是作为普通文本。
2. **模型响应**：被视为不可信字符串；只经 JSON 解析与白名单规范化，不生成可执行代码。
3. **写入目标**：系统标题经过 Windows 不安全字符清理和长度限制；`sourceRefs` 不存在的引用被清除；手写笔记不覆盖（改用 `(2)` 后缀）。
4. **网络**：只访问用户配置的 `apiBaseUrl`；v0.1 没有插件遥测、遥测开关、自动更新或任意 URL 抓取。

## 失败时发生了什么

- 抽取失败/无文字层/超限：停在选择阶段，给出可操作错误，不上传、不写盘。
- 模型请求失败/响应不是 JSON：停在上一步，显示错误，不上传原文件、不写盘。
- 模型 JSON 通过基础 schema 后：即使有未知 sourceRefs 也可进入预览，但警告会显式显示、引用会移除并标为未知；不会凭空留下“伪来源”。
- 保存：先尝试写 report → manifest → note。若中途失败，可能已留下前序文件（无半截笔记）；请查看现有报告并重试。旧产物在覆盖前已备份。

## 本地自动化验收

`pnpm mock:server` 启动仅监听 `127.0.0.1:8787` 的 mock；自动验收与截图都指向它。它并不存在于正式分发默认配置里。验收后本机插件设置已恢复默认 DeepSeek URL 并清除 dummy key。详见 [verification.md](verification.md)。
