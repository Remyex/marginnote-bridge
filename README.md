# MarginNote Bridge

Bridge **MarginNote 4 / 5** (via the `obsidian-bridge` addon) and **Obsidian** using customizable Mustache templates — import notes, merged note metadata, images, timestamped video excerpts, and table of contents (TOC) trees cleanly into your vault.

> Maintained fork of [aidenlx/marginnote-companion](https://github.com/aidenlx/marginnote-companion) (originally adapted for MarginNote 4 by [pazerW/marginnote-companion](https://github.com/pazerW/marginnote-companion)), rebuilt for Obsidian 1.13+ / Electron 44+ and MarginNote 4 / 5.

## Why use this?

Moving study notes from MarginNote into Obsidian by hand quickly breaks down:

- Plain copy-paste loses source page numbers, document metadata, `marginnote4app://` backlinks, image attachments, and video timestamps.
- Merged MarginNote cards (`LinkNote`) carry separate source documents and page ranges that are painful to format consistently across Markdown notes or metadata headers.
- Older forks of `marginnote-companion` break on newer Obsidian / Electron releases and require hand-editing raw Mustache strings without live previews or placeholder helpers.

**MarginNote Bridge** turns MarginNote exports into structured Markdown in one action — locally, offline, and tailored to your vault:

- **Template-driven:** Define as many Note and TOC templates as you need, preview them live against clipboard data, and trigger them by paste, menu, or hotkey.
- **Metadata-rich:** Access page ranges, source flags, and per-card merged note metadata anywhere in your template — including top metadata headers.
- **Safe and clean:** Deduplicates PNG attachments, isolates comment rendering from parent fields and LaTeX syntax, and works across desktop and mobile.

## Features

- **Rich note imports from MarginNote 4 / 5 (`obsidian-bridge`):** Imports titles, semicolon-separated aliases, text/Markdown/image/video excerpts, comments, merged notes, creation and modification dates, and `marginnote4app://` backlinks.
- **Global merged-card metadata (`{{#MergedNotes}}`):** Iterate over source metadata for every merged card (`LinkNote`) anywhere in **Note body** (for example inside a top metadata header), with `sameDoc` and `samePage` flags, **`{{#hasSource}}`** to separate PDF/video excerpts from standalone mind-map cards, and **`{{Page}}` / `{{StartPage}}` / `{{EndPage}}` / `{{NoteId}}` / `{{ShortNoteId}}` / `{{OriginNoteId}}`**.
- **Consistent link semantics and isolated subtemplates:** **`{{Link}}`** always points to the source MarginNote card backlink, while **`{{RefLink}}`** and **`{{#isLink}}`** in **Comments** cleanly separate link comments from card backlinks. **Comments** and **Merged notes** render in isolated Mustache contexts so parent fields never leak and literal `{{...}}` or LaTeX `$` are never double-parsed.
- **Rich-text `HtmlNote` and unwrapped `Text.Plain`:** Preserves macOS Cocoa formatting in **`HtmlNote`** comments (bold, italic, underline, strikethrough, and non-default text/background colors) and disables 80-character line wrapping in **`{{Text.Plain}}`**.
- **Smart attachments and deduplication:** Saves PNG excerpts and image comments into your vault's attachment folder, reusing existing files when filename and byte size match, and resolves attachment paths and relative links against the target note (including non-active panes and **Canvas** cards). Missing media degrades cleanly to `%% Missing image %%` or `%% Missing video %%` without hiding existing text on `{{Excerpt}}`.
- **Timestamped video notes:** Imports video excerpts as `#t=start,end` embeds (rounded to milliseconds, compatible with [media-extended](https://github.com/aidenlx/media-extended)) with safe Markdown URL escaping, PNG snapshot fallback, and a **Mapped videos** management list in settings.
- **Table of contents (TOC) trees:** Imports nested note hierarchies indented to match your Obsidian tab/space settings or a custom indent string, with blank-safe `{{Summary}}` fallbacks (`Title → Excerpt → Comments`).
- **Fast insertion workflows:** Paste directly with **`Cmd/Ctrl+V`** on desktop (with automatic post-paste selection), pick pinned or submenu templates from the editor context menu, bind per-template Command Palette hotkeys (synced live without reloading Obsidian), or import on mobile via `obsidian://mncomp`.
- **Modern Settings UI (Obsidian 1.13+):** Dedicated sub-pages for Note and TOC templates with full-width monospace editors, a grouped placeholder toolbar (`Content` / `Filter` / `Source` / `Meta`), split-chip sub-property pickers (`▾`), smart section wrapping, a collapsible **`MergedNotes`** scope drawer, live Moment.js date format preview, and a **Preview** modal with one-click clipboard copy.

## How to use

### 1. Copy from MarginNote and insert into Obsidian

Copy a note or TOC tree in MarginNote using the `obsidian-bridge` addon, then insert it into any Markdown note or **Canvas** card using one of four workflows:

1. **Direct paste (`Cmd/Ctrl+V`):** On desktop, paste directly into the editor to render using your **`default`** template and automatically select the inserted Markdown block.
2. **Editor context menu:** Right-click in the editor when MarginNote data is in your clipboard. Pinned templates appear directly in the menu (`note: <name>` / `toc: <name>`); unpinned templates are grouped inside a submenu (`note: ...` / `toc: ...`).
3. **Command Palette & hotkeys:** Run **Insert MarginNote Data to Active Note** (uses `default`) or any per-template command enabled with **Add as command**, and bind hotkeys in **Settings → Hotkeys**.
4. **Mobile (`obsidian://mncomp`):** On iOS/iPadOS, sending a note from `obsidian-bridge` opens Obsidian via the `obsidian://mncomp` URL scheme and inserts it with your `default` template.

### 2. Customize templates in Settings

1. Open **Settings → MarginNote Bridge**.
2. Set your global **Date and time format** (with live preview).
3. Open **Note templates** or **Table of contents templates**, then select an existing template or **New note / table of contents template** to create one.
4. Edit the Mustache template fields using the placeholder toolbar above each editor, toggle **Pin to editor menu** or **Add as command**, and select **Preview** to test the output against the MarginNote payload currently in your clipboard.

#### Example: Note body with merged-card metadata

```mustache
{{#Title}}
## {{.}}

{{/Title}}{{Excerpt}}{{Link}}{{#MergedNotes.length}}
Sources: {{#MergedNotes}}p.{{Page}} ({{Link.Url}}) {{/MergedNotes}}
{{/MergedNotes.length}}{{> CmtBreak}}{{> Comments}}
```

### 3. Map video excerpts (optional)

When importing a video excerpt for the first time, MarginNote Bridge prompts you to map that video (`videoMd5`) to a vault file or external URL. You can review, edit, or remove saved mappings anytime under **Settings → MarginNote Bridge → Mapped videos**.

## Commands

Commands are available from the Command Palette (and can be assigned custom hotkeys in **Settings → Hotkeys**). Per-template commands register and unregister live whenever you toggle **Add as command**, create, rename, or delete a template:

| Command | Command ID | Action |
| --- | --- | --- |
| **Insert MarginNote Data to Active Note** | `marginnote-bridge:mn-insert2doc` | Inserts clipboard MarginNote data using the `default` template for its type (`note` or `toc`) |
| **Note templates(`<name>` Template): Insert to Active Note** | `marginnote-bridge:mn-insert2doc-note-<name>` | Inserts clipboard note data using the named Note template |
| **Table of contents templates(`<name>` Template): Insert to Active Note** | `marginnote-bridge:mn-insert2doc-toc-<name>` | Inserts clipboard TOC data using the named TOC template |

## Template scopes at a glance

| Template field | Scope | Key placeholders |
| --- | --- | --- |
| **Note body** | Main note card | `{{Title}}`, `{{Aliases}}`, `{{Excerpt}}`, `{{Link}}`, `{{Page}}`, `{{#hasSource}}`, `{{#MergedNotes}}` (`{{sameDoc}}`, `{{samePage}}`, `{{DocTitle}}`, `{{Page}}`), `{{> Comments}}`, `{{Created}}`, `{{Modified}}` |
| **Comments** | Each regular comment | `{{.}}`, `{{Text}}`, `{{Text.Plain}}`, `{{Text.Full}}`, `{{RefLink}}`, `{{#isLink}}`, `{{Link}}` |
| **Merged notes** | Each merged card (`LinkNote`) | `{{Excerpt}}`, `{{Link}}`, `{{NoteId}}`, `{{ShortNoteId}}`, `{{#hasSource}}` |
| **TOC item** | Each node in a TOC tree | `{{Summary}}`, `{{Summary.Title}}`, `{{Summary.Excerpt}}`, `{{Summary.Comments}}`, `{{Link}}`, `{{Page}}`, `{{DocTitle}}`, `{{NoteId}}`, `{{ShortNoteId}}` |

See the [Template Syntax](https://github.com/Remyex/marginnote-bridge/wiki/Template-Syntax) wiki page for the complete placeholder and property reference.

## Documentation

Full guides, SVG diagrams, recipes, and troubleshooting live on the [MarginNote Bridge wiki](https://github.com/Remyex/marginnote-bridge/wiki):

- [Home](https://github.com/Remyex/marginnote-bridge/wiki/Home) — overview and quick navigation
- [Getting Started](https://github.com/Remyex/marginnote-bridge/wiki/Getting-Started) — MarginNote setup and first import
- [Templates](https://github.com/Remyex/marginnote-bridge/wiki/Templates) — managing templates, menus, commands, and previews
- [Template Syntax](https://github.com/Remyex/marginnote-bridge/wiki/Template-Syntax) — full Mustache placeholder, property, and scope reference
- [Video Notes](https://github.com/Remyex/marginnote-bridge/wiki/Video-Notes) — video mapping, `#t=start,end` timestamps, and `media-extended` setup

## Limitations

1. **Requires `obsidian-bridge` in MarginNote:** MarginNote Bridge processes payloads exported by the `obsidian-bridge` (`v3.0.x+`) addon; it does not read MarginNote databases directly.
2. **Desktop vs. mobile triggers:** Direct paste (`Cmd/Ctrl+V`) and editor context menu insertion apply to desktop clipboard payloads; mobile imports (iOS/iPadOS) use the `obsidian://mncomp` URL scheme.
3. **PNG attachments only:** Excerpt and comment images are saved as PNG attachments. Missing or non-PNG media is rendered as `%% Missing image %%` (or `%% Missing video %%`).
4. **Timestamped video playback:** Video excerpts are inserted as `#t=start,end` Markdown embeds (compatible with [media-extended](https://github.com/aidenlx/media-extended)); without a mapped video path or URL, the plugin falls back to a PNG snapshot when available.
5. **Breaking change from legacy `marginnote-companion` templates:** If you migrate custom **Comments** templates from `aidenlx/marginnote-companion`, replace overloaded `{{Link}}` / `{{SrcLink}}` link-comment syntax with `{{RefLink}}` and `{{#isLink}}` / `{{^isLink}}`.

## Compatibility

- **Obsidian:** `v1.13.0+` (desktop and mobile, including Electron 44+ / Obsidian 1.16+).
- **MarginNote:** `4` or `5` with **`obsidian-bridge` `v3.0.x+`**.

## Installation

### 1. Set up MarginNote

1. Download the latest `ob-bridge.mnaddon` installer for `obsidian-bridge` from [aidenlx/obsidian-bridge releases](https://github.com/aidenlx/obsidian-bridge/releases).
2. Install and enable `obsidian-bridge` in MarginNote 4 / 5, then toggle the bridge icon at the edge of the screen when a notebook or document is open.

### 2. Install the plugin in Obsidian

#### Option A — BRAT (recommended)

1. Install and enable **[BRAT](https://github.com/TfTHacker/obsidian42-brat)** from **Settings → Community plugins**.
2. Open **Settings → BRAT → Add Beta plugin**.
3. Enter `https://github.com/Remyex/marginnote-bridge` and select **Add Plugin**.
4. Enable **MarginNote Bridge** in **Settings → Community plugins**.

#### Option B — Manual installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [GitHub Release](https://github.com/Remyex/marginnote-bridge/releases) (or build them locally with `npm run build`).
2. Copy all three files into `<vault>/.obsidian/plugins/marginnote-bridge/`.
3. Reload Obsidian and enable **MarginNote Bridge** in **Settings → Community plugins** (with **Restricted mode** turned off).

## Privacy & Network

- Operates **100% offline** with zero telemetry, analytics, network requests, or remote code execution.
- Reads and writes only inside your vault (attachments and target notes), clipboard or `obsidian://mncomp` payloads from `obsidian-bridge`, and its own settings file (`data.json`).
- External URLs appear in notes only if you explicitly map a video excerpt to a remote URL.

## Development

```bash
npm install
npm run dev    # watch mode with inline sourcemaps
npm run build  # type-check + production bundle (main.js, styles.css)
npm run lint   # run ESLint (eslint-plugin-obsidianmd)
npm test       # run zero-dependency node:test suite
```

### Source structure

```text
src/
├── main.ts                  # Plugin lifecycle, editor menu, and obsidian://mncomp protocol handler
├── settings.ts              # Settings schema, cloning, migration, and persistence
├── setting-tab.ts           # Obsidian 1.13+ declarative settings tab and sub-pages
├── setting-tab.less         # Settings UI and modal styles (compiled to styles.css)
├── icons.ts                 # Bundled MarginNote icon registration
├── icon.less                # Icon styles
├── misc.ts                  # Shared utility helpers and type guards
├── handlers/
│   ├── mn-data-handler.ts   # Rendering, attachment import, and editor insertion
│   └── add-new-video.ts     # Video mapping modal and URL/file validation
├── receivers/
│   ├── input-handler.ts     # Clipboard / Web Clipboard / URL-scheme parsing and cache
│   └── insert.ts            # Paste interception and live per-template command sync
├── template/
│   ├── template.ts          # Base Mustache template engine and RenderError formatting
│   ├── note-template.ts     # Note body, isolated Comments, MergedNotes, and date formatting
│   ├── toc-template.ts      # Recursive TOC rendering and Summary fallbacks
│   ├── media.ts             # PNG attachment deduplication and timestamped video embeds
│   └── basic/
│       ├── cocoa-html.ts    # macOS Cocoa HtmlNote to Markdown conversion
│       ├── comment.ts       # Comment and link-comment models
│       ├── excerpt.ts       # Text/image/video excerpt wrapper
│       ├── link.ts          # MarginNote backlink and external link formatter
│       ├── query.ts         # Zero-dependency URL query builder
│       └── text.ts          # Plain and Markdown text wrapper
├── ui/
│   ├── template-editor.ts   # Monospace template editor and grouped placeholder toolbar
│   ├── placeholder-specs.ts # Placeholder chips, sub-properties, and MergedNotes drawer specs
│   ├── new-template-modal.ts # Create / duplicate template modal
│   ├── preview-modal.ts     # Live clipboard template preview modal
│   └── confirm-modal.ts     # Confirmation dialog for reset and delete actions
├── lang/
│   ├── en.ts                # English UI strings and notices
│   └── helper.ts            # Minimal string lookup and interpolation helper
└── typings/
    ├── marginnote.d.ts      # Case-safe @alx-plugins/marginnote type re-exports
    ├── tpl-cfg.d.ts         # Template configuration types
    ├── types.d.ts           # Shared domain types
    └── svg.d.ts             # SVG asset module declarations

tests/
├── helpers.mjs              # In-memory TS loader, Obsidian stubs, and main.js harness
├── templates.test.mjs       # Query, Excerpt, NoteTemplate, TocItemSummary, and RenderError tests
└── settings-and-bundle.test.mjs # Settings cloning, Text.Plain, and production bundle tests
```

## License

[MIT](LICENSE) — Copyright (C) 2021-present AidenLx, Copyright (C) 2026 Remyex.
