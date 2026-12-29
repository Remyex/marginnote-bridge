import matter from "gray-matter";
import { Editor, EditorRange } from "obsidian";

import { FindLine, InsertTo } from "../cm-tools";

export const getFrontmatterRange = (cm: Editor): EditorRange | null => {
  if (cm.getLine(0) !== "---") return null;
  else {
    let endLineNum;
    if ((endLineNum = FindLine(cm, /^---$/, 1)) !== -1) {
      return {
        from: { line: 0, ch: 0 },
        to: { line: endLineNum, ch: Infinity },
      };
    } else return null;
  }
};

type keyValue = {
  [key: string]: any;
};
export const addToFrontmatter = (
  entry: string,
  items: keyValue | string[],
  cm: Editor,
) => {
  const fmRange = getFrontmatterRange(cm);
  const render = (fmObj: { [k: string]: any }) =>
    // @ts-ignore
    matter.stringify("", fmObj, { flowLevel: 3 }).replace(/^\s+|\s+$/g, "");

  if (fmRange) {
    const { from, to } = fmRange;
    const fmObj = matter(cm.getRange(from, to)).data as Record<string, unknown>;
    const existing = fmObj[entry];
    if (existing) {
      if (Array.isArray(existing) && Array.isArray(items)) {
        const merged = [...(existing as string[]), ...items];
        fmObj[entry] = [...new Set(merged)]; // deduplicate
      } else if (
        typeof existing === "object" &&
        !Array.isArray(existing) &&
        !Array.isArray(items)
      ) {
        fmObj[entry] = { ...(existing as Record<string, unknown>), ...items };
      } else {
        fmObj[entry] = items;
      }
    } else {
      fmObj[entry] = items;
    }
    cm.replaceRange(render(fmObj), from, to);
  } else {
    InsertTo(render({ [entry]: items }) + "\n", cm, 0, 0);
  }
};
