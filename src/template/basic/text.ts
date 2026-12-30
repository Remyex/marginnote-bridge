import { htmlToText } from "html-to-text";
import { htmlToMarkdown } from "obsidian";

import { convertHtmlToMarkdown } from "./cocoa-html";

export default class Text {
  constructor(
    public str: string,
    private html = false,
  ) {}
  static getInst(str: string | undefined, html = false): Text | undefined {
    return str ? new Text(str, html) : undefined;
  }

  get Plain(): Text {
    if (this.html) {
      return new Text(htmlToText(this.str, { wordwrap: false }), false);
    }
    return this;
  }
  get Full(): Text {
    if (this.html) {
      return new Text(convertHtmlToMarkdown(this.str, htmlToMarkdown), false);
    }
    return this;
  }
  toString() {
    if (this.html) return convertHtmlToMarkdown(this.str, htmlToMarkdown);
    return this.str;
  }
}
