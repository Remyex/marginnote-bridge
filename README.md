# MarginNote Companion

An Obsidian plugin to bridge MarginNote 4 and Obsidian.

> Fork of [aidenlx/marginnote-companion](https://github.com/aidenlx/marginnote-companion), originally updated for MarginNote 4 by [pazerW/marginnote-companion](https://github.com/pazerW/marginnote-companion), and further maintained with Electron 44+ / modern Obsidian compatibility fixes.

![demo](assets/demo.webp)

## Features

- Import notes and selections from MarginNote 4
  - Support backlinks to MarginNote (`marginnote4app://`)
  - Support excerpt image imports
  - Support video note imports ([media-extended](https://github.com/aidenlx/media-extended) required)
- Import note hierarchy tree / TOC from PDF
- Multiple ways to quickly insert MarginNote data into an Obsidian note
  - Paste directly in Obsidian after selecting in MarginNote (desktop)
  - Insert via command (hotkey, mobile toolbar button, or gesture)
  - Auto-paste: automatically insert into the active Obsidian note when selecting a note or PDF text in MarginNote 4
- Mustache template support for notes, selections, and TOC
  - Available via editor context menu
  - Available via commands (when enabled per template)
- Import metadata: convert MarginNote title-links to `aliases` in frontmatter, and add a source button/command to jump back to MarginNote

## How to use

See the [MarginNote Companion wiki](https://github.com/aidenlx/marginnote-companion/wiki) for template syntax and usage details.

## Compatibility

Requires **Obsidian v1.13.0+**.

## Installation

Before installing this plugin:

1. Download the latest `.mnaddon` installer for `obsidian-bridge` (MarginNote 4) from [pazerW/marginnote-companion releases](https://github.com/pazerW/marginnote-companion/releases).
2. Install and enable `obsidian-bridge` in MarginNote 4 (select the bridge icon at the edge of the screen when a notebook or document is open).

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
