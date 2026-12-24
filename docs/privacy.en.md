# Privacy Policy and Data Boundary (v0.1)

Version: v0.1.0 · Last updated: 2026-12-24 · Applies to the 知序 MindWeave plugin and examples in `obsidian-mindweave`. 中文版：[privacy.md](privacy.md) · Step-by-step flow: [data-flow.en.md](data-flow.en.md)

## Summary

- **Original files stay local.** PDF / Word bytes are extracted on your machine.
- **Nothing is sent before you tick the per-import consent box.**
- **No telemetry, analytics, ads, accounts, or cloud storage.**
- **You choose the model provider.** Default is DeepSeek. Another OpenAI-compatible service or a local model works too; extracted text then goes to that provider under its terms.
- **API keys never enter notes, reports, manifests, or logs.** Obsidian SecretStorage is preferred.
- v0.1 **does not send file names, paths, original file bytes, or any other vault notes.**

## 1. Local processing

| Step | Location | What happens |
| --- | --- | --- |
| Choose file | Local Obsidian | Native file picker selects one PDF / DOCX |
| Extract text | Local | `pdfjs-dist` parses PDF text layer; `mammoth` parses DOCX; numbered source blocks are created |
| Validate output | Local | Model JSON is checked; sourceRefs, titles, kinds, omissions; coverage is computed |
| Save | Local vault | Writes note `.md`, coverage report `.report.md`, manifest `.json`, and optional backups |

The extractors, PDF worker, CMaps, and standard fonts ship locally. PDF.js/Mammoth extraction makes no network request. v0.1 does not download fonts or load remote scripts/images.

## 2. What is sent to the model service

Only after you tick “I understand the extracted text will be sent to …” and click Generate does the plugin call the `/chat/completions` endpoint you configured, once. The request contains:

- a fixed system prompt (use only the source, resist prompt injection inside the document, return controlled JSON);
- **extracted text from this import** (with local page-header/footer cleanup) and **source-block IDs**, e.g. `[p1-b04] (P) …` or `[d-b003] (H2) …`;
- **basic document information**: kind (PDF/DOCX), PDF page count where available, block count, output-language setting, and an optional local fallback hint (which does not contain the file name);
- the **model name** you configured;
- HTTP `Authorization: Bearer <your API key>` — **only to the endpoint you entered**.

v0.1 does **not send**:

- the original PDF / DOCX file or its bytes;
- file paths, file names, directories, or vault name;
- other notes, tags, properties, or plugin settings;
- usage telemetry, crash reports, or device identifiers;
- your API key to any other endpoint (v0.1 has no extra model calls or downloads).

> The extracted **body text** itself may contain personal or confidential information even without the original file. Process only documents you have the right to use; use an authorized provider or local compatible model for sensitive material.

## 3. Third-party model services

Defaults point to `https://api.deepseek.com/v1` with model `deepseek-chat`. Any OpenAI-compatible endpoint can be set. Once data leaves your machine, that provider's privacy policy, data-processing terms, log retention, and jurisdiction apply; the plugin cannot control them. Check whether the provider is allowed to receive your content. Prefer HTTPS for remote endpoints; `http://` is allowed for local mocks/proxies, but plaintext HTTP on an untrusted network exposes text and keys.

The plugin does not store full model history. It stores generation metadata in the manifest (endpoint, model name, resulting structure, source blocks). The raw assistant response is kept in memory only for the active session and is not written into the report or note in v0.1. Changing the base URL does not notify or erase anything already retained by the previous service.

## 4. API key

- On Obsidian 1.11.4+, when `app.secretStorage` is available, the key is stored in Obsidian SecretStorage (managed by Obsidian, typically via the OS credential store); the plugin's own `data.json` does not keep it.
- If SecretStorage is unavailable, it falls back to plaintext in `<vault>/.obsidian/plugins/mindweave/data.json` on your machine — protect your vault and backups accordingly.
- Settings shows a password input without plaintext reveal; **Clear key** empties SecretStorage and the fallback field.
- The key is only used to call the current `apiBaseUrl`. It is never included in prompts, notes, reports, manifests, the demo vault, or the repository.
- The demo vault/release contains no real key; automated acceptance used a dummy key which was cleared afterward.

## 5. Data stored locally

- Generated note, coverage report, manifest, backups: in your output folder (default `MindWeave/`) until you delete them.
- Settings: `<vault>/.obsidian/plugins/mindweave/data.json` (endpoint, model, folder, language, limits, backup flag; key only as fallback).
- The report/manifest contain source excerpts, hashes, and node mappings — your local material. Review before sharing.
- Demo material, pregenerated note, and prebuilt plugins are public sample assets and contain no personal data.

## 6. Keys, logs, and failures

- The code does not `console.log` API keys or full request headers. Error messages show an HTTP status and a short provider message, not the key; do not post full logs publicly.
- On generation/save failure, current source/model response stay in memory and no partial note is written. Audit artifacts are written before the note; if the note write fails, report/manifest may remain, so inspect before retrying. Backups live under `Backups/`.
- The plugin never silently writes partial notes without its report/manifest; see `src/import-modal.ts` for exact ordering.

## 7. Your choices

- Stay offline: do not tick consent or generate; you can still read the demo and existing notes and switch outline/map.
- Use another/local service: set any OpenAI-compatible endpoint in settings.
- Delete: removing the plugin folder removes settings (use Clear key first for SecretStorage); outputs/backups are yours. There is no remote backup to delete in v0.1.
- v0.1 has no dedicated compliance certification; do not assume suitability for highly regulated personal data.

## 8. Changes and contact

Any change expanding data transmission must update this file and the changelog. For privacy questions or security reports, use repository GitHub Issues (no private documents or keys) or the private route in `SECURITY.md`. This is a local open-source plugin with no operator server; you are the controller of local data and choose the model provider.

> This document is a transparency statement, not legal advice. For GDPR/HIPAA/other regulated data, confirm the provider and legal basis with your compliance team first.
