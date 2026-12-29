const cleanText = (src: string) => {
  return src
    .trim() // remove leading and trailing whitespace
    .replace(/ {2,}/g, " ") // collapse multiple spaces
    .replace(/\B | \B/g, "") // remove non-word-boundary spaces (e.g. inside CJK text)
    .replace(/([A-Z])\s*-\s*(?=[A-Z])/gi, ""); // join hyphenated English words
};

const ExtractDef = (raw: string): string[] => {
  raw = cleanText(raw);
  raw = raw.replace(/[.?!+·"。，？！—“”:：；;'<>]/g, "");

  return raw
    .split(/[,、()（）/【】「」《》«»]+|或者?|[简又也]?称(之?为)?/g)
    .filter((e) => e);
};

import assertNever from "assert-never";
import { Editor, MarkdownFileInfo, MarkdownView } from "obsidian";

import { addToFrontmatter } from "../handlers/frontmatter";
import MNComp from "../main";

const SelToAilas =
  (plugin: MNComp) =>
  async (editor: Editor, view: MarkdownView | MarkdownFileInfo) => {
    const FromSelection = () => {
        const sel = editor.getSelection();
        return sel ? sel : null;
      },
      FromMN = async () => {
        const body = await plugin.inputListener.readFromInput();
        if (!body) return undefined;
        switch (body.type) {
          case "note":
            return body.data.excerptText;
          case "sel":
            return body.data.sel;
          case "toc":
            return body.data.excerptText || body.data.noteTitle;
          default:
            assertNever(body);
        }
      },
      FromClipboard = async () => {
        const text = await navigator.clipboard.readText();
        return text ? text : undefined;
      };
    const text = FromSelection() ?? (await FromMN()) ?? (await FromClipboard());
    if (!text) return;
    addToFrontmatter(
      "aliases",
      ExtractDef(text).filter((str) => str !== view.file?.basename),
      editor,
    );
    editor.replaceSelection("");
  };

export default SelToAilas;
