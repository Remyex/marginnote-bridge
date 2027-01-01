import { Book, Note, ReturnBody_Note } from "@aidenlx/obsidian-bridge";
import {
  excerptPic,
  excerptPic_video,
  linkComment_pic,
  noteComment,
} from "@alx-plugins/marginnote";
import { TFile } from "obsidian";

import {
  AddForEachProp,
  getBookFromMap,
  getPageProps,
  getShortNoteId,
  toPage,
} from "../misc";
import MNComp from "../main";
import Comment from "./basic/comment";
import Excerpt from "./basic/excerpt";
import Link from "./basic/link";
import Query from "./basic/query";
import {
  getExcerptMediaPlaceholder,
  getMediaPlaceholder,
  importNoteAttachments,
  MISSING_IMAGE_PLACEHOLDER,
} from "./media";
import Template, { PHValMap } from "./template";

type Partials = Record<"Comments" | "CmtBreak", string>;

type NoteMeta = PHValMap<
  | "Created"
  | "Modified"
  | "FilePath"
  | "DocTitle"
  | "DocMd5"
  | "NoteId"
  | "ShortNoteId"
  | "OriginNoteId"
  | "Page"
  | "StartPage"
  | "EndPage"
> &
  AddForEachProp<{
    RawTitle: string;
    Title: string;
    Aliases: string;
    Link: Link;
    Query: Query;
  }> & {
    hasSource: boolean;
  };

type MergedNoteMeta = NoteMeta & {
  sameDoc: boolean;
  samePage: boolean;
};

/**
 * for comments, use {{> Comments}}; for excerpt, use {{> Excerpt}}; for title with heading level, use {{Title.1}}
 */
type BodyRec = NoteMeta &
  AddForEachProp<{
    Excerpt: Excerpt;
    Comments: CommentRec[];
    MergedNotes: MergedNoteMeta[];
  }>;

type CommentRec =
  | Comment
  | {
      Excerpt: Excerpt | undefined;
      Link: Link | undefined;
      NoteId: string | undefined;
      ShortNoteId: string | undefined;
      hasSource: boolean;
    };

export default class NoteTemplate extends Template<"note"> {
  constructor(plugin: MNComp) {
    super(plugin, "note");
  }
  private getExcerpt(
    excerpt: {
      textBak?: string | undefined;
      picBak?: excerptPic | excerptPic_video | undefined;
      note: Note | undefined;
    },
    mediaMap: Record<string, string>,
  ): Excerpt {
    const { textBak, picBak } = excerpt,
      {
        startPos,
        endPos,
        textFirst,
        excerptPic: pic,
        excerptText: text,
      } = excerpt.note ?? {};
    const picPH = getExcerptMediaPlaceholder(pic ?? picBak, mediaMap, [
      startPos,
      endPos,
    ]);
    return new Excerpt(
      textFirst ?? false,
      this.getText(text || textBak),
      picPH,
      picPH === MISSING_IMAGE_PLACEHOLDER,
    );
  }
  private getComments(body: ReturnBody_Note): CommentRec[] | undefined {
    const { mediaMap, linkedNotes } = body;
    const rawComments = body.data.comments as noteComment[] | undefined;
    if (!rawComments || !Array.isArray(rawComments) || rawComments.length === 0)
      return undefined;
    const result: CommentRec[] = [];
    for (const c of rawComments) {
      switch (c.type) {
        case "TextNote": // LinkedNote (mnUrl in c.text) or comment
          result.push(
            c.text?.startsWith("marginnote4app")
              ? new Comment(Link.getInst(c.text), c.noteid)
              : new Comment(this.getText(c.text), c.noteid),
          );
          break;
        case "HtmlNote": // if with noteid: from merged note
          result.push(
            new Comment(
              c.html ? this.getText(c.html, true) : this.getText(c.text),
              c.noteid,
            ),
          );
          break;
        case "PaintNote": {
          let placeholder: string | undefined = undefined;
          if (c.paint) {
            placeholder = mediaMap[c.paint]
              ? getMediaPlaceholder("pic", c.paint)
              : MISSING_IMAGE_PLACEHOLDER;
          } else if (c.strokes) {
            placeholder = "%% Some handwriting %%";
          }

          result.push(new Comment(placeholder, c.noteid));
          break;
        }
        case "LinkNote": {
          // Merged Note
          const linkedNote = linkedNotes?.[c.noteid];
          if (!linkedNote) {
            console.warn(
              "Merged note %s missing from linkedNotes; using fallback fields.",
              c.noteid,
            );
          }

          result.push({
            Excerpt: this.getExcerpt(
              {
                note: linkedNote,
                picBak: (c as linkComment_pic).q_hpic,
                textBak: c.q_htext,
              },
              mediaMap,
            ),
            Link: Link.getInst({ id: c.noteid }),
            NoteId: c.noteid,
            ShortNoteId: getShortNoteId(c.noteid),
            hasSource: linkedNote ? hasExcerptSource(linkedNote) : false,
          });
          break;
        }
        default:
          console.warn(
            "Unknown MarginNote comment type, skipping:",
            (c as { type?: unknown })?.type,
            c,
          );
          break;
      }
    }
    return result.length > 0 ? result : undefined;
  }
  private getNoteMeta(
    note: Note | undefined,
    bookMap: Record<string, Book>,
    fallbackNoteId?: string,
  ): NoteMeta {
    const noteId = note?.noteId ?? fallbackNoteId;
    if (!note) {
      return {
        RawTitle: undefined,
        Title: undefined,
        Aliases: undefined,
        Created: undefined,
        Modified: undefined,
        Link: Link.getInst({ id: noteId }),
        FilePath: undefined,
        DocTitle: undefined,
        DocMd5: undefined,
        NoteId: noteId,
        ShortNoteId: getShortNoteId(noteId),
        OriginNoteId: undefined,
        Page: undefined,
        StartPage: undefined,
        EndPage: undefined,
        hasSource: false,
        Query: new Query({
          Page: undefined,
          DocMd5: undefined,
          DocTitle: undefined,
          FilePath: undefined,
        }),
      };
    }

    const Page = toPage(note),
      {
        noteTitle,
        createDate,
        modifiedDate,
        docMd5: DocMd5,
        originNoteId: OriginNoteId,
      } = note,
      { docTitle: DocTitle, pathFile: FilePath } = getBookFromMap(
        DocMd5,
        bookMap,
      );
    return {
      RawTitle: noteTitle,
      ...getTitleAliasesProps(noteTitle),
      Created: this.formatDate(createDate),
      Modified: this.formatDate(modifiedDate),
      Link: Link.getInst({ id: noteId }),
      FilePath,
      DocTitle,
      DocMd5,
      NoteId: noteId,
      ShortNoteId: getShortNoteId(noteId),
      OriginNoteId,
      ...getPageProps(note),
      hasSource: hasExcerptSource(note),
      Query: new Query({ Page, DocMd5, DocTitle, FilePath }),
    };
  }
  private getMergedNotes(body: ReturnBody_Note): MergedNoteMeta[] | undefined {
    const { bookMap, linkedNotes } = body;
    const rawComments = body.data.comments as noteComment[] | undefined;
    if (!rawComments || !Array.isArray(rawComments) || rawComments.length === 0)
      return undefined;

    const parentHasSource = hasExcerptSource(body.data);
    const parentDocMd5 = body.data.docMd5;
    const parentPage = toPage(body.data);

    const merged: MergedNoteMeta[] = [];
    for (const c of rawComments) {
      if (c.type !== "LinkNote") continue;
      const note = linkedNotes?.[c.noteid];
      const meta = this.getNoteMeta(note, bookMap, c.noteid);
      const mergedPage = note ? toPage(note) : undefined;
      const sameDoc = Boolean(
        parentHasSource &&
          meta.hasSource &&
          parentDocMd5 &&
          meta.DocMd5 &&
          parentDocMd5 === meta.DocMd5,
      );
      const samePage = Boolean(
        sameDoc &&
          parentPage &&
          mergedPage &&
          parentPage[0] === mergedPage[0] &&
          parentPage[1] === mergedPage[1],
      );
      merged.push({
        ...meta,
        sameDoc,
        samePage,
      });
    }

    return merged.length > 0 ? merged : undefined;
  }
  private getBody(
    note: Note,
    bookMap: Record<string, Book>,
    mediaMap: Record<string, string>,
  ): Omit<BodyRec, "Comments" | "MergedNotes"> {
    return {
      ...this.getNoteMeta(note, bookMap),
      Excerpt: this.getExcerpt({ note }, mediaMap),
    };
  }

  prerender(body: ReturnBody_Note, tplName: string): string {
    const templates = this.getTemplate(tplName);

    const { bookMap, mediaMap } = body;

    const comments = this.getComments(body);
    try {
      const renderedComments = (comments ?? [])
        .map((entry) =>
          "isRegular" in entry
            ? this.renderTemplate(templates.comment, entry)
            : this.renderTemplate(templates.cmt_linked, entry),
        )
        .join("");
      let commentsMarker = "__MN_COMMENTS_SLOT__";
      while (
        templates.body.includes(commentsMarker) ||
        renderedComments.includes(commentsMarker)
      ) {
        commentsMarker += "_X";
      }

      const view: BodyRec = {
          ...this.getBody(body.data, bookMap, mediaMap),
          Comments: comments,
          MergedNotes: this.getMergedNotes(body),
        },
        parital: Partials = {
          Comments: commentsMarker,
          CmtBreak: "{{#Comments.length}}\n\n\n{{/Comments.length}}",
        };
      return this.renderTemplate(templates.body, view, parital)
        .split(commentsMarker)
        .join(renderedComments);
    } catch (error) {
      throw this.RenderError(error, tplName);
    }
  }
  async render(
    body: ReturnBody_Note,
    tplName: string,
    targetFile?: TFile | null,
  ): Promise<string> {
    const prerender = this.prerender(body, tplName);
    try {
      return await importNoteAttachments(
        {
          plugin: this.plugin,
          saveAttachment: this.saveAttachment.bind(this),
          getFileLink: this.getFileLink.bind(this),
        },
        prerender,
        body,
        targetFile,
      );
    } catch (error) {
      throw this.RenderError(error, tplName);
    }
  }
}

const getTitleAliases = (
  raw: string,
): [title: string, aliases: string[]] => {
  const [rawTitle = "", ...rawAliases] = raw.split(/[;；]/);
  const title = rawTitle.trim();
  const aliases = rawAliases
    .map((alias) => alias.trim())
    .filter((alias) => alias.length > 0);
  return [title, aliases];
};
const getTitleAliasesProps = (
  raw: string | undefined,
): Pick<BodyRec, "Title" | "Aliases"> => {
  if (raw) {
    const [title, aliases] = getTitleAliases(raw);
    return {
      Title: title || undefined,
      Aliases: aliases.length === 0 ? undefined : `[${aliases.join(", ")}]`,
    };
  } else
    return {
      Title: undefined,
      Aliases: undefined,
    };
};

const hasNonEmptyObj = (val: unknown): boolean =>
  typeof val === "object" && val !== null && Object.keys(val).length > 0;

const hasExcerptSource = (note: Note): boolean =>
  Boolean(
    toPage(note) ||
      note.startPos ||
      note.endPos ||
      (note.excerptPic &&
        (note.excerptPic.paint || (note.excerptPic as excerptPic_video).video)) ||
      hasNonEmptyObj(note.textHighlight),
  );
