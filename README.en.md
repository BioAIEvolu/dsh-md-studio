<div align="center">

# 📄 Markdown Studio for DeepSeek Harness

**Mermaid diagrams, math formulas and syntax highlighting rendered right inside DSH's native right-sidebar file preview — and in chat messages.**

The rendering engine ships with the plugin — **fully offline** · no document changes needed · disable to restore the stock renderer

[![CI](https://github.com/BioAIEvolu/dsh-md-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/BioAIEvolu/dsh-md-studio/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/dsh-md-studio)](https://www.npmjs.com/package/dsh-md-studio)
[![npm downloads](https://img.shields.io/npm/dm/dsh-md-studio)](https://www.npmjs.com/package/dsh-md-studio)
[![GitHub stars](https://img.shields.io/github/stars/BioAIEvolu/dsh-md-studio?style=social)](https://github.com/BioAIEvolu/dsh-md-studio/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/BioAIEvolu/dsh-md-studio?style=social)](https://github.com/BioAIEvolu/dsh-md-studio/network/members)
[![Awesome DSH Plugin](https://awesome-dsh-plugin.com/badge.svg)](https://awesome-dsh-plugin.com)
[![GitHub release](https://img.shields.io/github/v/release/BioAIEvolu/dsh-md-studio)](https://github.com/BioAIEvolu/dsh-md-studio/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![DSH](https://img.shields.io/badge/DeepSeek%20Harness-0.2.2--rc.5-blue)](https://github.com/deepseek-ai/deepseek-harness)
[![中文文档](https://img.shields.io/badge/docs-中文-green)](README.md)
[![Issues](https://img.shields.io/github/issues/BioAIEvolu/dsh-md-studio?style=flat-square)](https://github.com/BioAIEvolu/dsh-md-studio/issues)
[![Discussions](https://img.shields.io/github/discussions/BioAIEvolu/dsh-md-studio?style=flat-square)](https://github.com/BioAIEvolu/dsh-md-studio/discussions)

If this project helps you, please consider giving it a ⭐ **Star** to help others discover it!

[The same Mermaid block: stock preview vs Markdown Studio](docs/images/before-after.png)

</div>

---

## Why

DeepSeek Harness's right-sidebar preview is great — except ` ```mermaid ` blocks show up as raw code. Existing workarounds open a separate panel or fetch rendering engines from a CDN.

**Markdown Studio takes over the native preview's Markdown renderer**: file reads, permission checks, reload and tab lifecycle all stay native — only the drawing is upgraded. Mermaid, markdown-it, KaTeX, highlight.js and DOMPurify ship **inside the bundle**, so diagrams work offline.

| Stock preview | Markdown Studio |
|---|---|
| `​```mermaid` shown as code | Rendered in place as SVG + toolbar |

## ✨ Features

- **📈 Mermaid diagrams, chat + documents** — the same pipeline renders ` ```mermaid ` blocks in chat messages and in opened documents: flowcharts, sequence, gantt, pie and the full Mermaid 11 family; per-diagram toolbar with **diagram/source toggle · fullscreen (zoom & pan) · SVG download**; automatic re-render on theme change
- **🖼️ In-chat hand-written SVG rendering** — a bare `<svg>` code block in chat (no fence language needed) automatically renders as a themed widget card; models don't have to remember the `mds-diagram` syntax
- **🎯 Diagram contrast guard** — chip labels are measured against the shape they actually sit on (WCAG ≥ 4.5:1, opacity included); white-on-pastel text (1.3:1) is auto-corrected to a same-hue ink. The bundled `mds-diagram-design` skill is registered through DSH's skill provider and lives only inside the package (nothing is copied to the user skills root); it ships a zero-dependency checker (`check-svg-contrast.mjs`), so diagrams never end up "background and text both too pale"
- **🩹 Syntax auto-repair** — the most common real-world breaker, ASCII parentheses inside node labels (`W2[Codex / Claude Code (ACP)]`), is repaired and rendered with an "auto-repaired" badge. No need to edit your documents
- **📐 KaTeX math** — inline `$...$` and display `$$...$$`
- **📝 Full GFM** — tables, task lists, footnotes, heading anchors
- **🎨 Syntax highlighting** — highlight.js common languages
- **🖼️ Local images** — relative paths resolve beside the document through DSH's authenticated file route
- **📴 Fully offline** — zero rendering network requests (asserted by automated tests); remote images authored in the document still load from their URLs
- **🛡️ Secure** — DOMPurify sanitization for both document HTML and diagram SVG; scripts never execute; Mermaid runs in `strict` mode

## 📸 Screenshots

| Dark | Light |
|---|---|
| ![Dark](docs/images/demo-dark.png) | ![Light](docs/images/demo-light.png) |

## 🚀 Install

> Requires DeepSeek Harness `0.2.2-rc.5+` (validated on 0.2.2-rc.5; see [Compatibility](#️-compatibility))

**Option 1 · In-app plugin market (dshmarket)** — search `dsh-md-studio`.

**Option 2 · CLI from GitHub**
```sh
dsh plugin --profile desktop add github:BioAIEvolu/dsh-md-studio
```

**Option 3 · CLI from npm (once published)**
```sh
dsh plugin --profile desktop add dsh-md-studio
```

Restart DSH Desktop, then open any `.md` file in the right sidebar.

## 📖 Usage

- A **Markdown Studio** marker and a **source toggle** appear above the document
- Every Mermaid diagram gets its own toolbar: **diagram / source / fullscreen / download SVG**
- Fullscreen supports wheel zoom, drag pan and fit
- A broken diagram keeps its source plus the reason — other diagrams still render
- Disable the plugin anytime to restore the stock renderer

Try [docs/demo.md](docs/demo.md) — a document covering every feature.

## 🧠 How it works

No DOM scanning, no floating panel: the plugin registers on DSH's **official document-preview slot** and takes over the official Markdown key with higher priority.

```mermaid
flowchart LR
    A[Open .md file] --> B[DSH native preview]
    B --> C{document slot}
    C -->|Markdown Studio| D[This renderer]
    C -->|other types stay native| E[PDF / image / Excel / code]
    D --> F[markdown-it + GFM]
    D --> G[Mermaid]
    D --> H[KaTeX]
    F --> I[DOMPurify]
    G --> I
    I --> O[Right sidebar tab]
```

File reading, paging, reload and lifecycle remain DSH's job — the plugin only draws. Slot takeover is verified live via DSH Inspect: this plugin `active: true`, the official Markdown occupant yields.

## ✅ Quality

`node test/browser.mjs` loads the exact shipped bundle in a real Chromium with networking blocked (asserts **zero network requests, zero page errors**): 4 diagram types with visible labels, auto-repair, GFM, math, highlighting, toggles, fullscreen, SVG download, theme re-render, broken-diagram isolation, XSS sanitization, rapid file switching and disposal. Full list in the [Chinese README](README.md#-质量保障).

## ⚠️ Compatibility

- Built for **DSH `0.2.2-rc.5`** (validated on 0.2.2-rc.5) (`engines.dsh: >=0.2.2-rc.5 <0.3.0-0`); other versions unverified — open an issue if the slot API changes
- Limits: 2M chars per document, 50k chars / 2000 lines / 2000 edges per diagram
- Sanitized Mermaid output: diagram interactions and external references are disabled

## 🛠️ Build from source

```sh
pnpm install --ignore-scripts
node scripts/build.mjs        # lib/ incl. fonts and license notices
node test/browser.mjs
node test/screenshots.mjs     # regenerate docs images
pnpm pack
```

`lib/client.js` is shipped in DSH ModuleLoader factory format; only React is required from the host.

## 🙏 Credits

- [dsh-mermaid](https://github.com/MrmoLabs/dsh-mermaid) and [dsh-artifact-preview](https://github.com/nirvanaslash/dsh-artifact-preview) — inspiration for the interaction design
- Libraries: [Mermaid](https://mermaid.js.org/) · [markdown-it](https://github.com/markdown-it/markdown-it) · [DOMPurify](https://github.com/cure53/DOMPurify) · [highlight.js](https://highlightjs.org/) · [KaTeX](https://katex.org/) — full notices in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

## ⭐ Support

If this plugin saves you time, please star the repo.

## 💬 Feedback and discussion

- **Bugs and feature requests**: [GitHub Issues](https://github.com/BioAIEvolu/dsh-md-studio/issues/new/choose) (Bug and Feature forms included)
- **Usage questions and discussion**: [Discussions](https://github.com/BioAIEvolu/dsh-md-studio/discussions)
- **Contribution guide**: [CONTRIBUTING.md](CONTRIBUTING.md)
- **Pull requests**: documentation fixes, regression tests and rendering compatibility improvements are welcome; include verification results.

## License

[MIT](LICENSE) © BioAIEvolu


---

## 💖 Support the Project

If this plugin helps you, you can support the project by:

- ⭐ **[Starring this repo](https://github.com/BioAIEvolu/dsh-md-studio)** — help others discover it
- 🍴 **[Forking](https://github.com/BioAIEvolu/dsh-md-studio/fork)** — contribute or customize your own version
- 🐛 **[Opening an Issue](https://github.com/BioAIEvolu/dsh-md-studio/issues)** — report bugs or suggest features
- 📢 **Sharing** — recommend it to others in DSH communities, forums, or social platforms
