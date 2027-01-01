import { App, ButtonComponent, Modal, Setting } from "obsidian";

import t from "../lang/helper";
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
  const label =
    base === DEFAULT_TPL_NAME ? t("settings.tpl_cfg.default_name") : base;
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
      return t("settings.tpl_cfg.errors.empty_name");
    }
    if (trimmed.toLowerCase() === DEFAULT_TPL_NAME) {
      return t("settings.tpl_cfg.errors.reserved_name");
    }
    if (this.options.existingNames.includes(trimmed)) {
      return t("settings.tpl_cfg.errors.duplicate_name");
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
    const typeLabel = t(`notice.data_type.${type}`);

    this.setTitle(
      t(
        isDuplicate
          ? "settings.tpl_cfg.modals.new_template.title_duplicate"
          : "settings.tpl_cfg.modals.new_template.title_new",
        { type: typeLabel },
      ),
    );
    this.modalEl.addClass("mn-new-template-modal");

    let inputEl: HTMLInputElement | null = null;

    new Setting(this.contentEl)
      .setName(t("settings.tpl_cfg.modals.new_template.name_label"))
      .setDesc(t("settings.tpl_cfg.modals.new_template.name_desc"))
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
      .setName(t("settings.tpl_cfg.modals.new_template.source_label"))
      .setDesc(t("settings.tpl_cfg.modals.new_template.source_desc"))
      .addDropdown((dropdown) => {
        dropdown.addOption(
          BUILTIN_SOURCE,
          t("settings.tpl_cfg.modals.new_template.builtin_default"),
        );
        for (const name of existingNames) {
          dropdown.addOption(
            name,
            name === DEFAULT_TPL_NAME
              ? t("settings.tpl_cfg.modals.new_template.current_default")
              : name,
          );
        }
        dropdown.setValue(this.sourceValue);
        dropdown.onChange((val) => {
          this.sourceValue = val;
        });
      });

    const actions = this.contentEl.createDiv({ cls: "mn-modal-actions" });
    new ButtonComponent(actions)
      .setButtonText(t("settings.tpl_cfg.modals.cancel"))
      .onClick(() => this.close());

    this.submitBtn = new ButtonComponent(actions)
      .setButtonText(
        t(
          isDuplicate
            ? "settings.tpl_cfg.modals.new_template.duplicate"
            : "settings.tpl_cfg.modals.new_template.create",
        ),
      )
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
