import equal from "fast-deep-equal/es6";

import t from "../lang/helper";
import MNComp from "../main";
import { DEFAULT_SETTINGS, DEFAULT_TPL_NAME } from "../settings";
import { TplCfgTypes } from "../typings/tpl-cfg";

const getTemplateCommandId = (type: TplCfgTypes, name: string): string =>
  `mn-insert2doc-${type}-${name}`;

export const syncTemplateCommands = (
  plugin: MNComp,
  registeredIds: Set<string>,
): void => {
  const insertToNote = plugin.mnHandler.insertToNote.bind(plugin.mnHandler);
  const { templates } = plugin.settings;
  const desired = new Map<string, { type: TplCfgTypes; name: string }>();

  for (const type of Object.keys(
    DEFAULT_SETTINGS.templates,
  ) as TplCfgTypes[]) {
    const entry = templates[type];
    if (!entry?.cfgs) continue;
    for (const [name, cfg] of entry.cfgs.entries()) {
      if (!cfg.cmd) continue;
      desired.set(getTemplateCommandId(type, name), { type, name });
    }
  }

  for (const id of Array.from(registeredIds)) {
    if (!desired.has(id)) {
      plugin.removeCommand(id);
      registeredIds.delete(id);
    }
  }

  for (const [id, { type, name }] of desired.entries()) {
    if (registeredIds.has(id)) continue;
    plugin.addCommand({
      id,
      name: t("cmd.insert2doc_tpl", {
        tplName: name,
        data_type: t(`settings.tpl_cfg.headings.${type}`),
      }),
      editorCallback: (_e, view) => {
        void insertToNote(view, { target: type, tplName: name });
      },
    });
    registeredIds.add(id);
  }
};

const setInsertData = (plugin: MNComp): void => {
  const { workspace } = plugin.app,
    insertToNote = plugin.mnHandler.insertToNote.bind(plugin.mnHandler),
    checkIsMNData = plugin.inputListener.checkIsMNData.bind(
      plugin.inputListener,
    );

  // setPastedHandler
  plugin.registerEvent(
    workspace.on("editor-paste", (evt, _editor, view) => {
      if (evt.defaultPrevented) return;
      if (
        // plain text only to avoid breaking html->md
        equal(evt.clipboardData?.types, ["text/plain"]) &&
        checkIsMNData(evt)
      ) {
        evt.preventDefault();
        const body = plugin.inputListener.parseClipboardEvent(evt);
        if (body) {
          void insertToNote(view, { target: body, tplName: DEFAULT_TPL_NAME });
        }
      }
    }),
  );

  // setInsertCommands
  plugin.addCommand({
    id: "mn-insert2doc",
    name: t("cmd.insert2doc"),
    editorCallback: (_e, view) => {
      void insertToNote(view);
    },
  });
  plugin.syncTemplateCommands();
};

export default setInsertData;
