import { App, ButtonComponent, Modal, Setting } from "obsidian";

import { DEFAULT_TPL_NAME } from "../settings";
import { TplCfgTypes } from "../typings/tpl-cfg";

const BUILTIN_SOURCE = "__builtin__";

export interface NewTemplateModalOptions {
  type: TplCfgTypes;
  existingNames: string[];
  duplicateFrom?: string;
  onSubmit: (name: string, sourceKey: string | null) => void | Promise<void>;
}

const getCopySuggestion = (base: string, existing: Set<string>): string => {
  const label = base === DEFAULT_TPL_NAME ? "Default" : base;
  const first = `${label} copy`;
  if (!existing.has(first)) return first;
  let idx = 2;
  while (existing.has(`${label} copy ${idx}`)) {
    idx++;
  }
  return `${label} copy ${idx}`;
};

export default class NewTemplateModal extends Modal {
  private nameValue = "";
  private sourceValue: string;
  private errorEl: HTMLElement | null = null;
  private submitBtn: ButtonComponent | null = null;
  private hasInteracted = false;

  constructor(
    app: App,
    private options: NewTemplateModalOptions,
  ) {
    super(app);
    const existing = new Set(options.existingNames);
    if (options.duplicateFrom) {
      this.nameValue = getCopySuggestion(options.duplicateFrom, existing);
      this.sourceValue = options.duplicateFrom;
    } else {
      this.sourceValue = existing.has(DEFAULT_TPL_NAME)
        ? DEFAULT_TPL_NAME
        : BUILTIN_SOURCE;
    }
  }

  private validate(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed) {
      return "Template name cannot be empty.";
    }
    if (
      trimmed.toLowerCase() === DEFAULT_TPL_NAME ||
      this.options.existingNames.includes(trimmed)
    ) {
      return "A template with this name already exists.";
    }
    return null;
  }

  private updateValidation(showEmptyError = false): boolean {
    const err = this.validate(this.nameValue);
    const visibleErr =
      err && (showEmptyError || this.hasInteracted || this.nameValue.length > 0)
        ? err
        : "";
    if (this.errorEl) {
      this.errorEl.setText(visibleErr);
      this.errorEl.toggleClass("is-visible", visibleErr.length > 0);
    }
    this.submitBtn?.setDisabled(err !== null);
    return err === null;
  }

  private async handleSubmit(): Promise<void> {
    if (!this.updateValidation(true)) return;
    const trimmed = this.nameValue.trim();
    const sourceKey =
      this.sourceValue === BUILTIN_SOURCE ? null : this.sourceValue;
    this.close();
    await this.options.onSubmit(trimmed, sourceKey);
  }

  onOpen(): void {
    const { type, existingNames, duplicateFrom } = this.options;
    const isDuplicate = Boolean(duplicateFrom);
    const typeLabel = type === "note" ? "note" : "table of contents";

    this.setTitle(
      isDuplicate
        ? `Duplicate ${typeLabel} template`
        : `New ${typeLabel} template`,
    );
    this.modalEl.addClass("mn-new-template-modal");

    let inputEl: HTMLInputElement | null = null;

    new Setting(this.contentEl)
      .setName("Template name")
      .setDesc("Unique name shown in menus and commands.")
      .addText((text) => {
        inputEl = text.inputEl;
        text
          .setPlaceholder(type === "note" ? "Callout" : "Compact")
          .setValue(this.nameValue)
          .onChange((val) => {
            this.hasInteracted = true;
            this.nameValue = val;
            this.updateValidation();
          });
        text.inputEl.addEventListener("keydown", (evt) => {
          if (evt.key === "Enter") {
            evt.preventDefault();
            void this.handleSubmit();
          }
        });
      });

    this.errorEl = this.contentEl.createDiv({ cls: "mn-field-error" });

    new Setting(this.contentEl)
      .setName("Start from")
      .setDesc("Copy initial template content and options from an existing template.")
      .addDropdown((dropdown) => {
        dropdown.addOption(BUILTIN_SOURCE, "Built-in default");
        for (const name of existingNames) {
          dropdown.addOption(
            name,
            name === DEFAULT_TPL_NAME ? "Default (current)" : name,
          );
        }
        dropdown.setValue(this.sourceValue);
        dropdown.onChange((val) => {
          this.sourceValue = val;
        });
      });

    const actions = this.contentEl.createDiv({ cls: "mn-modal-actions" });
    new ButtonComponent(actions)
      .setButtonText("Cancel")
      .onClick(() => this.close());

    this.submitBtn = new ButtonComponent(actions)
      .setButtonText(isDuplicate ? "Duplicate" : "Create")
      .setCta()
      .onClick(() => void this.handleSubmit());

    this.updateValidation();

    if (inputEl) {
      const target: HTMLInputElement = inputEl;
      window.setTimeout(() => {
        target.focus();
        if (isDuplicate) target.select();
      }, 0);
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
