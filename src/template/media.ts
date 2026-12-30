import { ReturnBody_Note } from "@aidenlx/obsidian-bridge";
import { excerptPic, excerptPic_video } from "@alx-plugins/marginnote";
import { TFile } from "obsidian";
import replaceAsync from "string-replace-async";

import AddNewVideo from "../handlers/add-new-video";
import MNComp from "../main";
import { getBookFromMap } from "../misc";

export const MISSING_IMAGE_PLACEHOLDER = "%% Missing image %%";
export const MISSING_VIDEO_PLACEHOLDER = "%% Missing video %%";

const PHRegex = /<!--(pic|video):(.+?)-->/g;

export type TimeSpan = [start: string | undefined, end: string | undefined];

const isVideo = (
  pic: excerptPic | excerptPic_video | undefined,
): pic is excerptPic_video => !!(pic as excerptPic_video)?.video;

const isPic = (
  pic: excerptPic | excerptPic_video | undefined,
): pic is excerptPic =>
  !!pic && Boolean(pic.paint) && !(pic as excerptPic_video).video;

export const getMediaPlaceholder = (
  ...args:
    | [type: "pic", md5: string]
    | [type: "video", videoMd5: string, hash: string, snapshotMd5: string]
): string => {
  const [type, ...data] = args;
  return `<!--${type}:${data.join("|")}-->`;
};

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

export const getExcerptMediaPlaceholder = (
  excerptPic: excerptPic | excerptPic_video | undefined,
  mediaMap: Record<string, string>,
  timeSpan?: TimeSpan,
): string | undefined => {
  if (!excerptPic) return undefined;
  if (isPic(excerptPic)) {
    return mediaMap[excerptPic.paint]
      ? getMediaPlaceholder("pic", excerptPic.paint)
      : MISSING_IMAGE_PLACEHOLDER;
  }
  if (isVideo(excerptPic)) {
    const { video: videoMd5, paint: snapshotMd5 } = excerptPic;
    const getHash = () => {
      if (!timeSpan) return "";
      const [start, end] = timeSpan.map(videoPosToSec);
      if (start === undefined && end === undefined) return "";
      const startStr = start !== undefined ? `${roundMs(start)}` : "";
      const endStr = end !== undefined ? `,${roundMs(end)}` : "";
      return `#t=${startStr}${endStr}`;
    };
    return getMediaPlaceholder("video", videoMd5, getHash(), snapshotMd5);
  }
  return undefined;
};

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

export interface AttachmentIO {
  plugin: MNComp;
  saveAttachment: (
    data: string,
    basename: string,
    ext: string,
    relativeTo?: TFile,
  ) => Promise<TFile | null>;
  getFileLink: (
    file: TFile,
    embed: boolean,
    subpath?: string,
    alias?: string,
    sourcePath?: string,
  ) => string;
}

export const importNoteAttachments = (
  io: AttachmentIO,
  rendered: string,
  body: ReturnBody_Note,
  targetFile?: TFile | null,
): Promise<string> => {
  const sourcePath = targetFile?.path;
  const { mediaMap, bookMap } = body;

  const getPicLink = async (
    id: string,
    data: string,
    subpath?: string,
    alias?: string,
  ) => {
    const file = await io.saveAttachment(
      data,
      id,
      "png",
      targetFile ?? undefined,
    );
    if (!file) return undefined;
    return io.getFileLink(file, true, subpath, alias, sourcePath);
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
        const [videoMd5, hash, snapshotMd5] = params;
        const srcName =
          getBookFromMap(videoMd5, bookMap).docTitle ??
          getBookFromMap(body.data.docMd5, bookMap).docTitle ??
          "Unknown Video";
        const target = await new AddNewVideo(
          io.plugin,
          srcName,
          videoMd5,
        ).getLink();
        if (target) {
          if (typeof target === "string") {
            const safeAlt = srcName.replace(/[[\]]/g, "\\$&");
            const rawUrl = target.includes("#") ? target : `${target}${hash}`;
            const safeUrl = /\s|[()]/.test(rawUrl) ? `<${rawUrl}>` : rawUrl;
            return `![${safeAlt}](${safeUrl})`;
          }
          return io.getFileLink(target, true, hash, undefined, sourcePath);
        } else if ((data = mediaMap[snapshotMd5])) {
          return (
            (await getPicLink(snapshotMd5, data, hash)) ??
            MISSING_IMAGE_PLACEHOLDER
          );
        }
        return MISSING_VIDEO_PLACEHOLDER;
      }
    }
    console.error("unexpected match, skipping...", _match, type, paramStr);
    return _match;
  });
};
