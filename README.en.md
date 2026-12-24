<div align="center">
  <img src="assets/logo.svg" width="88" alt="MindWeave logo" />
  <h1>知序 MindWeave</h1>
  <p><strong>From documents to knowledge systems — and to structures you can actually recall.</strong><br />Turn PDF and Word files into layered, foldable Markdown outlines and mind maps that go back to the source.</p>
  <p>Open-source Obsidian plugin · <a href="https://github.com/chesneysun/obsidian-mindweave"><code>chesneysun/obsidian-mindweave</code></a> · v0.1.0 preview</p>
  <p>
    <a href="README.en.md">English</a> ·
    <a href="README.md">简体中文</a> ·
    <a href="docs/privacy.en.md">Privacy</a> ·
    <a href="docs/roadmap.en.md">Roadmap</a> ·
    <a href="CONTRIBUTING.md">Contributing</a>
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

> **The hard part of exam prep is rarely “never seeing the material”. It is having no skeleton, no recall cue, and no way to check what you got wrong.**
> MindWeave turns dense material into a **map you can actually revise from**: see the whole with a mind map, close the outline to recall point by point, then check the original when you get stuck. v0.1 nails the structure, provenance, coverage, and edit safety first; occlusion, active recall, and mastery marks remain planned for v0.4 — we do not pretend they already exist.

## Built for recall

MindWeave is not a one-click summarizer. It turns study material into a structure you can revisit, self-test on, and trace back to the source.

| What helps your memorization | What v0.1 does |
| --- | --- |
| **Build the skeleton first, fill in details later** | Turns long passages into a chapter → topic → point hierarchy with short node titles; great for learning the framework before filling the gaps |
| **Definitions, elements, effects, and exceptions do not get swallowed by a summary** | The structured prompt explicitly asks to preserve definitions, elements, effects, exceptions, numbers, and comparisons; nodes carry controlled types such as `term`, `rule`, `requirement`, and `exception` |
| **One note for both overview and point-by-point recall** | Living Mindmap shows the whole chapter; the Markdown outline folds so you can hide child branches, try to recall them, then expand to compare — both views use the same `.md`, with no second copy |
| **When you get stuck, go back to the evidence** | Every topic binds to source blocks (`p1-b04`, `d-b003`); the coverage report maps node→source, and the manifest keeps complete source blocks instead of asking you to guess |
| **Know whether anything was missed** | Every source block must be referenced or explicitly omitted; gaps, unknown references, and structural warnings are shown in the preview and report; 100% coverage is stated plainly |
| **Safe to regenerate and safe to hand-edit** | Preview before save, back up before re-running, never overwrite hand-written notes; plain Markdown stays readable, diffable, and unlocked |

> Coverage checks whether each source block was accounted for; it is not a guarantee of semantic perfection. Verify important conclusions against the source.

### One outline, three ways to study (available in v0.1)

1. **See the framework — open the mind map**: first learn how many branches the chapter has and how they relate; don't start by memorizing sentences.
2. **Recall level by level — fold the outline**: back in Markdown, collapse a child branch, write down what you remember, then expand and compare. That is free manual recall practice (automatic occlusion and mastery marks are on the v0.4 roadmap).
3. **Check the source — use provenance**: when a point is fuzzy, follow the report's node→source mapping back to the source blocks. Do not let an AI paraphrase replace the original.

**Best for** dense, recall-heavy subjects such as law, medicine, finance, graduate exams, and languages — plus anyone turning long reports or manuscripts into a reusable knowledge structure.
**Spend less time copying outlines and more time recalling them.** Occlusion, active recall, and mastery tracking are the planned next steps in v0.4; v0.1 first makes the skeleton worth recalling.

## The 30-second flow

![30-second demo made from the real v0.1 interface](assets/demo.gif)

> The GIF is built from real v0.1 UI screenshots (30 seconds, 8 frames). Automated acceptance used a local OpenAI-compatible **mock** server; no real model was called. `http://127.0.0.1:8787/v1` in these images is a local test endpoint, not a default setting.

### From source PDF to editable mind map

[![Original PDF next to the generated Living Mindmap](assets/comparison-source-mindmap.png)](assets/comparison-source-mindmap.png)

Left: an original, self-authored demo document. Right: the actual v0.1 output rendered by Living Mindmap. 41 source blocks became 44 topics across 4 levels; the coverage report accounts for 41/41 blocks (39 referenced, 2 explicitly omitted, 0 unexplained).

## What it is

Most PDF→Markdown tools hand you a pile of text. Reading, remembering, and finding things again need **structure**. MindWeave is an Obsidian plugin: it extracts the text layer of PDF and Word documents locally, sends numbered source blocks to an **OpenAI-compatible model you configure**, and writes:

- a foldable, editable Markdown outline that is also valid input for Living Mindmap;
- a coverage report showing which source blocks were referenced, explicitly omitted, or left unexplained;
- a provenance manifest (JSON) storing the original source blocks, node→source mapping, model, and generation metadata.

**The original file is never uploaded.** Only after you tick the consent box are the extracted text blocks (with source-block IDs) and basic document information sent to the model endpoint you configured. See [Privacy](docs/privacy.en.md) and [Data flow](docs/data-flow.en.md).

## What v0.1 includes

| Capability | Status | Notes |
| --- | --- | --- |
| Text-layer PDF import | ✅ | Local extraction with `pdfjs-dist`; rebuilds headings, paragraphs, and bullets from text-layer geometry; drops page-number furniture |
| Standard DOCX import | ✅ | Mammoth HTML conversion; preserves heading levels, list levels, and table-row text; images are ignored with a warning |
| Structured outline | ✅ | OpenAI-compatible `/chat/completions`; strict normalization into controlled `kind` values; unknown source refs are removed with warnings |
| Provenance | ✅ | Each node has `sourceRefs`; PDF IDs are `pXY-bNN`, DOCX IDs are `d-bNNN`; report maps every node to its sources |
| Coverage check | ✅ | Referenced / explicitly omitted / unexplained / unknown / omitted-but-referenced categories; preview shows percentage and an internal structural self-check |
| Preview before save | ✅ | Review title, structure, topic count, depth, coverage, and warnings before anything is written |
| Edit safety | ✅ | Re-running a MindWeave note backs up existing artifacts first; hand-written notes are **never overwritten** (a `Title (2).md` suffix is chosen); audit artifacts are written before the note |
| Coverage report | ✅ | Open from the success screen, file menu, or command palette for the active note |
| Outline ↔ mind map | ✅ | Open Living Mindmap from the success screen; the same H1 + four-space bullet Markdown also works as an Obsidian outline; toggle back to Markdown |
| Model settings | ✅ | Custom base URL, model, API key, connection test, output language, output folder, source limit, output tokens, backup toggle |
| API key storage | ✅ | Prefers Obsidian SecretStorage (1.11.4+), falls back to local plugin `data.json`; never written to notes, reports, or manifests |
| Examples & docs | ✅ | Original PDF + DOCX fixtures, ready-to-open demo vault, coverage report, roadmap, privacy/data flow, contribution and issue templates |
| Tests & build | ✅ | 34 Vitest tests, strict typecheck, single-file esbuild bundle with PDF worker, CMaps, and standard fonts |

### Explicitly not in v0.1

- **No OCR for scans or images.** Only PDFs with a text layer work. A scanned PDF fails with an explicit message; no pretending. Images, formulas, and handwriting never reach the model.
- **No guarantee that model summarization is factually perfect.** Coverage can tell you every source block was accounted for; it cannot prove that an interpretation is right. Review the preview and report. Output is strictly validated, but v0.1 has no sentence-level citation browser yet.
- **No vector database, no automatic incremental updating, no direct Mubu integration.** Reversible export toward external outliners (including an evaluation of Mubu formats) is a candidate for v0.3, not a current feature.
- **No active recall, occlusion, or mastery tracking.** Those belong to v0.4.
- **No broad cross-platform claim.** v0.1 was verified on Windows 11 with Obsidian 1.16.2; the minimum declared version is 1.11.4. macOS/Linux still need verification.
- **Not in the Obsidian Community Plugin gallery yet.** This is a source preview; install from the build as described below.

## Installation

### Requirements

- Obsidian desktop **1.11.4 or later** (verified: 1.16.2, Windows 11)
- Node.js 20+ and pnpm (`pnpm@11.28.5` pinned) for building
- Optional but recommended: [Living Mindmap](https://github.com/Chansocheat-Tieng/obsidian-living-mindmap) 0.2.4+ for interactive rendered mind maps. Without it, notes remain complete foldable Markdown outlines and reports still work.

### Option A: Open the ready-made demo vault

1. In Obsidian, choose **Open folder as vault** and select `examples/demo-vault`;
2. On first open Obsidian asks whether you trust this vault's author, because the vault contains prebuilt plugins. Choose to trust only after reviewing the source; you can open in Restricted Mode to just read notes;
3. Open `开始这里.md` (Start here), then the sample note and report. No API key is needed to inspect generated artifacts or try **switch outline / mind map**;
4. To generate from `examples/source-docs/` yourself, add your own key under **Settings → Community plugins → 知序 MindWeave**.

Both bundled plugins in the demo vault are builds from this repository (Living Mindmap 0.2.4 is MIT; its license is included under `licenses/`).

### Option B: Install into your own vault from source

```bash
pnpm install
pnpm verify          # typecheck + 34 tests + build
pnpm build           # dist/mindweave: main.js, worker, cmaps, fonts, manifest, styles
```

Copy the **entire `dist/mindweave/` directory** to:

```text
<your-vault>/.obsidian/plugins/mindweave/
```

You can also unzip the repository's prebuilt [`dist/obsidian-mindweave-0.1.0.zip`](dist/obsidian-mindweave-0.1.0.zip): it contains a `mindweave/` folder; place that folder under `<your-vault>/.obsidian/plugins/`.

Open Obsidian → Settings → Community plugins → enable **知序 MindWeave**. After reopening the vault, a `知序 MindWeave` status-bar entry appears at the bottom right; entries are also available from the Markdown file context menu and command palette.

To refresh the prebuilt plugin inside the demo vault after changing code:

```bash
pnpm demo:setup
```

> Repository: <https://github.com/chesneysun/obsidian-mindweave>. v0.1.0 is currently distributed as source plus a prebuilt `dist/` folder; no signed GitHub Release has been created yet. Download the zip or follow the steps above to install.

## Model configuration

Open **Settings → Community plugins → 知序 MindWeave** (or click the status-bar entry and go from there):

| Setting | Default | Meaning |
| --- | --- | --- |
| API Base URL | `https://api.deepseek.com/v1` | Any OpenAI-compatible `/chat/completions` endpoint; local proxy allowed |
| Model | `deepseek-chat` | Depends on your provider |
| API Key | empty | DeepSeek supported; other compatible providers work too; stored through Obsidian SecretStorage when available |
| Output folder | `MindWeave` | Notes, reports, manifests, and backups live here |
| Output language | Follow source | Follow source / Simplified Chinese / English |
| Max source characters | `60000` | Oversize input fails with a split-by-chapter hint instead of silent truncation |
| Max output tokens | `8192` | Sent as `max_tokens` to `/chat/completions` |
| Back up before overwriting | on | Existing MindWeave artifacts are first copied under `Backups/` |

**Test connection** sends a tiny Chinese prompt and reads no notes. The API-key input never shows plaintext; **Clear key** removes the SecretStorage value too.

![MindWeave settings](assets/screenshots/05-settings.png)

## Using MindWeave

1. **Open the import dialog**: click the `知序 MindWeave` status-bar item, right-click a file → `知序 MindWeave：导入 PDF / Word`, or run the `知序 MindWeave：导入 PDF / Word 生成思维导图` command.
2. **Choose a file and confirm data flow**: select PDF/DOCX; tick “I understand the extracted text will be sent to …”. Generate stays disabled until consent is given.
3. **Local extraction**: PDF.js/Mammoth extract the text layer locally; pages, block count, and warnings are shown.
4. **Model generation**: only numbered extracted text and basic document info are sent (no original file; no API key sent anywhere except the configured model endpoint).
5. **Preview before save**: check title, topic count, depth, coverage, structural self-check, warnings, and the outline preview. You can choose another file.
6. **Save**: writes `.md`, `report.md`, and `manifest.json`; opens the note and offers **Open mind map** and **Open coverage report**.

![Import and consent](assets/screenshots/01-import-and-consent.png)
![Structure preview and coverage](assets/screenshots/02-preview-and-coverage.png)
![Saved state](assets/screenshots/03-saved-note-report-manifest.png)
![Living Mindmap result](assets/screenshots/04-living-mindmap.png)

### Generated layout

```text
MindWeave/
├── 学习科学：把努力用在记忆的关键处.md
├── Reports/
│   ├── 学习科学：把努力用在记忆的关键处.report.md
│   └── 学习科学：把努力用在记忆的关键处.manifest.json
└── Backups/                         # only when replacing existing output
    ├── 20261224-000000-学习科学：把努力用在记忆的关键处.md
    ├── 20261224-000000-……report.md
    └── 20261224-000000-……manifest.json
```

- **Note**: YAML frontmatter (`mindweave` version, source name/kind/hash, creation time, node count, coverage) + one H1 root + nested unordered list using four-space indentation. This is a foldable Obsidian outline *and* valid Living Mindmap input.
- **Coverage report**: overview, coverage result, explicit omissions, structure warnings, extraction warnings, node→source mapping, and source-block index with reference counts.
- **Manifest**: complete source blocks, source hash, coverage, model/endpoint, version, timestamp. Field reference: [docs/source-format.md](docs/source-format.md).

### Reading provenance and coverage

| State | Meaning |
| --- | --- |
| ✅ referenced | At least one node's `sourceRefs` points to the block |
| 📝 explicitly omitted | The model gave a reason in `omitted` (headers, repeated title, non-knowledge metadata; never rules/definitions/numbers) |
| ⚠️ unexplained | Neither referenced nor explicitly omitted; indicates a gap to review |
| ⛔ unknown reference | Model cited a nonexistent block ID; normalization removes it and records a warning rather than faking provenance |
| ⚠️ omitted but referenced | Block appears in both lists; report lists it for review |

Coverage = (referenced ∪ explicitly omitted) ÷ total source blocks. **100% means every block was accounted for — not that every sentence was understood correctly.** Compare nodes against the report and source.

### Outline / map switching

- Success screen: **Open mind map** — verified live to open Living Mindmap with the full generated map.
- On a Markdown file: right-click → **知序 MindWeave：切换大纲 / 导图**.
- Command palette: **知序 MindWeave：一键切换大纲 / 导图** (returning from a map reveals an existing Markdown leaf for the same file when available).
- Without Living Mindmap installed: a notice explains how to install it and that the note remains a foldable Markdown outline.

## Privacy and data flow

**TL;DR: original files are not uploaded; nothing is sent before you confirm; no telemetry.**

1. **Local**: PDF/DOCX bytes go only into the local `pdfjs-dist`/`mammoth` extractors and become numbered source blocks. The source hash and full source blocks are written only to local artifacts.
2. **After your explicit consent**: via Obsidian `requestUrl` to **your configured** `/chat/completions` endpoint: system prompt, extracted text with block IDs, document kind, page count, block count, output language, and model name. The request's `Authorization` header sends your API key only to that endpoint.
3. **Not sent**: original file bytes, file paths, file name, other vault notes, telemetry/usage statistics, API key to any other endpoint.
4. **After the model replies**: JSON is normalized and validated locally; outputs are written into your vault. Reports, manifests, and backups stay local. v0.1 has no cloud storage.
5. **Third-party boundary**: with DeepSeek or any remote model, extracted text leaves your machine under that provider's terms. For sensitive documents use an endpoint you are allowed to use, or a local compatible model server.
6. **Key storage**: Obsidian SecretStorage first; older environments fall back to local plaintext plugin `data.json` (never published). Keys never enter notes, reports, or logs. Settings offers clear-key and connection test.

Read the full [Privacy Policy](docs/privacy.en.md) and step-by-step [Data flow](docs/data-flow.en.md). The `127.0.0.1:8787` address in screenshots is the local mock acceptance endpoint, not a default.

## Roadmap

| Version | Theme | Status / change made for v0.1 |
| --- | --- | --- |
| **v0.1** | PDF/Word import, Markdown conversion, dual views and folding | ✅ Shipped here; **basic provenance, coverage reports, consent/preview, backups, and hand-written-note protection were pulled forward** so the first release is trustworthy |
| **v0.2** | Source provenance, state memory, editing stability, data backup | ⏳ Next: source-block highlight/jump, per-node source view, restore wizard, regeneration conflict handling, cross-session state |
| **v0.3** | Focus mode, node details, shortcuts, import/export | Planned: focus a branch, node panel, shortcut scheme, **reversible export/external outliner compatibility (including evaluating Mubu formats)** |
| **v0.4** | Active recall, occlusion, mastery marks | Planned: stable structure first; practice state stays local |
| **v0.5** | Incremental updates, local AI edits, subject templates | Planned: per-chapter regeneration, diff merging, templates; preview remains the gate |
| **v1.0** | Performance, cross-platform validation, complete docs, stable release | Goal: large documents/libraries, Windows/macOS/Linux verification, accessibility, stable API, formal release |

See [docs/roadmap.en.md](docs/roadmap.en.md) for detail and why safety moved into v0.1. A roadmap is direction, not a promise; use issues to discuss priorities.

## Demo and originality

- `examples/source-docs/学习科学：把努力用在记忆的关键处.pdf` and the `.docx` namesake are **original demo material written for MindWeave**, reproducible with `scripts/generate_demo_docs.py`, and freely reusable for study and redistribution. **No commercial exam-prep books, personal documents, or derived maps from them are included.**
- `examples/reference/学习科学.outline.json` is a hand-authored reference outline for deterministic demos; `pnpm demo:build` runs it through the real normalization, coverage, and rendering code to build the demo vault. Real model output will differ.
- Screenshots and the 30-second GIF come from v0.1 on a real Obsidian 1.16.2 session with a local mock model. Details: [docs/verification.md](docs/verification.md).
- The bundled Living Mindmap 0.2.4 is unmodified third-party MIT code; see `licenses/living-mindmap.LICENSE.txt` and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Tests and verification

- `pnpm verify`: strict TypeScript typecheck + **34 tests** + esbuild production build pass.
- Extraction: the same original 2-page PDF and DOCX each produce 41 source blocks; tests cover headings, paragraphs, list items, table rows, page-number filtering, error types, stable IDs.
- Normalization and coverage: unknown refs, unexplained blocks, 100% coverage, known/unknown/duplicate/omitted-but-referenced categories, deterministic node IDs.
- Model layer: URL normalization, Bearer auth, JSON mode, one fallback without `response_format`, missing-key/HTTP/empty-response errors.
- Save safety: backup paths, same-second collision, hand-written-note suffixing, MindWeave-note path reuse.
- Live: Obsidian 1.16.2 on Windows 11 → status-bar import → DOCX → local mock model → preview (44 topics / 41 blocks / 100% coverage) → save under `MindWeave/` → open Living Mindmap with the full map. After acceptance the dummy key was cleared, test plugin/output removed, and the test vault's community-plugin list and workspace were restored; the public sample stays in `examples/demo-vault`. Details: [docs/verification.md](docs/verification.md).
- **Not yet verified**: a real DeepSeek account request (this round verifies the protocol and complete UI with a local mock), macOS/Linux, very large files, mobile.
- Reproducible commands and details: [docs/verification.md](docs/verification.md). For development, `pnpm mock:server` starts a zero-network OpenAI-compatible local mock; point Base URL to `http://127.0.0.1:8787/v1` to exercise the whole flow.

## Known limitations

- Text-layer PDFs and standard DOCX only; scanned/image PDFs must be OCR'd first (v0.1 reports an explicit error rather than pretending).
- PDF heading/paragraph/list reconstruction is heuristic. Multi-column layouts, sidebars, tables, footnotes, and formulas may be reconstructed poorly. PDF/DOCX table rows are sent as plain text blocks.
- DOCX images, footnotes, comments, tracked changes, and equations are not extracted; images trigger `DOCX_IMAGES_SKIPPED`. DOCX has no stable page numbers, so provenance uses block IDs.
- Default max source text is 60,000 characters; oversized input fails without truncation and asks you to split chapters.
- Model output is stochastic. Coverage is structural, not semantic; review important facts against the source.
- OpenAI-compatible non-streaming chat completions only; no streaming, tool calls, or bundled local model.
- Return-to-outline may reuse an existing Markdown leaf; repeated switching can leave extra tabs (future polish).
- Desktop Obsidian only; mobile adaptation not started. Minimum Obsidian is 1.11.4 but only 1.16.2 was live-tested.

## Contributing

- Found a bug? Use the [Bug report template](../../issues/new?template=bug_report.yml) with Obsidian version, OS, steps, and a minimal example. Never attach private documents or API keys.
- Ideas/roadmap: use the [Feature request template](../../issues/new?template=feature_request.yml) with your use case and priority.
- Before a PR read [CONTRIBUTING.md](CONTRIBUTING.md), [Architecture](docs/architecture.md), and [Source format](docs/source-format.md); run `pnpm verify`.
- Security reports: follow [SECURITY.md](SECURITY.md); please do not open a public issue first.
- Most valuable help: real-world extraction robustness, provenance/coverage quality evaluation, cross-platform verification, accessibility, and Chinese usability.

## License and acknowledgements

- Code, original documentation, and demo prose: **[MIT License](LICENSE)** (© 2026 MindWeave contributors).
- Thanks to [Obsidian](https://obsidian.md/), [Living Mindmap](https://github.com/Chansocheat-Tieng/obsidian-living-mindmap), [PDF.js](https://mozilla.github.io/pdf.js/), [Mammoth](https://github.com/mwilliamson/mammoth.js), and all open-source dependencies. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and `licenses/`.
- Changes: [CHANGELOG.md](CHANGELOG.md).

<p align="center"><sub>From documents to knowledge systems. Make effort count where memory matters.</sub></p>
