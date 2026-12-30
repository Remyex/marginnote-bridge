import { ReturnBody_Toc, Toc } from "@aidenlx/obsidian-bridge";

import { AddForEachProp, getBookFromMap, getPageProps, toPage } from "../misc";
import MNComp from "../main";
import Link from "./basic/link";
import Query from "./basic/query";
import Template, { getViewKeys, PHValMap } from "./template";

type TocRec = PHValMap<
  | "FilePath"
  | "DocTitle"
  | "DocMd5"
  | "NoteId"
  | "Page"
  | "StartPage"
  | "EndPage"
> &
  AddForEachProp<{ Link: Link; Summary: TocItemSummary; Query: Query }>;

export const TocViewKeys = getViewKeys<keyof TocRec>({
  FilePath: null,
  DocTitle: null,
  DocMd5: null,
  NoteId: null,
  Page: null,
  StartPage: null,
  EndPage: null,
  Link: null,
  Summary: null,
  Query: null,
});

export default class TocTemplate extends Template<"toc"> {
  private get indent(): string {
    if (this.vault.getConfig("useTab")) return "\t";
    else return " ".repeat(this.vault.getConfig("tabSize"));
  }
  constructor(plugin: MNComp) {
    super(plugin, "toc");
  }
  prerender(body: ReturnBody_Toc, tplName: string): string {
    const { templates, indentChar } = this.getTplCfg(tplName),
      indent = indentChar === true ? this.indent : indentChar,
      { bookMap, data: toc } = body;

    try {
      const iterate = (toc: Toc, depth = 0): string => {
        const Page = toPage(toc),
          {
            noteId: id,
            noteTitle: Title,
            childNotes,
            excerptText: Excerpt,
            notesText: AllText,
            docMd5: DocMd5,
          } = toc,
          { docTitle: DocTitle, pathFile: FilePath } = getBookFromMap(
            DocMd5,
            bookMap,
          );
        const rendered = this.renderTemplate<TocRec>(templates.item, {
            DocMd5,
            DocTitle,
            FilePath,
            NoteId: id,
            ...getPageProps(toc),
            Link: Link.getInst({ id }),
            Summary: new TocItemSummary(Title, Excerpt, AllText),
            Query: new Query({ Page, DocMd5, DocTitle, FilePath }),
          }),
          lines = Array.isArray(childNotes)
            ? childNotes
                // .sort((a, b) =>
                //   comparator(
                //     TocItemSummary.getSummary(a),
                //     TocItemSummary.getSummary(b),
                //   ),
                // )
                .map((t) => iterate(t, depth + 1))
            : [];
        lines.unshift(indent.repeat(depth) + rendered);
        return lines.join("\n");
      };
      return iterate(toc);
    } catch (error) {
      throw this.RenderError(error, tplName);
    }
  }
  render(...args: Parameters<TocTemplate["prerender"]>): string {
    return this.prerender(...args);
  }
}

export class TocItemSummary {
  private _comments: string[];
  public get Comments(): string | undefined {
    return this._comments.length > 0 ? this._comments.join("; ") : undefined;
  }

  public Title: string | undefined;
  public Excerpt: string | undefined;
  constructor(
    title: string | undefined,
    excerpt: string | undefined,
    comments: string | undefined,
  ) {
    this.Title = title?.trim() || undefined;
    this.Excerpt = excerpt?.trim().replace(/\n+/g, " ") || undefined;
    this._comments = comments
      ? comments
          .trim()
          .split(/\n{2,}/g)
          .map((str) => str.replace(/\n/g, " ").trim())
          .filter((str) => str.length > 0)
      : [];
  }

  get AllText() {
    const texts = this.Excerpt
      ? [this.Excerpt].concat(this._comments)
      : this._comments;
    return texts.join("; ");
  }

  toString(): string {
    return this.Title || this.Excerpt || this.Comments || "";
  }
  static getSummary(toc: Toc) {
    return (
      toc.noteTitle?.trim() ||
      toc.excerptText?.trim() ||
      toc.notesText?.trim() ||
      ""
    );
  }
}
