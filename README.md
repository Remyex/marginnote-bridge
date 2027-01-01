# MarginNote Bridge

Bridge **MarginNote 4 / 5** (via the `obsidian-bridge` addon) and **Obsidian** using customizable Mustache templates — import notes, merged note metadata, images, timestamped video excerpts, and table of contents (TOC) trees cleanly into your vault.

> Maintained fork of [aidenlx/marginnote-companion](https://github.com/aidenlx/marginnote-companion) (originally adapted for MarginNote 4 by [pazerW/marginnote-companion](https://github.com/pazerW/marginnote-companion)), rebuilt for modern Obsidian and MarginNote 4 / 5.

## Features

- **Rich note imports:** Import titles, semicolon-separated aliases, text and rich-text (`HtmlNote`) comments, excerpts, merged notes, creation/modification dates, and `marginnote4app://` backlinks.
- **Merged-card metadata:** Use **`{{#MergedNotes}}`**, **`{{#hasSource}}`**, **`{{Page}}` / `{{StartPage}}` / `{{EndPage}}`**, and **`{{NoteId}}` / `{{OriginNoteId}}`** anywhere in Note body (for example in YAML frontmatter), with **`{{Link}}`** and **`{{RefLink}}`** cleanly separated.
- **Attachments & video notes:** Save PNG excerpts and image comments to your vault's attachment folder (reusing identical existing files) and import video excerpts as timestamped embeds (`#t=start,end`, compatible with [media-extended](https://github.com/aidenlx/media-extended)) with a **Mapped videos** list in settings.
- **Table of contents (TOC) trees:** Import nested note hierarchies indented to match your Obsidian tab/space settings or a custom indent string.
- **Flexible insertion:** Paste directly with **`Cmd/Ctrl+V`** on desktop (selecting the inserted block), trigger pinned or submenu templates from the editor context menu, bind per-template Command Palette hotkeys, or import on mobile via `obsidian://mncomp`.
- **Visual template editor:** Configure Note and TOC templates on dedicated settings sub-pages with a grouped placeholder toolbar, split-chip property pickers, smart section wrapping, live date preview, and a **Preview** modal.

## Compatibility

- **Obsidian:** `v1.13.0+` (desktop and mobile)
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

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [GitHub Release](https://github.com/Remyex/marginnote-bridge/releases).
2. Copy all three files into `<vault>/.obsidian/plugins/marginnote-bridge/`.
3. Reload Obsidian and enable **MarginNote Bridge** in **Settings → Community plugins** (with **Restricted mode** turned off).

## Usage

1. Copy a note or TOC tree from MarginNote using the `obsidian-bridge` addon.
2. Insert it into an Obsidian note using any of these workflows:
   - **Paste (`Cmd/Ctrl+V`):** Pastes directly with your default template (when the clipboard contains MarginNote bridge data).
   - **Editor context menu:** Right-click in the editor to pick a pinned template or open the submenu for additional templates.
   - **Command Palette:** Run any template enabled with **Add as command** (updates live without reloading Obsidian).
   - **Mobile (`obsidian://mncomp`):** Triggered automatically from MarginNote on iOS/iPadOS.
3. Customize templates, placeholder formats, video mappings, and date formatting in **Settings → MarginNote Bridge**.

## Documentation

Full guides, template syntax reference, SVG diagrams, recipes, and troubleshooting live on the [MarginNote Bridge wiki](https://github.com/Remyex/marginnote-bridge/wiki).

## Privacy & Network

- Operates **100% locally** with no telemetry, analytics, or remote code execution.
- Reads and writes only inside your vault (attachments and target notes), clipboard/URL-scheme payloads from `obsidian-bridge`, and plugin settings (`data.json`).
- Makes no network requests; external URLs appear only if you explicitly map a video excerpt to a remote URL.

## Development

```bash
npm ci
npm run dev    # watch mode with inline sourcemaps
npm run build  # type-check + production bundle (main.js, styles.css)
npm run lint   # run ESLint (eslint-plugin-obsidianmd)
npm test       # run Node.js unit and bundle tests
```

## License

[MIT](LICENSE) — Copyright (C) 2021-present AidenLx, Copyright (C) 2026 Remyex.
