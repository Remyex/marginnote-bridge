import { htmlToText } from "html-to-text";
import { htmlToMarkdown } from "obsidian";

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
      this.str = htmlToText(this.str);
      this.html = false;
    }
    return this;
  }
  get Full(): Text {
    if (this.html) {
      this.str = htmlToMarkdown(this.str);
      this.html = false;
    }
    return this;
  }
  toString() {
    if (this.html) return htmlToMarkdown(this.str);
    return this.str;
  }
}
