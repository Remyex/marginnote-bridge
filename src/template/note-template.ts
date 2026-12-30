import { Book, Note, ReturnBody_Note } from "@aidenlx/obsidian-bridge";
import {
  excerptPic,
  excerptPic_video,
  linkComment_pic,
  noteComment,
} from "@alx-plugins/marginnote";
import { TFile } from "obsidian";
import replaceAsync from "string-replace-async";

import AddNewVideo from "../handlers/add-new-video";
import {
  AddForEachProp,
  getBookFromMap,
  getPageProps,
  NonTypeProps,
  toPage,
} from "../misc";
import MNComp from "../main";
import Comment from "./basic/comment";
import Excerpt from "./basic/excerpt";
import Link from "./basic/link";
import Query from "./basic/query";
import Template, { getViewKeys, PHValMap } from "./template";

type Partials = Record<"Comments" | "CmtBreak", string>;

type NoteMeta = PHValMap<
  | "Created"
  | "Modified"
  | "FilePath"
  | "DocTitle"
  | "DocMd5"
  | "NoteId"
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
    };

export const NoteViewKeys = {
  partial: getViewKeys<keyof Partials>({
    CmtBreak: null,
    Comments: null,
  }),
  body: getViewKeys<Exclude<keyof BodyRec, "Comments">>({
    Created: null,
    Modified: null,
    FilePath: null,
    DocTitle: null,
    DocMd5: null,
    NoteId: null,
    OriginNoteId: null,
    Page: null,
    StartPage: null,
    EndPage: null,
    RawTitle: null,
    Title: null,
    Aliases: null,
    Link: null,
    Excerpt: null,
    Query: null,
    hasSource: null,
    MergedNotes: null,
  }),
  cmt_linked: getViewKeys<keyof Exclude<CommentRec, Comment>>({
    Excerpt: null,
    Link: null,
    NoteId: null,
  }),
  comment: getViewKeys<
    keyof NonTypeProps<Comment, ((...args: never[]) => unknown) | boolean>
  >({
    Text: null,
    Media: null,
    RefLink: null,
    Link: null,
  }),
};

const isVideo = (
  pic: excerptPic | excerptPic_video | undefined,
): pic is excerptPic_video => !!(pic as excerptPic_video)?.video;
const isPic = (
  pic: excerptPic | excerptPic_video | undefined,
): pic is excerptPic =>
  !!pic && Boolean(pic.paint) && !(pic as excerptPic_video).video;

type timeSpan = [start: string | undefined, end: string | undefined];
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
    const picPH = this.getExcerptMediaPH(pic ?? picBak, mediaMap, [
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
              ? getPlaceholder("pic", c.paint)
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
            console.error(
              "Cannot find merged note %s in %o",
              c.noteid,
              linkedNotes,
              body,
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
      return await this.importAttachments(prerender, body, targetFile);
    } catch (error) {
      throw this.RenderError(error, tplName);
    }
  }

  /** get placeholder for media in excerpt */
  getExcerptMediaPH(
    excerptPic: excerptPic | excerptPic_video | undefined,
    mediaMap: Record<string, string>,
    timeSpan?: timeSpan,
  ): string | undefined {
    if (!excerptPic) return undefined;
    else if (isPic(excerptPic)) {
      return mediaMap[excerptPic.paint]
        ? getPlaceholder("pic", excerptPic.paint)
        : MISSING_IMAGE_PLACEHOLDER;
    } else if (isVideo(excerptPic)) {
      const { video: videoMd5, paint: SnapshotMd5 } = excerptPic,
        getHash = () => {
          if (!timeSpan) return "";
          const [start, end] = timeSpan.map(videoPosToSec);
          if (start === undefined && end === undefined) return "";
          const startStr = start !== undefined ? `${roundMs(start)}` : "";
          const endStr = end !== undefined ? `,${roundMs(end)}` : "";
          return `#t=${startStr}${endStr}`;
        };
      return getPlaceholder("video", videoMd5, getHash(), SnapshotMd5);
    } else return undefined;
  }

  async importAttachments(
    rendered: string,
    body: ReturnBody_Note,
    targetFile?: TFile | null,
  ): Promise<string> {
    const sourcePath = targetFile?.path,
      { mediaMap, bookMap } = body,
      getPicLink = async (
        id: string,
        data: string,
        subpath?: string,
        alias?: string,
      ) => {
        const file = await this.saveAttachment(
          data,
          id,
          "png",
          targetFile ?? undefined,
        );
        if (!file) return undefined;
        return this.getFileLink(file, true, subpath, alias, sourcePath);
      };

    return replaceAsync(rendered, PHRegex, async (_match, type, paramStr) => {
      let data: string | undefined;
      if (typeof type === "string" && typeof paramStr === "string") {
        const params = paramStr.split("|");
        if (type === "pic" && params.length === 1 && params[0] !== undefined) {
          const picMd5 = params[0];
          if ((data = mediaMap[picMd5])) {
            return (await getPicLink(picMd5, data)) ?? MISSING_IMAGE_PLACEHOLDER;
          }
          return MISSING_IMAGE_PLACEHOLDER;
        } else if (
          type === "video" &&
          params.length === 3 &&
          params[0] !== undefined &&
          params[1] !== undefined &&
          params[2] !== undefined
        ) {
          const [videoMd5, hash, SnapshotMd5] = params,
            srcName =
              getBookFromMap(videoMd5, bookMap).docTitle ??
              getBookFromMap(body.data.docMd5, bookMap).docTitle ??
              "Unknown Video",
            target = await new AddNewVideo(
              this.plugin,
              srcName,
              videoMd5,
            ).getLink();
          if (target) {
            if (typeof target === "string") {
              const safeAlt = srcName.replace(/[[\]]/g, "\\$&");
              const rawUrl = target.includes("#")
                ? target
                : `${target}${hash}`;
              const safeUrl = /\s|[()]/.test(rawUrl) ? `<${rawUrl}>` : rawUrl;
              return `![${safeAlt}](${safeUrl})`;
            } else {
              return this.getFileLink(target, true, hash, undefined, sourcePath);
            }
          } else if ((data = mediaMap[SnapshotMd5])) {
            // fallback to snapshot
            return (
              (await getPicLink(SnapshotMd5, data, hash)) ??
              MISSING_IMAGE_PLACEHOLDER
            );
          }
          return MISSING_VIDEO_PLACEHOLDER;
        }
      }
      console.error("unexpected match, skipping...", _match, type, paramStr);
      return _match;
    });
  }
}

const MISSING_IMAGE_PLACEHOLDER = "%% Missing image %%";
const MISSING_VIDEO_PLACEHOLDER = "%% Missing video %%";
const PHRegex = /<!--(pic|video):(.+?)-->/g;

export const formatMediaPlaceholdersForPreview = (rendered: string): string =>
  rendered.replace(PHRegex, (_match, type, paramStr) => {
    if (typeof type !== "string" || typeof paramStr !== "string") {
      return _match;
    }
    const params = paramStr.split("|");
    if (type === "pic" && params[0]) {
      return `%% Image preview: ${params[0].slice(0, 8)} %%`;
    }
    if (type === "video" && params[0]) {
      const hash = params[1] ? ` (${params[1]})` : "";
      return `%% Video preview: ${params[0].slice(0, 8)}${hash} %%`;
    }
    return _match;
  });
const getPlaceholder = (
  ...args:
    | [type: "pic", md5: string]
    | [type: "video", videoMd5: string, hash: string, SnapshotMd5: string]
) => {
  const [type, ...data] = args;
  return `<!--${type}:${data.join("|")}-->`;
};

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

const roundMs = (sec: number): number => Math.round(sec * 1000) / 1000;

const videoPosToSec = (pos: string | undefined): number | undefined => {
  if (!pos || typeof pos !== "string") return undefined;
  const [mark, totalStr, propStr, ...others] = pos.split("|");
  if (!totalStr || !propStr) {
    console.error("invalid MNVIDEO time: ", pos);
    return undefined;
  }
  const total = +totalStr,
    prop = +propStr;
  if (
    mark === "MN3VIDEO" &&
    others.length === 0 &&
    Number.isFinite(total) &&
    Number.isFinite(prop) &&
    total > 0 &&
    prop >= 0 &&
    prop <= 1
  )
    return total * prop;
  else {
    console.error("invalid MNVIDEO time: ", pos);
    return undefined;
  }
};
