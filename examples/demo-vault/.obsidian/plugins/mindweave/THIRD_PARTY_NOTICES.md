# Third-Party Notices

知序 MindWeave (this repository) is MIT-licensed; see [LICENSE](LICENSE).

The built `dist/mindweave/main.js` bundles the following production dependencies (direct and transitive). They remain under their respective licenses. License texts for the direct runtime components are included under [`licenses/`](licenses/); see each package's `node_modules/<name>/LICENSE*` for the full text and copyright notice.

## Direct runtime dependencies

| Package | Version | License | Copyright / notes |
| --- | --- | --- | --- |
| [`pdfjs-dist`](https://github.com/mozilla/pdf.js) | 6.5.438 | Apache-2.0 | Mozilla PDF.js contributors; includes PDF worker, CMaps, and standard font data copied into `dist/mindweave/` |
| [`mammoth`](https://github.com/mwilliamson/mammoth.js) | 1.13.1 | BSD-2-Clause | Copyright (c) 2013, Michael Williamson |
| [`node-html-parser`](https://github.com/taoqf/node-html-parser) | 9.0.23 | MIT | Copyright 2019 Tao Qiufeng |

## Bundled demo companion (not part of the main plugin bundle)

| Package | Version | License | Notes |
| --- | --- | --- | --- |
| [Living Mindmap](https://github.com/Chansocheat-Tieng/obsidian-living-mindmap) | 0.2.4 | MIT | Copyright (c) 2026 Chansocheat Tieng. Included unmodified under `examples/demo-vault/.obsidian/plugins/living-mindmap/`; full text in `licenses/living-mindmap.LICENSE.txt`. |

## Production dependency license summary

From `pnpm licenses list --prod` (56 packages including optional platform binaries):

- **Apache-2.0**: `pdfjs-dist`
- **BSD-2-Clause**: `mammoth`, `css-select`, `css-what`, `dingbat-to-unicode`, `domelementtype`, `domhandler`, `domutils`, `entities`, `lop`, `nth-check`, `option`
- **MIT**: `node-html-parser`, `@xmldom/xmldom`, `@napi-rs/canvas` (optional), `base64-js`, `core-util-is`, `dom-serializer`, `immediate`, `isarray`, `lie`, `process-nextick-args`, `readable-stream`, `safe-buffer`, `setimmediate`, `string_decoder`, `underscore`, `util-deprecate`, `xmlbuilder`, and platform binaries
- **ISC**: `boolbase`, `inherits`
- **BSD**: `duck`
- **PSF-2.0**: `argparse`
- **MIT OR GPL-3.0-or-later**: `jszip`
- **MIT AND Zlib**: `pako`

Optional `@napi-rs/canvas` is only used by PDF.js when rendering to a canvas; v0.1 only extracts text. `esbuild`, `typescript`, `vitest`, `tsx`, `obsidian` types, and `@types/node` are development-only and are not part of the runtime distribution (esbuild's small runtime helper snippets in the bundle remain MIT).

## Fonts and other data

- `standard_fonts/` and `cmaps/` come from `pdfjs-dist` (Apache-2.0) and are included unmodified.
- The original demo document fonts are merely embedded/subset in the generated example PDF/Word files for demonstration. The demo prose is original to this project and MIT-licensed.
- Obsidian is a trademark of Dynalist Inc. / Obsidian.MD; this project is not affiliated with or endorsed by Obsidian.

## Rebuilding this notice

Run `pnpm licenses list --prod` after changing dependencies and update this file and `licenses/` accordingly. When distributing prebuilt binaries, keep `THIRD_PARTY_NOTICES.md`, `LICENSE`, and `licenses/` with them; `scripts/build.mjs` copies these into `dist/mindweave/` when present.

_This notice is provided for attribution convenience and is not legal advice._
