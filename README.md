# MarginNote Companion

An Obsidian plugin to bridge MarginNote 4 / 5 and Obsidian.

> Fork of [aidenlx/marginnote-companion](https://github.com/aidenlx/marginnote-companion), originally updated for MarginNote 4 by [pazerW/marginnote-companion](https://github.com/pazerW/marginnote-companion), and further maintained with Electron 44+ / modern Obsidian compatibility fixes, a rebuilt settings UI, and a trimmed feature set focused on importing notes and tables of contents.

![demo](assets/demo.webp)

## Features

- Import notes from MarginNote 4 / 5 (`obsidian-bridge`)
  - Backlinks to MarginNote (`marginnote4app://`)
  - Excerpt PNG image imports (reuses existing matching files instead of duplicating them)
  - Video note imports with timestamped fragments (`#t=start,end`, [media-extended](https://github.com/aidenlx/media-extended) compatible), snapshot fallback, and a **Mapped videos** management list in settings
- Import note hierarchy trees / TOC from PDF with editor-matched or custom indentation
- Fast ways to insert MarginNote data into an Obsidian note
  - Paste directly in Obsidian (`Cmd/Ctrl+V`) after selecting in MarginNote (desktop), automatically selecting the inserted block
  - Editor context menu with pinned entries and a native hover submenu for unpinned templates
  - General and per-template commands (synced live without reloading Obsidian) and hotkeys
  - Mobile workflow via the `obsidian://mncomp` URL scheme
- Customizable Mustache templates for notes and TOC
  - Obsidian 1.13+ settings tab with dedicated template pages, full-width monospace editors, clickable placeholder chips, live date preview, duplicate/reset/delete modals, and clipboard preview modal

## How to use

See the [MarginNote Companion wiki](https://github.com/Remyanscar/marginnote-companion/wiki) for setup guides, template syntax, and recipes.

## Compatibility

Requires **Obsidian v1.13.0+** and **`obsidian-bridge` v3.0.x+**.

## Installation

Before installing this plugin:

1. Download the latest `.mnaddon` installer for `obsidian-bridge` (MarginNote 4) from [pazerW/marginnote-companion releases](https://github.com/pazerW/marginnote-companion/releases).
2. Install and enable `obsidian-bridge` in MarginNote 4 / 5 (select the bridge icon at the edge of the screen when a notebook or document is open).

### Manual installation

1. Build the plugin (`npm run build`) or download `main.js`, `manifest.json`, and `styles.css` from a release.
2. Place `main.js`, `manifest.json`, and `styles.css` inside `<vault>/.obsidian/plugins/marginnote-companion/`.
3. Reload Obsidian and enable the plugin in **Settings → Community plugins** (with **Restricted mode** turned off).

> Note: On macOS, press `Command+Shift+.` in Finder to show the hidden `.obsidian` folder.

## Development

```bash
npm install
npm run dev    # watch mode with inline sourcemaps
npm run build  # type-check + production bundle (main.js, styles.css)
npm run lint   # run ESLint (eslint-plugin-obsidianmd)
```
