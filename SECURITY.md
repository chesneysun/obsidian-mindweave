# Security Policy

知序 MindWeave v0.1 is a local Obsidian desktop plugin. It handles untrusted document text and a model provider credential, so security reports are welcome.

## Reporting a vulnerability

**Do not open a public issue for a vulnerability.** Use GitHub's **Security → Report a vulnerability** private vulnerability reporting flow for this repository. If that flow is unavailable, contact the maintainer privately through the repository profile before sharing details.

Please include, where possible:

- affected commit/version and `manifest.json` version;
- Obsidian and OS versions;
- minimal reproduction or threat scenario;
- impact (e.g. credential exposure, file overwrite, path traversal, arbitrary request, prompt-injection consequence);
- suggested mitigation if you have one.

Do not include real API keys, private notes, confidential documents, or third-party personal data. Replace secrets with dummy values and use an original minimal fixture. Please allow reasonable time for a fix before any public disclosure.

## In scope (examples)

- API key leakage into notes, reports, manifests, logs, or requests to unintended endpoints.
- Source/provenance integrity issues that let invalid source references survive or make coverage silently wrong.
- Path traversal or overwriting hand-written notes or files outside the vault.
- Unexpected network calls, remote code loading, or failure to gate requests behind consent.
- Unsafe parsing of malicious DOCX/PDF, or prompt-injection effects that lead the plugin itself to execute instructions.
- Backup bypass, destructive write ordering, or races that lose user data.

## Out of scope / known by design

- The configured model provider can log/retain text per its own policy. That is a user choice; use a local or authorized endpoint for sensitive data.
- Model output may be factually wrong; coverage is structural, not semantic. Report quality feedback as a regular bug/feature issue, not a security vulnerability.
- Prompt injection that only changes the model's proposed outline (without a plugin-side security failure) is a content-quality issue; please still report reproducible patterns so the prompt can be improved.
- Unsupported formats (scanned PDF, images, formulas, DOCX comments/footnotes) are documented limitations.
- The demo vault contains prebuilt plugins and therefore shows Obsidian's trust prompt on first open. We never advise bypassing that prompt; inspect the source before trusting.
- Local plaintext API-key fallback when Obsidian SecretStorage is unavailable is documented in [docs/privacy.md](docs/privacy.md). Protect the vault and backups if you rely on it.
- No security audit, formal certification, or bug bounty is implied for this 0.x preview.

## Current mitigations

- Consent checkbox and endpoint disclosure before any document text is sent.
- Request only goes to the user-configured `apiBaseUrl`; no telemetry, no remote script loading.
- Fixed system prompt treats document as data, constrains output, and requests JSON; reply is never executed.
- Strict JSON parsing and allow-list normalization; unknown source refs removed with warnings.
- Source titles sanitized for Windows-invalid names; folder segments remove `..`; generated notes never replace hand-written notes (`(2)` suffix); backup before overwrite.
- API key in Obsidian SecretStorage when available; never logged or written into artifacts; clear-key button.
- Build takes PDF worker/CMaps/fonts locally; no runtime CDN assets.

## Best practices for users

- Use HTTPS remote endpoints; reserve plain HTTP for loopback mocks/proxies.
- Use a dedicated/low-privilege API key with a spending limit if your provider supports it.
- Only upload documents you have the right to process. Review the data-flow notice before consent.
- Keep backups; review coverage reports and unusual warnings. v0.1 is a preview.
- If you share a log/report/note, remove source excerpts first; manifests contain full source blocks.
