import { App, ButtonComponent, Modal } from "obsidian";

import t from "../lang/helper";

export interface ConfirmModalOptions {
  title: string;
  message: string;
  confirmText: string;
  cancelText?: string;
  isWarning?: boolean;
  onConfirm: () => void | Promise<void>;
}

export default class ConfirmModal extends Modal {
  constructor(
    app: App,
    private options: ConfirmModalOptions,
  ) {
    super(app);
  }

  onOpen(): void {
    const { title, message, confirmText, cancelText, isWarning, onConfirm } =
      this.options;

    this.setTitle(title);
    this.modalEl.addClass("mn-confirm-modal");

    this.contentEl.createEl("p", {
      text: message,
      cls: "mn-modal-message",
    });

    const actions = this.contentEl.createDiv({ cls: "mn-modal-actions" });
    new ButtonComponent(actions)
      .setButtonText(cancelText ?? t("settings.tpl_cfg.modals.cancel"))
      .onClick(() => this.close());

    const confirmBtn = new ButtonComponent(actions)
      .setButtonText(confirmText)
      .onClick(async () => {
        this.close();
        await onConfirm();
      });

    if (isWarning) {
      confirmBtn.setDestructive().setCta();
    } else {
      confirmBtn.setCta();
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
