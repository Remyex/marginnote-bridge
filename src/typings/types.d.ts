import { TFile } from "obsidian";
import "obsidian";

declare module "obsidian" {
  interface MenuItem {
    iconEl: HTMLDivElement;
    setSubmenu?(): Menu;
  }
  interface Vault {
    getAvailablePathForAttachments(
      basename: string,
      ext: string,
      file: TFile | null,
    ): Promise<string | null>;
    getConfig(key: "useTab"): boolean;
    getConfig(key: "tabSize"): number;
    getConfig(key: string): unknown;
  }
  interface Menu {
    select(index: number): void;
  }
}
