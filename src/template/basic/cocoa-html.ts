interface TextStyleFlags {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  color: string | undefined;
  backgroundColor: string | undefined;
}

const emptyStyle = (): TextStyleFlags => ({
  bold: false,
  italic: false,
  underline: false,
  strikethrough: false,
  color: undefined,
  backgroundColor: undefined,
});

const IGNORE_KEYWORDS = new Set([
  "none",
  "normal",
  "transparent",
  "inherit",
  "initial",
  "unset",
]);

const DEFAULT_FG_COLORS = new Set([
  "#000",
  "#000000",
  "black",
  "rgb(0,0,0)",
  "rgba(0,0,0,1)",
]);

const normalizeCssValue = (raw: string): string =>
  raw.trim().replace(/\s*!important\s*$/i, "");

const normalizeColorCompare = (val: string): string =>
  val.toLowerCase().replace(/\s+/g, "");

const sanitizeAttrValue = (val: string): string =>
  val.replace(/["<>]/g, "").trim();

const applyDeclarations = (
  target: TextStyleFlags,
  declarationBlock: string,
): void => {
  for (const part of declarationBlock.split(";")) {
    const colon = part.indexOf(":");
    if (colon === -1) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    const rawVal = normalizeCssValue(part.slice(colon + 1));
    if (!rawVal) continue;
    const lowerVal = rawVal.toLowerCase();

    if (prop === "font-weight") {
      if (lowerVal === "bold" || lowerVal === "bolder") {
        target.bold = true;
      } else if (lowerVal === "normal" || lowerVal === "lighter") {
        target.bold = false;
      } else {
        const num = Number.parseInt(lowerVal, 10);
        if (Number.isFinite(num)) target.bold = num >= 600;
      }
    } else if (prop === "font-style") {
      target.italic = lowerVal === "italic" || lowerVal === "oblique";
    } else if (
      prop === "text-decoration" ||
      prop === "text-decoration-line"
    ) {
      if (lowerVal.includes("underline")) target.underline = true;
      if (lowerVal.includes("line-through")) target.strikethrough = true;
      if (lowerVal === "none") {
        target.underline = false;
        target.strikethrough = false;
      }
    } else if (prop === "color") {
      target.color = IGNORE_KEYWORDS.has(lowerVal)
        ? undefined
        : sanitizeAttrValue(rawVal);
    } else if (prop === "background-color") {
      target.backgroundColor = IGNORE_KEYWORDS.has(lowerVal)
        ? undefined
        : sanitizeAttrValue(rawVal);
    }
  }
};

const mergeStyles = (
  base: TextStyleFlags | undefined,
  override: TextStyleFlags,
): TextStyleFlags => ({
  bold: override.bold || Boolean(base?.bold),
  italic: override.italic || Boolean(base?.italic),
  underline: override.underline || Boolean(base?.underline),
  strikethrough: override.strikethrough || Boolean(base?.strikethrough),
  color: override.color ?? base?.color,
  backgroundColor: override.backgroundColor ?? base?.backgroundColor,
});

const parseStyleRules = (
  styleElements: ArrayLike<Element>,
): Array<{ selector: string; style: TextStyleFlags }> => {
  const rules: Array<{ selector: string; style: TextStyleFlags }> = [];
  const ruleRegex = /([^{}]+)\{([^{}]*)\}/g;

  for (let i = 0; i < styleElements.length; i++) {
    const cssText = (styleElements[i]?.textContent ?? "").replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    let match: RegExpExecArray | null;
    while ((match = ruleRegex.exec(cssText)) !== null) {
      const selectorGroup = match[1]?.trim() ?? "";
      const decls = match[2] ?? "";
      if (!selectorGroup || selectorGroup.startsWith("@")) continue;

      const style = emptyStyle();
      applyDeclarations(style, decls);
      for (const selector of selectorGroup.split(",")) {
        const trimmed = selector.trim();
        if (trimmed) rules.push({ selector: trimmed, style });
      }
    }
  }
  return rules;
};

const makeTokenPrefix = (html: string): string => {
  let prefix = "ZZMN";
  while (html.includes(prefix)) {
    prefix += "X";
  }
  return prefix;
};

const hoistEdgeWhitespace = (
  doc: Document,
  el: Element,
): { hasContent: boolean } => {
  const first = el.firstChild;
  const last = el.lastChild;
  if (!first || !last) return { hasContent: false };

  let leading = "";
  let trailing = "";

  if (first.nodeType === 3 && first.nodeValue) {
    const m = /^(\s+)/.exec(first.nodeValue);
    if (m?.[1]) {
      leading = m[1];
      first.nodeValue = first.nodeValue.slice(leading.length);
    }
  }
  if (last.nodeType === 3 && last.nodeValue) {
    const m = /(\s+)$/.exec(last.nodeValue);
    if (m?.[1]) {
      trailing = m[1];
      last.nodeValue = last.nodeValue.slice(0, -trailing.length);
    }
  }

  if (leading) el.parentNode?.insertBefore(doc.createTextNode(leading), el);
  if (trailing)
    el.parentNode?.insertBefore(doc.createTextNode(trailing), el.nextSibling);

  return {
    hasContent: (el.textContent ?? "").length > 0 || el.children.length > 0,
  };
};

const wrapTrimmedContent = (
  doc: Document,
  el: Element,
  openStr: string,
  closeStr: string,
): void => {
  if (!hoistEdgeWhitespace(doc, el).hasContent) return;
  el.insertBefore(doc.createTextNode(openStr), el.firstChild);
  el.appendChild(doc.createTextNode(closeStr));
};

/**
 * Inlines supported styles from macOS Cocoa `<style>` blocks before running
 * `htmlToMarkdown`, preserving bold, italic, underline, strikethrough, and
 * non-default text/background colors via safe placeholders.
 */
export const convertHtmlToMarkdown = (
  html: string,
  toMarkdown: (input: string) => string,
): string => {
  if (!/<style[\s>]/i.test(html) || typeof DOMParser === "undefined") {
    return toMarkdown(html);
  }

  const doc = new DOMParser().parseFromString(html, "text/html");
  const rules = parseStyleRules(doc.querySelectorAll("style"));
  const elementStyles = new Map<Element, TextStyleFlags>();

  for (const { selector, style } of rules) {
    let matches: NodeListOf<Element>;
    try {
      matches = doc.body.querySelectorAll(selector);
    } catch {
      continue;
    }
    for (let i = 0; i < matches.length; i++) {
      const el = matches[i];
      if (!el) continue;
      elementStyles.set(el, mergeStyles(elementStyles.get(el), style));
    }
  }

  const inlineStyled = doc.body.querySelectorAll("[style]");
  for (let i = 0; i < inlineStyled.length; i++) {
    const el = inlineStyled[i];
    if (!el) continue;
    const inlineStyle = emptyStyle();
    applyDeclarations(inlineStyle, el.getAttribute("style") ?? "");
    elementStyles.set(el, mergeStyles(elementStyles.get(el), inlineStyle));
  }

  const prefix = makeTokenPrefix(html);
  const tokens: Array<[open: string, close: string]> = [];
  const registerToken = (open: string, close: string): [string, string] => {
    const idx = tokens.length;
    tokens.push([open, close]);
    return [`${prefix}O${idx}Z`, `${prefix}C${idx}Z`];
  };

  // Walk in reverse DOM order so nested wrappers stay balanced.
  const allEls = doc.body.querySelectorAll("*");
  for (let i = allEls.length - 1; i >= 0; i--) {
    const el = allEls[i];
    if (!el) continue;
    const style = elementStyles.get(el);
    if (!style) continue;
    if (!el.textContent?.trim() && el.children.length === 0) continue;

    if (style.bold) {
      const [open, close] = registerToken("**", "**");
      wrapTrimmedContent(doc, el, open, close);
    }
    if (style.italic) {
      const [open, close] = registerToken("*", "*");
      wrapTrimmedContent(doc, el, open, close);
    }

    if (style.strikethrough) {
      const [open, close] = registerToken("~~", "~~");
      wrapTrimmedContent(doc, el, open, close);
    }
    if (style.underline) {
      const [open, close] = registerToken("<u>", "</u>");
      wrapTrimmedContent(doc, el, open, close);
    }

    const colorParts: string[] = [];
    const hasBg = Boolean(style.backgroundColor);
    if (
      style.color &&
      (hasBg || !DEFAULT_FG_COLORS.has(normalizeColorCompare(style.color)))
    ) {
      colorParts.push(`color: ${style.color}`);
    }
    if (style.backgroundColor) {
      colorParts.push(`background-color: ${style.backgroundColor}`);
    }
    if (colorParts.length > 0) {
      const [open, close] = registerToken(
        `<span style="${colorParts.join("; ")}">`,
        "</span>",
      );
      wrapTrimmedContent(doc, el, open, close);
    }
  }

  let md = toMarkdown(doc.body.innerHTML);
  if (tokens.length > 0) {
    const restoreRegex = new RegExp(`${prefix}([OC])(\\d+)Z`, "g");
    md = md.replace(restoreRegex, (_match, kind: string, idxStr: string) => {
      const pair = tokens[Number(idxStr)];
      if (!pair) return _match;
      return kind === "O" ? pair[0] : pair[1];
    });
  }
  return md;
};
