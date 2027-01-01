# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> **Note:** MarginNote Bridge starts at `1.0.0` as a maintained fork of
> [aidenlx/marginnote-companion](https://github.com/aidenlx/marginnote-companion)
> (previously adapted for MarginNote 4 by
> [pazerW/marginnote-companion](https://github.com/pazerW/marginnote-companion)).
> For history prior to `1.0.0`, see the upstream repository.

## [Unreleased]

## [1.1.0] - 2027-01-01

### Added

- **`{{ShortNoteId}}` placeholder:** Extracts the final segment after the last hyphen of `NoteId` (or the full ID when no hyphen is present) for compact display across **Note body**, `{{#MergedNotes}}`, **Merged notes** (`cmt_linked`), and **TOC item**, and adds it to the `NoteId ▾` toolbar menu and settings search aliases.
- **`{{#hasSource}}` in Merged notes (`cmt_linked`):** Exposes `hasSource` on merged card entries in **Merged notes** (matching `MergedNotes` metadata), allowing templates to distinguish anchored excerpts (`Note`) from standalone mind-map cards (`Text`).

### Fixed

- **Settings monospace legibility:** Disabled font ligatures (`font-variant-ligatures: none`, `font-feature-settings: "liga" 0, "calt" 0`) across template editors, settings text inputs, placeholder chips/menus, and the preview modal so sequences like `<!--`, `-->`, and `{{` always render as literal characters.

## [1.0.1] - 2027-01-01

### Changed

- **Zero-dependency query string builder:** Replaced `query-string` with a minimal internal helper (`stringifyQuery`) to shrink the bundle and drop transitive vulnerabilities.

### Fixed

- **Settings persistence across restarts:** Removed the mutating `toJSONPatch` on `settings.templates` that caused `JSON.stringify` to throw `TypeError: undefined is not iterable` during `saveSettings()`, and serialized concurrent writes so `data.json` is always saved reliably.

- **Pop-out window compatibility:** Switched clipboard (`copy`/`cut`) listeners and settings teardown rename checks from `document` to `activeDocument`.
- **Settings template rename on teardown:** Persists an in-progress template rename when closing the settings tab without triggering a re-render.
- **Unexpected insertion errors and error formatting:** Shows a user-facing `Notice` when note/TOC insertion fails unexpectedly, formats unknown or circular `RenderError` values safely, and logs missing `linkedNotes` entries as a concise warning.
- **Reserved template name validation:** Displays a clear localized error message when attempting to create or duplicate a template with a reserved name.

## [1.0.0] - 2026-12-30

### Added

- **Global `{{#MergedNotes}}` metadata list in Note body:** Iterate over source metadata for every merged card (`LinkNote`) anywhere in **Note body** (for example inside a top YAML metadata header), with `{{#MergedNotes.length}}` plus `sameDoc` and `samePage` comparison flags.
- **New template placeholders:**
  - `{{Page}}`, `{{StartPage}}`, and `{{EndPage}}` in Note body, `MergedNotes`, and TOC templates.
  - `{{#hasSource}}...{{/hasSource}}` boolean section to distinguish PDF/video excerpts from standalone mind-map cards.
  - `{{NoteId}}` (Note body, `MergedNotes`, Merged notes, and TOC) and `{{OriginNoteId}}` (Note body and `MergedNotes`).
- **Rebuilt Settings UI for Obsidian 1.13+:**
  - Declarative Obsidian 1.13+ settings tab with dedicated Note and TOC template sub-pages, inline template renaming, live Moment.js date format preview, and a **Mapped videos** management list.
  - Full-width monospace template editors with a grouped concept-family placeholder toolbar (`Content` / `Filter` / `Source` / `Meta`), split-chip sub-property dropdowns (`▾`), smart section wrapping (wraps selected text or places the cursor between tags), settings search aliases, and a collapsible **`MergedNotes`** scope drawer.
  - **New / Duplicate template**, **Confirm**, and **Preview** modals (rendering readable `%% Image preview: ... %%` / `%% Video preview: ... %%` comments with one-click clipboard copy).
- **Live command synchronization:** Toggling **Add as command**, creating, renaming, or deleting templates updates Command Palette entries immediately without reloading Obsidian.
- **Automatic post-paste selection:** Selects the inserted Markdown block immediately after pasting MarginNote content.

### Changed

- **Rebranded as MarginNote Bridge (`marginnote-bridge`):** Updated plugin ID, display name, description, `versions.json`, and rebuilt `README.md` and wiki documentation.
- **Platform & build modernization:** Bumped `minAppVersion` to `1.13.0`, upgraded `obsidian` typings to `1.16.0`, and migrated project configuration and CI workflows to the official `obsidian-sample-plugin` template.
- **Unified `{{Link}}` semantics across all templates *(breaking change for legacy Comments templates)*:**
  - `{{Link}}` now always refers to the backlink of the source MarginNote card (in **Comments**, populated only for comments imported from a merged card).
  - Replaced `{{SrcLink}}` and overloaded `{{Link}}` in **Comments** with `{{RefLink}}` (target URL of a link comment) and `{{#isLink}}` / `{{^isLink}}` (boolean filter flag).
  - Rendered **Comments** and **Merged notes** in isolated Mustache contexts so parent fields (including dotted paths like `{{Link.Url}}`) never leak and literal `{{...}}`, `$$`, or `$&` inside comments or LaTeX are never double-parsed.
- **Native hover submenu in editor context menu:** Pinned templates appear directly in the editor menu, while unpinned templates are grouped inside a native hover submenu (`note: ...` / `toc: ...`) with fallback support.
- **Attachment deduplication and target-file link resolution:** Reuses existing PNG attachments when filename and byte size match, and resolves attachment folders and relative links against the target note (`view.file`, including non-active panes and Canvas cards).
- **Rich-text `HtmlNote` conversion and `Text.Plain` output:** Preserves macOS Cocoa `<style>` classes (bold, italic, underline, strikethrough, and non-default text/background colors, keeping `#000000` when paired with a background highlight and hoisting edge whitespace outside markers), and disables 80-character line wrapping (`wordwrap: false`) in `{{Text.Plain}}`.
- **Lightweight English strings:** Replaced `i18next` and unused Chinese locales with a minimal zero-dependency dictionary helper.

### Removed

- Reference-style links (`Link.Ref` and `refCallback`).
- `textPostProcess` and `.Process` template helpers.
- Selection (`sel`) template support.
- Auto-paste mode and background clipboard polling.
- Frontmatter metadata import and the `gray-matter` dependency.
- `aliasBelowH1` heading control, source navigation / heading-source button, and AutoDef macro / macro URI handler.
- Unused bundled icons (keeping `mn-fill`), `html-escaper`, and unused legacy helper modules.

### Fixed

- **Electron 44+ / Obsidian 1.16+ clipboard compatibility:** Added Web Clipboard API fallback with focus/copy/cut cache refresh so desktop paste and context menus work reliably when `electron.clipboard` is unavailable.
- **Editor context menu race and notice spam:** Refreshes clipboard cache silently on right-click instead of mutating already-open menus or showing repeated error notices for invalid clipboard payloads.
- **Mobile clipboard rejection:** Catches promise rejections from `navigator.clipboard.writeText` in the `obsidian://mncomp` URL scheme handler.
- **Settings cloning and recovery:** Clones `DEFAULT_SETTINGS` on load so editing defaults on a fresh install never mutates built-in reset targets, deep-merges nested template fields with defaults, and recovers missing or invalid `templates`, `videoMap`, or `defaultDateFormat` entries in `data.json`.
- **Malformed payloads and defensive guards:** Catches invalid `<!--MN^...-->` JSON/URL payloads with a user notice, guards missing `bookMap` and `linkedNotes` entries, and logs a warning while skipping unrecognized MarginNote comment types instead of throwing.
- **Template placeholder edge cases:**
  - Made `Query`, `Excerpt`, and `Text` immutable so chaining or reusing placeholders never mutates shared state.
  - Fixed `Query` dumping all fields when explicitly selected fields (such as `{{Query.Page}}`) are missing.
  - Ignored empty `textHighlight: {}` and `excerptPic: {}` objects in `hasSource`.
  - Trimmed whitespace and skipped empty entries when splitting `Title` and `Aliases`.
  - Accepted ISO date strings and timestamp `0` in `formatDate`.
  - Preserved the missing template name in `NoTplFoundError` and awaited `importAttachments` inside `render`'s `try/catch`.
  - Fell back to `LinkNote.q_htext` when `linkedNotes` contains an empty `excerptText: ""`, and to `c.text` when an `HtmlNote` lacks `html`.
  - Normalized blank and whitespace-only fields in TOC `{{Summary}}` so `Title → Excerpt → Comments` fallbacks always work.
- **Missing media placeholders:** Replaced unresolved image and video markers with `%% Missing image %%` and `%% Missing video %%` comments, including on `{{Excerpt.Pic}}` without hiding existing text on `{{Excerpt}}` / `{{Excerpt.PicFirst}}`.
- **Video note mapping and embeds:** Fixed `http:` / `https:` / `file:` URL validation, preserved `emptyStateText` on invalid input, sanitized and rounded `#t=start,end` fragments to milliseconds (fixing `undefined` and `0` falsy bugs), escaped brackets and spaces/parentheses in external Markdown video embeds, preserved existing URL fragments, trimmed saved `mapTo` URLs, and blocked saving empty `videoMd5` keys.
- **Notices and logs:** Fixed typos and inconsistent error messages across user-facing notices and console logs.

[unreleased]: https://github.com/Remyex/marginnote-bridge/compare/1.0.1...HEAD
[1.0.1]: https://github.com/Remyex/marginnote-bridge/compare/1.0.0...1.0.1
[1.0.0]: https://github.com/Remyex/marginnote-bridge/releases/tag/1.0.0
