import assertNever from "assert-never";
import { Menu, Setting, setIcon, setTooltip } from "obsidian";

import t from "../lang/helper";
import { Templates, TplCfgTypes } from "../typings/tpl-cfg";
import {
  collectCatalogAliases,
  getCatalogForField,
  PlaceholderCatalog,
  PlaceholderGroup,
  PlaceholderSpec,
  PlaceholderSubItem,
} from "./placeholder-specs";

export interface TemplateFieldMeta {
  name: string;
  desc: string;
  rows: number;
  catalog: PlaceholderCatalog;
  aliases: string[];
}

export const getTemplateFieldMeta = (
  type: TplCfgTypes,
  fieldKey: string,
): TemplateFieldMeta => {
  const catalog = getCatalogForField(type, fieldKey);
  const aliases = collectCatalogAliases(catalog);

  if (type === "note") {
    const key = fieldKey as keyof Templates<"note">;
    switch (key) {
      case "body":
        return {
          name: t("settings.tpl_cfg.templates_name.note_body"),
          desc: t("settings.tpl_cfg.templates_desc.note_body"),
          rows: 10,
          catalog,
          aliases,
        };
      case "comment":
        return {
          name: t("settings.tpl_cfg.templates_name.note_comment"),
          desc: t("settings.tpl_cfg.templates_desc.note_comment"),
          rows: 5,
          catalog,
          aliases,
        };
      case "cmt_linked":
        return {
          name: t("settings.tpl_cfg.templates_name.note_cmt_linked"),
          desc: t("settings.tpl_cfg.templates_desc.note_cmt_linked"),
          rows: 5,
          catalog,
          aliases,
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
        catalog,
        aliases,
      };
    default:
      return assertNever(key);
  }
};

export interface TemplateEditorOptions {
  rows: number;
  catalog: PlaceholderCatalog;
  getValue: () => string;
  onSave: (value: string) => void;
}

interface SelectionRange {
  start: number;
  end: number;
}

const applyInsertion = (
  textarea: HTMLTextAreaElement,
  target: { insert?: string; wrap?: readonly [open: string, close: string] },
  savedRange?: SelectionRange,
): void => {
  const start = savedRange?.start ?? textarea.selectionStart ?? textarea.value.length;
  const end = savedRange?.end ?? textarea.selectionEnd ?? start;
  const selected = textarea.value.slice(start, end);

  if (target.wrap) {
    const [open, close] = target.wrap;
    const replacement = `${open}${selected}${close}`;
    textarea.value =
      textarea.value.slice(0, start) + replacement + textarea.value.slice(end);
    textarea.focus();
    if (selected.length > 0) {
      textarea.setSelectionRange(
        start + open.length,
        start + open.length + selected.length,
      );
    } else {
      const mid = start + open.length;
      textarea.setSelectionRange(mid, mid);
    }
    return;
  }

  const token = target.insert ?? "";
  textarea.value =
    textarea.value.slice(0, start) + token + textarea.value.slice(end);
  const caret = start + token.length;
  textarea.focus();
  textarea.setSelectionRange(caret, caret);
};

const showSubItemsMenu = (
  anchorEl: HTMLElement,
  subItems: PlaceholderSubItem[],
  onPick: (item: PlaceholderSubItem) => void,
): void => {
  const menu = new Menu();
  menu.setNoIcon();

  for (const sub of subItems) {
    menu.addItem((mi) => {
      mi.setTitle(
        createFragment((frag) => {
          const row = frag.createDiv({ cls: "mn-ph-menu-item" });
          row.createSpan({ cls: "mn-ph-menu-token", text: sub.label });
          row.createSpan({ cls: "mn-ph-menu-hint", text: sub.hint });
        }),
      );
      if (sub.section) mi.setSection(sub.section);
      mi.onClick(() => onPick(sub));
    });
  }

  const rect = anchorEl.getBoundingClientRect();
  menu.showAtPosition({ x: rect.left, y: rect.bottom + 4 });
};

const renderChip = (
  parent: HTMLElement,
  spec: PlaceholderSpec,
  getTextarea: () => HTMLTextAreaElement | null,
  commitValue: () => void,
): void => {
  const kind = spec.kind ?? "value";
  const hasMenu = Boolean(spec.children && spec.children.length > 0);
  const pill = parent.createDiv({
    cls: [
      "mn-ph-pill",
      `is-${kind}`,
      hasMenu ? "has-menu" : "",
    ].filter(Boolean),
  });

  const mainBtn = pill.createEl("button", {
    type: "button",
    cls: "mn-ph-btn",
    text: spec.label,
  });
  setTooltip(mainBtn, spec.hint, { placement: "top" });
  mainBtn.addEventListener("mousedown", (evt) => {
    evt.preventDefault();
  });
  mainBtn.addEventListener("click", () => {
    const ta = getTextarea();
    if (!ta) return;
    applyInsertion(ta, spec);
    commitValue();
  });

  if (hasMenu && spec.children) {
    const children = spec.children;
    const moreBtn = pill.createEl("button", {
      type: "button",
      cls: "mn-ph-more",
      attr: { "aria-label": `Options for ${spec.label}` },
    });
    setIcon(moreBtn, "chevron-down");
    setTooltip(moreBtn, spec.menuHint ?? "Show options", { placement: "top" });
    moreBtn.addEventListener("mousedown", (evt) => {
      evt.preventDefault();
    });
    moreBtn.addEventListener("click", () => {
      const ta = getTextarea();
      if (!ta) return;
      const savedRange: SelectionRange = {
        start: ta.selectionStart ?? ta.value.length,
        end: ta.selectionEnd ?? ta.value.length,
      };
      showSubItemsMenu(pill, children, (picked) => {
        applyInsertion(ta, picked, savedRange);
        commitValue();
      });
    });
  }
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

  const shell = setting.controlEl.createDiv({ cls: "mn-editor-shell" });

  setting.addTextArea((ta) => {
    textareaEl = ta.inputEl;
    shell.appendChild(ta.inputEl);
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

  const renderGroups = (
    container: HTMLElement,
    groups: PlaceholderGroup[],
    commitNow: () => void,
  ): void => {
    for (const group of groups) {
      const row = container.createDiv({ cls: "mn-ph-row" });
      row.createSpan({ cls: "mn-ph-group-label", text: group.label });
      const list = row.createDiv({ cls: "mn-ph-list" });
      for (const spec of group.items) {
        renderChip(list, spec, () => textareaEl, commitNow);
      }
    }
  };

  if (options.catalog.groups.length > 0 || options.catalog.scoped) {
    const commitNow = () => {
      if (!textareaEl) return;
      pendingValue = textareaEl.value;
      flushSave();
    };

    const toolbar = shell.createDiv({ cls: "mn-ph-toolbar" });
    renderGroups(toolbar, options.catalog.groups, commitNow);

    const scoped = options.catalog.scoped;
    if (scoped) {
      const drawer = toolbar.createDiv({ cls: "mn-ph-scoped" });
      const header = drawer.createDiv({ cls: "mn-ph-scoped-header" });
      const toggleBtn = header.createEl("button", {
        type: "button",
        cls: "mn-ph-scoped-toggle",
      });
      const chevronEl = toggleBtn.createSpan({ cls: "mn-ph-scoped-chevron" });
      setIcon(chevronEl, "chevron-right");
      toggleBtn.createSpan({
        cls: "mn-ph-scoped-title",
        text: scoped.label,
      });
      setTooltip(toggleBtn, scoped.hint, { placement: "top" });

      const initialOpen = options.getValue().includes(scoped.matchToken);
      const setOpen = (open: boolean) => {
        drawer.toggleClass("is-open", open);
        toggleBtn.setAttr("aria-expanded", String(open));
      };
      setOpen(initialOpen);

      const quickList = header.createDiv({ cls: "mn-ph-list" });
      for (const item of scoped.headerItems) {
        renderChip(quickList, item, () => textareaEl, () => {
          commitNow();
          setOpen(true);
        });
      }

      const body = drawer.createDiv({ cls: "mn-ph-scoped-body" });
      renderGroups(body, scoped.groups, commitNow);

      toggleBtn.addEventListener("mousedown", (evt) => {
        evt.preventDefault();
      });
      toggleBtn.addEventListener("click", () => {
        setOpen(!drawer.hasClass("is-open"));
      });
    }
  }

  return () => {
    flushSave();
  };
};
