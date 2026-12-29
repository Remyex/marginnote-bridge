import en from "./en";

const lookup = (key: string): string => {
  let current: unknown = en;
  for (const part of key.split(".")) {
    if (
      typeof current === "object" &&
      current !== null &&
      part in current
    ) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof current === "string" ? current : key;
};

const tImpl = (
  key: string,
  options?: Record<string, string>,
): string => {
  const template = lookup(key);
  if (!options) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(options, name)
      ? options[name] ?? match
      : match,
  );
};

const t = tImpl as TFunction;
export default t;

export type Dict = UnConst<typeof en>;
type DictConst = typeof en;

type UnConst<T extends object> = {
  [K in keyof T]: T[K] extends object ? UnConst<T[K]> : string;
};

// from https://stackoverflow.com/a/58308279

export type TFunction = <
  S extends string,
  ReturnRaw extends GetDictValue<S, DictConst>,
  Return extends ReturnRaw extends string ? ReturnRaw : "",
  I extends Record<Keys<Return>[number], string>,
  ReturnIP extends Interpolate<Return, I>,
>(
  p: DeepKeys<DictConst, S>,
  options?: I,
) => Interpolate<Return, I> extends never ? ReturnRaw : ReturnIP;

type GetDictValue<T extends string, O> = T extends `${infer A}.${infer B}`
  ? A extends keyof O
    ? GetDictValue<B, O[A]>
    : never
  : T extends keyof O
    ? O[T]
    : never;

// T is the dictionary, S is the next string part of the object property path
// If S does not match dict shape, return its next expected properties
type DeepKeys<T, S extends string> = T extends object
  ? S extends `${infer I1}.${infer I2}`
    ? I1 extends keyof T
      ? `${I1}.${DeepKeys<T[I1], I2>}`
      : keyof T & string
    : S extends keyof T
      ? `${S}`
      : keyof T & string
  : "";

// retrieves all variable placeholder names as tuple
type Keys<S extends string> = S extends ""
  ? []
  : S extends `${string}{{${infer B}}}${infer C}`
    ? [B, ...Keys<C>]
    : [];

// substitutes placeholder variables with input values
type Interpolate<
  S extends string,
  I extends Record<Keys<S>[number], string>,
> = S extends ""
  ? ""
  : S extends `${infer A}{{${infer B}}}${infer C}`
    ? `${A}${I[Extract<B, keyof I>]}${Interpolate<C, I>}`
    : S;
