# Changelog

All notable changes are recorded here. This project follows a lightweight Keep a Changelog style in the 0.x preview phase.

## [Unreleased]

### Changed

- Rewrote the Chinese and English project introduction to lead with the core benefits for memorization: layered recall cues, outline↔mind-map study workflows, source-grounded checking, coverage confidence, and edit safety. Added an explicit "one outline, three ways to study" section; automatic occlusion/active recall remains clearly marked as v0.4.
- Refreshed manifest/package descriptions to match the recall-focused positioning.

## [0.1.0] - 2026-12-24

First public preview: the smallest trustworthy loop from document to source-grounded outline and editable Living Mindmap.

### Added

- **PDF (text layer) extraction** with `pdfjs-dist` legacy build: heading/list/paragraph heuristics, page footer cleanup, page-addressable blocks (`pXY-bNN`), warnings.
- **DOCX extraction** with Mammoth: heading levels, nested list items, table-row text, block IDs (`d-bNNN`), DOCX-specific warnings. Images are ignored with an explicit warning.
- **Structured outline generation** through any OpenAI-compatible `/chat/completions` endpoint; default DeepSeek base URL/model; JSON mode with one compatibility retry; strict JSON parsing.
- **Strict normalization**: controlled node `kind` values, sourceRef filtering, omitted items, deterministic node IDs, validation warnings for deep branches/long titles/unreferenced nodes.
- **Source provenance and coverage**: node→source refs, coverage report (`*.report.md`), full trace manifest (`*.manifest.json`), unexplained/unknown/omitted-but-referenced categories, coverage percentage and report source index.
- **Preview and explicit consent**: import modal shows the endpoint, explains data flow, requires a checkbox, previews structure/coverage/self-check before any disk write.
- **Safe writes**: report/manifest before note; backup old artifacts before overwrite; never overwrite hand-written same-name notes (uses `(2)` suffix); `Backups/` with timestamp and collision suffix.
- **Obsidian integration**: status-bar entry, import/toggle/report commands, file context-menu entries, settings tab, connection test, clear-key button; successful import can open Living Mindmap or the coverage report.
- **API-key handling**: Obsidian SecretStorage (1.11.4+) with legacy local fallback; migration from old `apiKey`; key never written to notes/reports/manifests.
- **Living Mindmap compatibility**: H1 + four-space nested `- ` list, internal round-trip check, optional companion detection with a helpful notice.
- **Original demo material**: written Chinese PDF + DOCX (学习科学), hand-authored reference outline, deterministic demo vault with pre-generated note/report/manifest, bundled demo plugins, and an example welcome note.
- **Public documentation**: Chinese and English READMEs, 30-second demo GIF, source↔map comparison image, privacy policy + data flow (zh/en), roadmap (zh/en), architecture, source-format contract, verification record, contributing/security guides, issue/PR templates, third-party notices and licenses.
- **Tooling**: esbuild build that copies PDF worker/CMaps/standard fonts; 34 Vitest tests; local OpenAI-compatible mock server for acceptance; demo build/setup scripts; `pnpm verify`.

### Changed / decided

- Pulled basic provenance, coverage, preview/consent, backup and overwrite protection **forward into v0.1**; v0.2 will deepen these rather than introduce them from scratch.
- Prompt sends extracted numbered text + basic document metadata only; **file name/path are not sent** (source name stays local in manifest).
- Minimum Obsidian version declared as **1.11.4** (SecretStorage API); live-tested only on Obsidian 1.16.2, Windows 11.
- v0.1 does not include OCR, active recall, incremental AI updates, Mubu export, cloud sync, or mobile support.

### Fixed during acceptance

- Missing `isGeneratedNoteMarkdown` export that blocked typecheck.
- File-selection row left the native “no file selected” label after selection.
- `openAsMindmap` opened an extra Markdown tab even when the note was already active.
- `pnpm verify` self-called `pnpm` in an environment where only the bundled binary was available; now calls local binaries directly.
- Removed unused preview variables and stale build references.

### Known issues / not verified

- No real DeepSeek/remote-model request was performed in this verification round; local mock only.
- Context-menu/command-palette toggle round-trip was not separately live-tested (success-screen open was live-tested).
- Scanned PDFs, complex PDF layouts, DOCX content beyond text (images/footnotes/equations), huge documents, macOS/Linux, mobile, and large-vault performance are untested or unsupported as documented.
- Demo vault's first open shows Obsidian's vault-author trust prompt; auto-acceptance did not click that user-only security prompt.
