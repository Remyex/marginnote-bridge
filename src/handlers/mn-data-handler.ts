import { ReturnBody } from "@aidenlx/obsidian-bridge";
import assertNever from "assert-never";
import equal from "fast-deep-equal/es6";
import { EditorPosition, MarkdownFileInfo, MarkdownView, Notice } from "obsidian";

import { InsertToCursor } from "../cm-tools";
import t from "../lang/helper";
import MNComp from "../main";
import { DEFAULT_TPL_NAME } from "../settings";
import Link from "../template/basic/link";
import NoteTemplate from "../template/note-template";
import SelTemplate from "../template/sel-template";
import { NoTplFoundError, RenderError } from "../template/template";
import TocTemplate from "../template/toc-template";
import { TplCfgTypes } from "../typings/tpl-cfg";

abstract class MNDataHandlerErr_General extends Error {
  constructor(public type: ErrType) {
    super(ErrType[type]);
    this.name = `MNDataHandlerErr(${ErrType[type]})`;
    switch (type) {
      case ErrType.NoMDView:
        this.message = "no active MarkdownView to insert note to";
        break;
      case ErrType.NoMNData:
        this.message = "No mn data to insert note to";
        break;
      case ErrType.NoTargetData:
        break;
      default:
        assertNever(type);
    }
  }
}
class MNDataHandlerErr extends MNDataHandlerErr_General {
  constructor(public type: Exclude<ErrType, ErrType.NoTargetData>) {
    super(type);
  }
}
class NoTargetDataErr extends MNDataHandlerErr_General {
  constructor(public target: TplCfgTypes) {
    super(ErrType.NoTargetData);
    this.message = `No data with type ${target} found in cache`;
  }
}

enum ErrType {
  NoMDView,
  NoMNData,
  NoTargetData,
}

export const handleError = (
  error: unknown,
  callbacks?: Partial<{
    NoMNData: (error: MNDataHandlerErr) => void;
    final: (error: unknown) => void;
  }>,
) => {
  if (error instanceof RenderError) {
    new Notice(
      t("notice.error.render_error", {
        type: t(`settings.tpl_cfg.headings.${error.type}`),
        tpl: error.tplName,
        error: error.message,
      }),
    );
  } else if (error instanceof MNDataHandlerErr_General) {
    switch (error.type) {
      case ErrType.NoMDView:
        new Notice(t("notice.error.no_md_view"));
        break;
      case ErrType.NoMNData:
        if (callbacks?.NoMNData && error instanceof MNDataHandlerErr) {
          callbacks.NoMNData(error);
        } else new Notice(t("notice.error.no_mn_data"));
        break;
      case ErrType.NoTargetData:
        if (error instanceof NoTargetDataErr)
          new Notice(
            t("notice.error.no_target_data", {
              type: error.target
                ? t(`settings.tpl_cfg.headings.${error.target}`)
                : "",
            }),
          );
        break;
      default:
        assertNever(error.type);
    }
  } else if (error instanceof NoTplFoundError) {
    new Notice(
      t("notice.error.no_tpl_found", {
        type: t(`settings.tpl_cfg.headings.${error.type}`),
        tpl: error.tplName,
      }),
    );
  } else {
    console.error(error as any);
  }
  callbacks?.final && callbacks.final(error);
};
export default class MNDataHandler {
  private note = new NoteTemplate(this.plugin);
  private sel = new SelTemplate(this.plugin);
  private toc = new TocTemplate(this.plugin);

  constructor(private plugin: MNComp) {}
  private get settings() {
    return this.plugin.settings;
  }
  private get workspace() {
    return this.plugin.app.workspace;
  }
  private get metadataCache() {
    return this.plugin.app.metadataCache;
  }

  private get activeMDView() {
    return this.workspace.getActiveViewOfType(MarkdownView);
  }
  private async readFromInput() {
    const body = await this.plugin.inputListener.readFromInput();
    if (body) return body;
    else throw new MNDataHandlerErr(ErrType.NoMNData);
  }

  private refCallback =
    (view: MarkdownView | MarkdownFileInfo) => (refSource: string) => {
      const editor = view.editor;
      if (!editor) return;
      const cursor = editor.getCursor();
      // insert to last line
      const last = editor.lastLine(),
        toInsert = Link.getToInsertLast(
          editor.getRange(
            { line: last - 3 > 0 ? last - 3 : 0, ch: 0 },
            { line: last, ch: Infinity },
          ),
          refSource,
        );
      editor.replaceRange(toInsert, { line: last, ch: Infinity });
      // resume cursor
      if (!equal(cursor, editor.getCursor())) editor.setCursor(cursor);
    };

  async previewWith(
    type: TplCfgTypes,
    tplName: string,
    body?: ReturnBody,
  ): Promise<string | null> {
    try {
      if (!body) body = await this.readFromInput();
      let rendered: string;
      if (type !== body.type) throw new NoTargetDataErr(type);
      switch (body.type) {
        case "sel":
          rendered = this.sel.prerender(body, tplName);
          break;
        case "note":
          rendered = this.note.prerender(body, tplName);
          break;
        case "toc":
          rendered = this.toc.prerender(body, tplName);
          break;
        default:
          assertNever(body);
      }
      return rendered;
    } catch (error) {
      handleError(error);
      return null;
    }
  }
  async insertToNote(
    view?: MarkdownView | MarkdownFileInfo,
    data?: {
      target: TplCfgTypes | ReturnBody;
      tplName: string;
    },
    callbacks?: Parameters<typeof handleError>[1],
    refSourceToBottom = true,
  ): Promise<void> {
    try {
      if (!view) {
        const val = this.activeMDView;
        if (val) view = val;
        else throw new MNDataHandlerErr(ErrType.NoMDView);
      }
      const editor = view.editor;
      if (!editor) throw new MNDataHandlerErr(ErrType.NoMDView);
      const refCallback = refSourceToBottom
        ? this.refCallback(view)
        : undefined;

      let body: ReturnBody, templateName: string;
      if (data) {
        const { target, tplName } = data;
        templateName = tplName;
        if (typeof target === "string") {
          body = await this.readFromInput();
          if (body.type !== target) throw new NoTargetDataErr(target);
        } else {
          body = target;
        }
      } else {
        body = await this.readFromInput();
        templateName = DEFAULT_TPL_NAME;
      }
      let template: string;
      switch (body.type) {
        case "sel":
          template = this.sel.render(body, templateName);
          break;
        case "note":
          template = await this.note.render(body, templateName, refCallback);
          break;
        case "toc":
          template = this.toc.render(body, templateName);
          break;
        default:
          assertNever(body);
      }
      const startPos = editor.getCursor("from");

      if (editor.somethingSelected()) {
        editor.replaceSelection(template);
      } else {
        InsertToCursor(template, editor);
      }

      const lines = template.replace(/\r\n?/g, "\n").split("\n");
      const firstLine = lines[0] ?? "";
      const lastLine = lines[lines.length - 1] ?? "";
      const endPos: EditorPosition =
        lines.length === 1
          ? { line: startPos.line, ch: startPos.ch + firstLine.length }
          : {
              line: startPos.line + lines.length - 1,
              ch: lastLine.length,
            };
      editor.setSelection(startPos, endPos);
    } catch (error) {
      handleError(error, callbacks);
    }
  }
}
