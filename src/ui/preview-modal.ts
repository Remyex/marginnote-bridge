import { App, ButtonComponent, Modal, Notice } from "obsidian";

export default class PreviewModal extends Modal {
  constructor(
    app: App,
    private templateName: string,
    private rendered: string,
  ) {
    super(app);
  }

  onOpen(): void {
    this.setTitle(`Preview: ${this.templateName}`);
    this.modalEl.addClass("mn-preview-modal");

    const pre = this.contentEl.createEl("pre", { cls: "mn-preview-code" });
    pre.createEl("code", { text: this.rendered });

    const actions = this.contentEl.createDiv({ cls: "mn-preview-actions" });
    new ButtonComponent(actions)
      .setButtonText("Copy output")
      .setCta()
      .onClick(async () => {
        try {
          await navigator.clipboard.writeText(this.rendered);
          new Notice("Copied rendered preview to clipboard.");
        } catch {
          new Notice("Failed to copy preview to clipboard.");
        }
      });
    new ButtonComponent(actions)
      .setButtonText("Close")
      .onClick(() => this.close());
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
