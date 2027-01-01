import { App, ButtonComponent, Modal, Notice } from "obsidian";

import t from "../lang/helper";

export default class PreviewModal extends Modal {
  constructor(
    app: App,
    private templateName: string,
    private rendered: string,
  ) {
    super(app);
  }

  onOpen(): void {
    this.setTitle(
      t("settings.tpl_cfg.modals.preview.title", {
        name: this.templateName,
      }),
    );
    this.modalEl.addClass("mn-preview-modal");

    const pre = this.contentEl.createEl("pre", { cls: "mn-preview-code" });
    pre.createEl("code", { text: this.rendered });

    const actions = this.contentEl.createDiv({ cls: "mn-preview-actions" });
    new ButtonComponent(actions)
      .setButtonText(t("settings.tpl_cfg.modals.preview.copy_btn"))
      .setCta()
      .onClick(async () => {
        try {
          await navigator.clipboard.writeText(this.rendered);
          new Notice(t("settings.tpl_cfg.modals.preview.copied"));
        } catch {
          new Notice(t("settings.tpl_cfg.modals.preview.copy_failed"));
        }
      });
    new ButtonComponent(actions)
      .setButtonText(t("settings.tpl_cfg.modals.close"))
      .onClick(() => this.close());
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
