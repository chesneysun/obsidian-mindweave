# Data Flow: what happens to a document in v0.1

For v0.1.0. Summary of boundaries: [privacy.en.md](privacy.en.md). 中文版：[data-flow.md](data-flow.md).

## Overview

```mermaid
flowchart LR
    subgraph LOCAL["Local machine (no network by default)"]
        A["User picks PDF / DOCX"] --> B["PDF.js / Mammoth extraction"]
        B --> C["Source blocks + IDs<br/>p1-b01 / d-b001"]
        C --> D["Generation preview and consent"]
        E["Model returns JSON"] --> F["Normalize + validate sourceRefs"]
        F --> G["Coverage analysis + internal Markdown check"]
        G --> H["Structure preview; nothing written yet"]
        H -->|User clicks Save| I["Write report.md + manifest.json + note.md"]
        I --> J["Optional backups → open note / report / map"]
    end
    subgraph REMOTE["Your configured model endpoint (remote or local)"]
        M["/chat/completions"]
    end
    D -->|"After consent + Generate: numbered text + basic document info + API key (to this endpoint only)"| M
    M -->|"JSON: title / nodes[sourceRefs] / omitted"| E
    A -.->|"Not sent: original bytes, paths, file name, other notes"| M
```

Without consent there is no request at all: no auto-upload or background call exists.

## Steps and boundaries

| # | Where | What happens | Network? |
| --- | --- | --- | --- |
| 1 | Obsidian renderer | User opens import dialog from status bar, file menu, or command palette | no |
| 2 | Local | User chooses a PDF/DOCX, file size is shown, user ticks consent | no |
| 3 | Local | `extractDocument` computes SHA-256, PDF.js/Mammoth extract text and create page/order-based blocks | no |
| 4 | Local | `buildOutlineMessages` formats `[id] (KIND) text` and checks `maxSourceChars` (oversize = explicit error, no truncation) | no |
| 5 | **Your model endpoint** | `completeChat` POSTs `{apiBaseUrl}/chat/completions` with Bearer API key and `response_format: json_object`; if a 400 says JSON mode is unsupported, retries once without that field | **yes — the only outbound call** |
| 6 | Local | `parseModelJson` strips JSON fences/surrounding text and strictly parses an object | no |
| 7 | Local | `normalizeOutline`: clean titles, normalize `kind`, remove unknown sourceRefs, deterministic node IDs, dedupe sourceRefs, record warnings | no |
| 8 | Local | `analyzeCoverage`: referenced/omitted/unexplained/unknown/omitted-but-referenced; build preview and self-check | no |
| 9 | Local | Prepare report and manifest; user reviews preview/warnings and may choose another file | no |
| 10 | Local vault | User clicks Save → report, manifest, then note (with backups as needed) → open note | no |
| 11 | Local | **Open mind map** invokes Living Mindmap; no network dependency in v0.1 | no |

## What an outbound request contains

**Target**: `<your apiBaseUrl>/chat/completions`. Default `https://api.deepseek.com/v1` → `https://api.deepseek.com/v1/chat/completions`.

```http
POST <apiBaseUrl>/chat/completions
Content-Type: application/json
Authorization: Bearer <your API key>

{
  "model": "<configured model>",
  "messages": [
    { "role": "system", "content": "…fixed system prompt: source-only, injection-resistant, controlled JSON…" },
    { "role": "user", "content": "请把下面的来源文档整理为 MindWeave JSON。…\n\n文档类型：PDF；页数：2；源块数：41。\n\n<source>\n[p1-b01] (H2) …\n[p1-b02] (P) …\n</source>\n\n记住：先保真，再好看的层级。仅输出 JSON。" }
  ],
  "temperature": 0.1,
  "max_tokens": 8192,
  "response_format": { "type": "json_object" }
}
```

- **Not sent**: original file, file path, file name, other notes, telemetry, or the key as prompt text.
- Fixed system prompt + schema instructions; document body is inside `<source>` and explicitly marked as untrusted data.
- The reply is treated as untrusted text: no tool calls, no executing instructions; only JSON parsing and allow-list normalization.
- `temperature: 0.1` and JSON mode reduce drift; the compatibility fallback retries once only for HTTP 400 whose body mentions `response_format`/`json`.
- Providers may log requests under their own policies; the plugin cannot control that.

## Local artifacts

| Artifact | Default path | Contains source text? | Written when |
| --- | --- | --- | --- |
| Note | `MindWeave/<title>.md` | Node titles + frontmatter hash (not full text) | Save; written last |
| Coverage report | `MindWeave/Reports/<title>.report.md` | Node mapping, source index excerpts, omitted excerpts | Save; before note |
| Manifest | `MindWeave/Reports/<title>.manifest.json` | **Full source blocks**, hash, coverage, model/endpoint/version | Save; before note |
| Backups | `MindWeave/Backups/<time>-<file>` | Copies of previous artifacts to be overwritten | Before replacing existing output |
| Settings | `.obsidian/plugins/mindweave/data.json` | No source text; may hold the key in plaintext only when SecretStorage is unavailable | On settings changes |

## Trust boundaries

1. **Input document** is untrusted data; instructions in it are not executed, only passed as text.
2. **Model response** is an untrusted string; parsed as JSON and validated against an allow-list, never executed.
3. **Write targets**: titles are sanitized for unsafe Windows characters and length; unknown sourceRefs are stripped; hand-written notes are never overwritten (`(2)` suffix).
4. **Network**: only the user-configured `apiBaseUrl`; no telemetry, auto-update, or arbitrary URL fetching.

## On failure

- Extraction failure/no text layer/oversize: stays in choose stage with an actionable error; no network call, no writes.
- HTTP or non-JSON reply: error shown, previous state kept; no writes.
- Unknown sourceRefs: preview can still show warnings; unknown refs are removed, coverage lists them; no fake provenance kept silently.
- Saving: report → manifest → note, with backups. A failure midway may leave earlier audit files but not a half-written note; inspect report and retry. Previous files are backed up before overwrite.

## Automated local acceptance

`pnpm mock:server` listens only on `127.0.0.1:8787`; screenshots and acceptance used it. It is not a default setting in the shipped plugin. After acceptance, local plugin defaults were restored to DeepSeek and the dummy key cleared. Details: [verification.md](verification.md).
