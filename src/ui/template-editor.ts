import assertNever from "assert-never";
import { Setting, setTooltip } from "obsidian";

import t from "../lang/helper";
import { Templates, TplCfgTypes } from "../typings/tpl-cfg";

export interface PlaceholderSpec {
  token: string;
  hint: string;
}

export interface TemplateFieldMeta {
  name: string;
  desc: string;
  rows: number;
  placeholders: PlaceholderSpec[];
}

const NOTE_BODY_PLACEHOLDERS: PlaceholderSpec[] = [
  { token: "{{Title}}", hint: "Note title (before first semicolon)" },
  { token: "{{Aliases}}", hint: "Title aliases (after semicolons)" },
  { token: "{{Excerpt}}", hint: "Excerpt text and media" },
  { token: "{{Link}}", hint: "MarginNote link (also {{Link.Url}})" },
  { token: "{{> Comments}}", hint: "Render comments and merged notes" },
  { token: "{{> CmtBreak}}", hint: "Blank lines before comments" },
  {
    token: "{{#MergedNotes}}{{/MergedNotes}}",
    hint: "Iterate over metadata of each merged note (NoteId, DocTitle, DocMd5, Page, sameDoc, samePage, ...)",
  },
  { token: "{{Page}}", hint: "Page number or range (e.g. 1 or 26-30)" },
  { token: "{{StartPage}}", hint: "Starting page number" },
  { token: "{{EndPage}}", hint: "Ending page number" },
  { token: "{{Query}}", hint: "Source metadata (e.g. {{Query.Page}})" },
  {
    token: "{{#hasSource}}{{/hasSource}}",
    hint: "Section shown only when anchored to a PDF/video excerpt (negate with ^)",
  },
  { token: "{{DocTitle}}", hint: "Source document title" },
  { token: "{{FilePath}}", hint: "Source document file path" },
  { token: "{{DocMd5}}", hint: "Source document MD5 hash" },
  { token: "{{NoteId}}", hint: "Unique MarginNote card ID (UUID)" },
  {
    token: "{{OriginNoteId}}",
    hint: "Original source excerpt ID (when cloned/copied)",
  },
  { token: "{{RawTitle}}", hint: "Unmodified note title" },
  { token: "{{Created}}", hint: "Creation date" },
  { token: "{{Modified}}", hint: "Last modified date" },
];

const NOTE_COMMENT_PLACEHOLDERS: PlaceholderSpec[] = [
  { token: "{{.}}", hint: "Full comment content" },
  { token: "{{Text}}", hint: "Comment text" },
  { token: "{{Media}}", hint: "Comment image or drawing" },
  { token: "{{RefLink}}", hint: "Link referenced by a link comment" },
  {
    token: "{{^isLink}}{{/isLink}}",
    hint: "Skip marginnote4app:// link comments (use # to match only link comments)",
  },
  {
    token: "{{Link}}",
    hint: "Source merged card link (empty on a card's own comments)",
  },
];

const NOTE_MERGED_PLACEHOLDERS: PlaceholderSpec[] = [
  { token: "{{Excerpt}}", hint: "Merged note excerpt" },
  { token: "{{Link}}", hint: "MarginNote link (also {{Link.Url}})" },
  { token: "{{NoteId}}", hint: "Unique merged card ID (UUID)" },
];

const TOC_ITEM_PLACEHOLDERS: PlaceholderSpec[] = [
  { token: "{{Summary}}", hint: "Item summary (title, excerpt, or comments)" },
  { token: "{{Link}}", hint: "MarginNote link (also {{Link.Url}})" },
  { token: "{{Page}}", hint: "Page number or range (e.g. 1 or 26-30)" },
  { token: "{{StartPage}}", hint: "Starting page number" },
  { token: "{{EndPage}}", hint: "Ending page number" },
  { token: "{{Query}}", hint: "Source metadata (e.g. {{Query.Page}})" },
  { token: "{{DocTitle}}", hint: "Source document title" },
  { token: "{{FilePath}}", hint: "Source document file path" },
  { token: "{{DocMd5}}", hint: "Source document MD5 hash" },
  { token: "{{NoteId}}", hint: "Unique MarginNote card ID (UUID)" },
];

export const getTemplateFieldMeta = (
  type: TplCfgTypes,
  fieldKey: string,
): TemplateFieldMeta => {
  if (type === "note") {
    const key = fieldKey as keyof Templates<"note">;
    switch (key) {
      case "body":
        return {
          name: t("settings.tpl_cfg.templates_name.note_body"),
          desc: t("settings.tpl_cfg.templates_desc.note_body"),
          rows: 10,
          placeholders: NOTE_BODY_PLACEHOLDERS,
        };
      case "comment":
        return {
          name: t("settings.tpl_cfg.templates_name.note_comment"),
          desc: t("settings.tpl_cfg.templates_desc.note_comment"),
          rows: 5,
          placeholders: NOTE_COMMENT_PLACEHOLDERS,
        };
      case "cmt_linked":
        return {
          name: t("settings.tpl_cfg.templates_name.note_cmt_linked"),
          desc: t("settings.tpl_cfg.templates_desc.note_cmt_linked"),
          rows: 5,
          placeholders: NOTE_MERGED_PLACEHOLDERS,
        };
      default:
        return assertNever(key);
    }
  }
  const key = fieldKey as keyof Templates<"toc">;
  switch (key) {
    case "item":
      return {
        name: t("settings.tpl_cfg.templates_name.toc_item"),
        desc: t("settings.tpl_cfg.templates_desc.toc_item"),
        rows: 4,
        placeholders: TOC_ITEM_PLACEHOLDERS,
      };
    default:
      return assertNever(key);
  }
};

export interface TemplateEditorOptions {
  rows: number;
  placeholders: PlaceholderSpec[];
  getValue: () => string;
  onSave: (value: string) => void;
}

const insertAtCursor = (textarea: HTMLTextAreaElement, token: string): void => {
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? start;
  const next =
    textarea.value.slice(0, start) + token + textarea.value.slice(end);
  textarea.value = next;
  const caret = start + token.length;
  textarea.focus();
  textarea.setSelectionRange(caret, caret);
};

export const renderTemplateEditor = (
  setting: Setting,
  options: TemplateEditorOptions,
): (() => void) => {
  setting.setClass("mn-template-field");

  let textareaEl: HTMLTextAreaElement | null = null;
  let saveTimer: number | null = null;
  let pendingValue: string | null = null;

  const flushSave = () => {
    if (saveTimer !== null) {
      window.clearTimeout(saveTimer);
      saveTimer = null;
    }
    if (pendingValue !== null) {
      const valueToSave = pendingValue;
      pendingValue = null;
      options.onSave(valueToSave);
    }
  };

  const scheduleSave = (value: string) => {
    pendingValue = value;
    if (saveTimer !== null) {
      window.clearTimeout(saveTimer);
    }
    saveTimer = window.setTimeout(flushSave, 250);
  };

  setting.addTextArea((ta) => {
    textareaEl = ta.inputEl;
    ta.setValue(options.getValue());
    ta.inputEl.rows = options.rows;
    ta.inputEl.spellcheck = false;
    ta.inputEl.setAttr("autocomplete", "off");
    ta.inputEl.setAttr("autocorrect", "off");
    ta.inputEl.setAttr("autocapitalize", "off");
    ta.inputEl.addClass("mn-code-textarea");
    ta.onChange((value) => {
      scheduleSave(value);
    });
    ta.inputEl.addEventListener("blur", flushSave);
  });

  if (options.placeholders.length > 0) {
    const bar = setting.controlEl.createDiv({ cls: "mn-placeholder-bar" });
    const label = bar.createSpan({
      cls: "mn-placeholder-label",
      text: t("settings.tpl_cfg.placeholders_label"),
    });
    setTooltip(label, t("settings.tpl_cfg.placeholders_hint"));

    const list = bar.createDiv({ cls: "mn-placeholder-list" });
    for (const ph of options.placeholders) {
      const chip = list.createEl("button", {
        type: "button",
        cls: "mn-placeholder-chip",
        text: ph.token,
      });
      setTooltip(chip, ph.hint);
      chip.addEventListener("mousedown", (evt) => {
        evt.preventDefault();
      });
      chip.addEventListener("click", () => {
        if (!textareaEl) return;
        insertAtCursor(textareaEl, ph.token);
        pendingValue = textareaEl.value;
        flushSave();
      });
    }
  }

  return () => {
    flushSave();
  };
};
