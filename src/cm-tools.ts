import equal from "fast-deep-equal/es6";
import { Editor, EditorPosition } from "obsidian";

export const InsertTo = (
  ...args:
    | [str: string, cm: Editor, pos: EditorPosition]
    | [str: string, cm: Editor, line: number, ch: number]
): void => {
  const [str, cm, posOrLine, ch] = args;
  let pos: EditorPosition;

  if (Number.isInteger(posOrLine) && (Number.isInteger(ch) || ch === Infinity))
    pos = { line: posOrLine as number, ch: ch as number };
  else if (isPos(posOrLine)) pos = posOrLine;
  else {
    console.error("posOrLine %o, ch %o", posOrLine, ch);
    throw new TypeError("Invalid Params");
  }

  cm.replaceRange(str, pos, pos);
};

const isPos = (obj: unknown): obj is EditorPosition => {
  if (typeof obj === "object" && obj !== null) {
    const { line, ch } = obj as EditorPosition;
    return Number.isInteger(line) && (Number.isInteger(ch) || ch === Infinity);
  }
  return false;
};

export const InsertToCursor = (str: string, cm: Editor, reset = false) => {
  const cursor = cm.getCursor();
  InsertTo(str, cm, cursor);
  if (reset) {
    cm.setCursor(cursor);
  } else if (equal(cm.getCursor(), cursor)) {
    // patch cm6
    const offsetBefore = cm.posToOffset(cursor);
    const posNow = cm.offsetToPos(offsetBefore + str.length);
    cm.setCursor(posNow);
  }
};
