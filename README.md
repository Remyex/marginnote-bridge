# MarginNote Bridge

Bridge **MarginNote 4 / 5** (via the `obsidian-bridge` addon) and **Obsidian** using customizable Mustache templates — import notes, merged note metadata, images, timestamped video excerpts, and table of contents (TOC) trees cleanly into your vault.

> Maintained fork of [aidenlx/marginnote-companion](https://github.com/aidenlx/marginnote-companion) (originally adapted for MarginNote 4 by [pazerW/marginnote-companion](https://github.com/pazerW/marginnote-companion)), modernized for Obsidian 1.13+ / Electron 44+, with a rebuilt settings UI, safer media/HTML handling, and a trimmed feature set focused on importing notes and TOC hierarchies.

![MarginNote Bridge demo](assets/demo.webp)

## Features

- **Note imports from MarginNote 4 / 5 (`obsidian-bridge`)**
  - Titles and semicolon-separated aliases, excerpts (text, Markdown, images, video), comments, merged notes, creation/modification dates, and `marginnote4app://` backlinks.
  - Global **`{{#MergedNotes}}`** source metadata list for headers (with `sameDoc` and `samePage` flags), **`{{#hasSource}}`** to separate PDF/video excerpts from standalone mind-map cards, and **`{{Page}}` / `{{StartPage}}` / `{{EndPage}}` / `{{NoteId}}` / `{{OriginNoteId}}`**.
  - Consistent **`{{Link}}`** semantics everywhere (source card backlink), with **`{{RefLink}}`** and **`{{isLink}}`** in **Comments** to separate link-content comments from backlinks.
  - Isolated rendering for **Comments** and **Merged notes** so parent fields never leak and literal `{{...}}` / LaTeX `$` are never double-parsed.
  - Preserves macOS Cocoa rich-text formatting in **`HtmlNote`** comments (bold, italic, underline, strikethrough, and non-default colors/highlights) and disables 80-char line wrapping in **`{{Text.Plain}}`**.
  - Handles unknown comment types gracefully (warns and skips) and falls back cleanly on missing/empty fields.
- **Attachments & video notes**
  - Saves PNG excerpts and image comments into your vault's attachment folder, reusing matching files (same hash and byte size) instead of duplicating them.
  - Resolves attachment paths and relative links against the target note (`view.file`), including non-active panes and Canvas cards.
  - Outputs `%% Missing image %%` for missing/non-PNG images on `Excerpt.Pic` without hiding existing text on `{{Excerpt}}`.
  - Imports video excerpts as timestamped embeds (`#t=start,end` rounded to milliseconds, compatible with [media-extended](https://github.com/aidenlx/media-extended)), with safe Markdown URL escaping, PNG snapshot fallback, and a **Mapped videos** management list in settings.
- **Table of contents (TOC) imports**
  - Imports nested note hierarchies indented to match your Obsidian tab/space settings or a custom indent string.
  - Normalizes blank/whitespace-only fields so `{{Summary}}` fallbacks (`Title → Excerpt → Comments`) always work.
- **Fast insertion workflows**
  - **Direct paste (`Cmd/Ctrl+V`)** on desktop with automatic post-paste selection (includes Electron 44+ / Obsidian 1.16+ Web Clipboard fallback and malformed-payload error handling).
  - **Editor context menu** with pinned templates and a native hover submenu for unpinned templates.
  - **Command Palette & hotkeys** with live-synced per-template commands (no Obsidian reload required).
  - **Mobile workflow** via the `obsidian://mncomp` URL scheme.
- **Modern Settings UI (Obsidian 1.13+)**
  - Dedicated sub-pages for Note and TOC templates with full-width monospace editors.
  - Grouped placeholder toolbar (`Content` / `Filter` / `Source` / `Meta`) with compact concept-family chips, split-chip dropdowns (`▾`) for all sub-properties, smart section wrapping, and a collapsible **`MergedNotes`** scope drawer.
  - Live date format preview, **Preview** modal (with readable media previews and clipboard copy), **Duplicate**, **Reset**, and **Delete** actions, plus automatic recovery from partial/corrupted `data.json`.

## Compatibility

- **Obsidian:** `v1.13.0+` (desktop and mobile, including Electron 44+ / Obsidian 1.16+)
- **MarginNote:** `4` or `5` with **`obsidian-bridge` `v3.0.x+`**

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

## Documentation

Full guides, template syntax reference, SVG diagrams, recipes, and troubleshooting live on the [MarginNote Bridge wiki](https://github.com/Remyex/marginnote-bridge/wiki).

## Privacy & Network

- Operates **100% locally** with no telemetry, analytics, or remote code execution.
- Reads and writes only inside your vault (attachments and active/target notes) and plugin settings (`data.json`).
- No network requests are made by the plugin itself; external URLs are used only if you explicitly map a video excerpt to a remote URL.

## Development

```bash
npm install
npm run dev    # watch mode with inline sourcemaps
npm run build  # type-check + production bundle (main.js, styles.css)
npm run lint   # run ESLint (eslint-plugin-obsidianmd)
```

## License

[MIT](LICENSE) — Copyright (C) 2021-present AidenLx, Copyright (C) 2026 Remyex.
