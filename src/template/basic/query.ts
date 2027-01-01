import { AddForEachProp } from "../../misc";

const strictUriEncode = (str: string): string =>
  encodeURIComponent(str).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );

const stringifyQuery = (
  obj: Record<string, string | number[]>,
  encode: boolean,
): string => {
  const fmt = (v: string | number) =>
    encode ? strictUriEncode(String(v)) : String(v);
  const parts: string[] = [];
  for (const [key, val] of Object.entries(obj)) {
    if (Array.isArray(val)) {
      if (val.length === 0) continue;
      parts.push(`${fmt(key)}=${val.map(fmt).join(",")}`);
    } else {
      parts.push(`${fmt(key)}=${fmt(val)}`);
    }
  }
  return parts.join("&");
};

const QueryKeys = ["Page", "DocMd5", "DocTitle", "FilePath"] as const;
type QueryObjRaw = AddForEachProp<
  {
    Page: number[];
    DocMd5: string;
    DocTitle: string;
    FilePath: string;
  },
  undefined
>;
type QueryObj = Map<
  keyof QueryObjRaw,
  Exclude<QueryObjRaw[keyof QueryObjRaw], undefined>
>;
const CamelKeyToDash = (items: QueryObj) => {
  const entries = items.entries(),
    convertIterator: typeof entries = {
      next: () => {
        const result = entries.next();
        if (!result.done) {
          const [key, val] = result.value;
          const dashed = key.replace(
            /[A-Z]/g,
            (m, offset: number) => (offset === 0 ? "" : "-") + m.toLowerCase(),
          );
          return {
            done: false,
            value: [dashed, val] as [keyof QueryObjRaw, typeof val],
          };
        }
        return result;
      },
      [Symbol.iterator]: function () {
        return this;
      },
    };
  return Object.fromEntries(convertIterator);
};

export default class Query {
  constructor(
    private raw: QueryObjRaw,
    private readonly queryObj: QueryObj = new Map(),
    private readonly encode = false,
    private readonly filtered = false,
  ) {}

  private withField(key: keyof QueryObjRaw): Query {
    const next = new Map(this.queryObj);
    const rawVal = this.raw[key];
    if (rawVal) next.set(key, rawVal);
    return new Query(this.raw, next, this.encode, true);
  }

  get isEmpty(): boolean {
    for (const v of Object.values(this.raw)) {
      if (v !== undefined) return false;
    }
    return true;
  }

  get Encode(): Query {
    return new Query(this.raw, new Map(this.queryObj), true, this.filtered);
  }

  get Page(): Query {
    return this.withField("Page");
  }
  get DocMd5(): Query {
    return this.withField("DocMd5");
  }
  get DocTitle(): Query {
    return this.withField("DocTitle");
  }
  get FilePath(): Query {
    return this.withField("FilePath");
  }

  toString(): string {
    let target = this.queryObj;
    if (!this.filtered && target.size === 0) {
      target = new Map();
      for (const k of QueryKeys) {
        const rawVal = this.raw[k];
        if (rawVal) target.set(k, rawVal);
      }
    }
    return stringifyQuery(CamelKeyToDash(target), this.encode);
  }
}
