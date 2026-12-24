# Roadmap (v0.1 → v1.0)

Status: 2026-12-24. A roadmap is direction, not a delivery promise; changes are discussed in issues first. 中文：[roadmap.md](roadmap.md) · [CHANGELOG.md](../CHANGELOG.md)

## What shipped in v0.1.0: a trustworthy small loop

The original v0.1 only listed PDF/Word import, Markdown conversion, dual views, and folding. Before building we pulled three things forward, because they determine whether a user can trust the result:

1. **Provenance**: every node carries `sourceRefs`; invalid/unknown references are removed with warnings.
2. **Coverage**: preview and report separate referenced, explicitly omitted, and unexplained blocks; content cannot silently vanish.
3. **Edit safety**: preview before save; back up before overwrite; never overwrite hand-written notes; audit files written before the note.

The exact v0.1 feature list and limits are in [README.en.md](../README.en.md#what-v01-includes).

## Plan

| Version | User-visible goal | Candidate work | Suggested exit criteria |
| --- | --- | --- | --- |
| **v0.1.0** | Works end-to-end, auditable, safe to try | Text-layer PDF/DOCX, structured outline, coverage report, manifest, consent/preview, backups/no-overwrite, Living Mindmap, settings, demo | This repo: 34 tests + live acceptance; limits documented |
| **v0.2** | Make provenance and recovery usable | Node→source jump/highlight; source-block inspector; remember last output/choices; safer regeneration/conflict merge; restore wizard; light generation history index | Fast node→source round trip on real documents; one-click restore after accidental overwrite; edits survive regeneration |
| **v0.3** | Focus and interop | Focus a branch; node details; configurable shortcuts; Markdown/JSON/OPML import/export; **evaluate reversible Mubu-format export**; outline styling | Does not break standard Markdown or Living Mindmap; exports round-trip |
| **v0.4** | From understanding to remembering | Active recall; occlusion; mastery marks; spaced-review plan (local) | Occlusion recoverable; practice state local, exportable/deletable |
| **v0.5** | Real long books and subjects | Incremental update; local AI rework of a chapter/selection; diff preview/merge; subject/exam templates; legal/medical structure patterns | Local regeneration leaves other branches intact; long books maintainable across splits |
| **v1.0** | Dependable stable release | Performance; Windows/macOS/Linux verification; complete docs/migration; accessibility; stable extension points; release process | Cross-platform matrix and performance benchmarks pass; upgrades do not break notes |

## Problems behind each version

### v0.2 — From report to workflow

- Click a source ID on a map/outline node to jump to the block (PDF page/block; DOCX block).
- Source inspector: context and which nodes cite it.
- Backup center: restore one file or a whole generation.
- Remember recent generation settings, folders, and preview state.
- Regeneration/edit conflicts: distinguish AI text, user edits, mixed, and never silently destroy manual edits.
- Stronger coverage diagnostics (partial sentence usage, semantic hints); assistive only, never claim automatic truth judgment.

### v0.3 — Focus and import/export

- Focus a branch with its context; breadcrumb back.
- Node details: original source, kind, provenance, notes.
- Desktop shortcuts (rebindable and documented).
- Export Markdown/JSON/OPML; evaluate reversible export to Mubu and other outliners.
- Folding/layout/theme options (validated against Living Mindmap compatibility).

### v0.4 — Active recall

- Hide child nodes randomly/by branch, reveal on click.
- Self-rate "know / fuzzy / forgot", mastery marks, local review queue (exportable).
- Keep sources visible during recall.
- Privacy: practice state stays local; not sent to a model unless clearly opted in later.

### v0.5 — Incremental and subject-specific

- New document version: process only changed chapters; diff preview and accept/reject.
- Subject templates (e.g. legal "elements / effects / exceptions / confusion"; medical "mechanism / presentation / differential").
- Lock selected branches from AI rewrites; regenerate a chosen scope.
- Large-document chunking with block-ID provenance preserved.
- v0.1 has only the generic `kind` set; templates are not implemented yet.

### v1.0 — Stable release

- Windows/macOS/Linux real-device matrix.
- Large files (>300 pages / long text) and thousands-of-notes performance/memory baselines.
- Accessibility (keyboard, contrast, screen readers).
- Complete docs: user guide, FAQ, migration, privacy, release notes.
- Optional: Obsidian Community Plugin gallery process, signing/versioning.
- Stable internal interfaces and data migration strategy.

## Not doing (for now)

- No silent upload of full text or original files; no telemetry.
- No pretending OCR/complex tables work; no fake provenance.
- No irreversible overwrite without backup.
- Roadmap items can be deferred; reasons will be documented.

## Help prioritize

Open a [feature request](../../../issues/new?template=feature_request.yml) describing the workflow, current workaround, desired outcome, and a test document you can share legally. For now v0.2 "node→source / restore backup" and v0.3 "export / Mubu interop evaluation" are top candidates.
