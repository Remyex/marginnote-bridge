import { Book } from "@aidenlx/obsidian-bridge";

export const OBBRIDGE_MIN_VERSION = "3.0.4".replace(/\.\d+$/, ".x");

export type AddForEachProp<T, A = undefined> = {
  [K in keyof T]: T[K] | A;
};

type NonTypePropNames<T, Target> = {
  [K in NonNullable<keyof T>]: T[K] extends Target ? never : K;
}[NonNullable<keyof T>];
export type NonTypeProps<T, Target> = Pick<T, NonTypePropNames<T, Target>>;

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

export const getBookFromMap = (
  md5: string | undefined,
  map: Record<string, Book> | undefined,
): Partial<Book> => (md5 && map?.[md5]) || {};
