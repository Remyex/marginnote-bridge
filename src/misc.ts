import { Book } from "@aidenlx/obsidian-bridge";

export const OBBRIDGE_MIN_VERSION = "3.0.4".replace(/\.\d+$/, ".x");

export type AddForEachProp<T, A = undefined> = {
  [K in keyof T]: T[K] | A;
};

const isPosInteger = (num: unknown): num is number =>
  Number.isInteger(num) && (num as number) > 0;
/** page info from mn data to page tuple */
export const toPage = (
  toc: Partial<Record<"startPage" | "endPage", number>>,
): [start: number, end: number] | undefined => {
  const { startPage: start, endPage: end } = toc;
  if (isPosInteger(start) && isPosInteger(end)) return [start, end];

  const toExport = start ? start : end;
  if (isPosInteger(toExport)) return [toExport, toExport];
  else return undefined;
};

export const getPageProps = (
  toc: Partial<Record<"startPage" | "endPage", number>>,
): {
  Page: string | undefined;
  StartPage: string | undefined;
  EndPage: string | undefined;
} => {
  const page = toPage(toc);
  if (!page) {
    return { Page: undefined, StartPage: undefined, EndPage: undefined };
  }
  const [start, end] = page;
  return {
    Page: start === end ? `${start}` : `${start}-${end}`,
    StartPage: `${start}`,
    EndPage: `${end}`,
  };
};

export const getBookFromMap = (
  md5: string | undefined,
  map: Record<string, Book> | undefined,
): Partial<Book> => (md5 && map?.[md5]) || {};

export const getShortNoteId = (
  noteId: string | undefined,
): string | undefined => {
  const trimmed = noteId?.trim();
  if (!trimmed) return undefined;
  const lastHyphen = trimmed.lastIndexOf("-");
  return lastHyphen >= 0 && lastHyphen < trimmed.length - 1
    ? trimmed.slice(lastHyphen + 1)
    : trimmed;
};
