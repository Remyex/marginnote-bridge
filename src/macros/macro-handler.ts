import { MarkdownView, ObsidianProtocolData } from "obsidian";

import MNComp from "../main";
import SelToAilas from "./autodef";

export function MacroHandler(this: MNComp, params: ObsidianProtocolData): void {
  const macroName = params.macro;
  if (!macroName)
    throw new TypeError("Params without macro field is passed to MacroHandler");

  switch (macroName) {
    case "autodef": {
      const mdView = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (mdView) void SelToAilas(this)(mdView.editor, mdView);
      break;
    }
    default:
      console.error("unsupported macro");
      break;
  }
}

export function registerMacroCmd(this: MNComp) {
  // register macros
  this.addCommand({
    id: "autodef",
    name: "AutoDef",
    editorCallback: (editor, view) => {
      void SelToAilas(this)(editor, view);
    },
  });
}
