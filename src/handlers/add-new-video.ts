import { FuzzyMatch, FuzzySuggestModal, Notice, TFile } from "obsidian";
import Url from "url-parse";

import MNComp from "../main";

const exts = ["mp4", "ogv", "webm"],
  protocols = ["http:", "https:", "file:"],
  isUrl = (str: string) => {
    const trimmed = str.trim();
    if (!trimmed) return false;
    const url = new Url(trimmed, {});
    if (!protocols.includes(url.protocol)) return false;
    if (url.protocol === "file:") return url.pathname.length > 1;
    return Boolean(url.hostname);
  };
type promiseVal = string | TFile | null;

export default class AddNewVideo extends FuzzySuggestModal<TFile> {
  private get videoMap() {
    return this.plugin.settings.videoMap;
  }
  private get vault() {
    return this.plugin.app.vault;
  }
  public async getLink(): Promise<string | TFile | null> {
    if (!this.md5) return null;
    const val = this.videoMap.get(this.md5);
    if (val) {
      let file;
      const trimmedMapTo = val.mapTo.trim();
      if (isUrl(trimmedMapTo)) return trimmedMapTo;
      else if (
        (file = this.vault.getAbstractFileByPath(val.mapTo)) &&
        file instanceof TFile &&
        exts.includes(file.extension)
      )
        return file;
      else {
        new Notice(
          `Invalid path "${val.mapTo}" for video ${val.srcName}. Go to settings to fix the video mapping.`,
        );
        return null;
      }
    } else
      return this.openWithResult().then(async (val) => {
        // save to videoMap
        if (val) {
          this.videoMap.set(this.md5, {
            srcName: this.srcName,
            mapTo: typeof val === "string" ? val : val.path,
          });
          await this.plugin.saveSettings();
        }
        return val;
      });
  }
  emptyStateText =
    "The imported video note from MarginNote 4 has not been mapped to obsidian, Enter the designated file name / URL to continue";

  resolve: ((value: promiseVal | PromiseLike<promiseVal>) => void) | null =
    null;
  openWithResult(): Promise<promiseVal> {
    super.open();
    return new Promise((resolve) => {
      this.resolve = resolve;
    });
  }
  selectSuggestion(
    value: FuzzyMatch<TFile> | null,
    evt: MouseEvent | KeyboardEvent,
  ): void {
    if (this.resolve) {
      const trimmed = this.inputEl.value.trim();
      this.resolve(value?.item ?? (isUrl(trimmed) ? trimmed : null));
    }
    if (value) super.selectSuggestion(value, evt);
    else this.close();
  }
  onClose() {
    if (this.resolve) this.resolve(null);
  }
  constructor(
    private plugin: MNComp,
    private srcName: string,
    private md5: string,
  ) {
    super(plugin.app);
    this.setPlaceholder(`Select File/Enter URL designated to ${srcName}`);
    this.setInstructions([
      {
        command: "↑↓",
        purpose: "Navigate",
      },
      {
        command: "↵",
        purpose: "Map to selected file/url",
      },
      {
        command: "esc",
        purpose: "Skip",
      },
    ]);
  }
  getItems(): TFile[] {
    return this.app.vault.getFiles().filter((f) => exts.includes(f.extension));
  }
  getItemText(item: TFile): string {
    return item.name;
  }
  onChooseItem(item: TFile | null, evt: MouseEvent | KeyboardEvent): void {
    // console.log(item ?? this.inputEl.value, evt);
  }
  onChooseSuggestion(
    value: FuzzyMatch<TFile> | null,
    evt: MouseEvent | KeyboardEvent,
  ) {
    this.onChooseItem(value?.item ?? null, evt);
  }
  renderSuggestion(item: FuzzyMatch<TFile> | null, el: HTMLElement) {
    if (item) super.renderSuggestion(item, el);
    else if (isUrl(this.inputEl.value)) {
      el.setText(this.inputEl.value.trim());
      el.createEl("kbd", {
        cls: "suggestion-hotkey",
        text: "Enter to use URL",
      });
      el.createSpan({
        cls: "suggestion-flair",
        prepend: !0,
      });
    }
  }
  onNoSuggestion() {
    const chooser = (
      this as unknown as {
        chooser?: {
          setSuggestions: (items: (FuzzyMatch<TFile> | null)[]) => void;
          addMessage: (msg: string) => void;
        };
      }
    ).chooser;
    if (isUrl(this.inputEl.value)) {
      chooser?.setSuggestions([null]);
      chooser?.addMessage(this.emptyStateText);
    } else {
      chooser?.setSuggestions([]);
      chooser?.addMessage(
        this.inputEl.value.trim()
          ? "No matching video file or valid URL found."
          : this.emptyStateText,
      );
    }
  }
}
