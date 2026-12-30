import { cloneDeep } from "lodash-es";
import {
  addIcon,
  Editor,
  MarkdownFileInfo,
  MarkdownView,
  Menu,
  Plugin,
} from "obsidian";
import { SupportedReturnBody } from "./typings/tpl-cfg";
import { MNCompSettingTab } from "./setting-tab";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  MNCompSettings,
  saveSettings,
} from "./settings";

import MNDataHandler from "./handlers/mn-data-handler";
import icons from "./icons";
import InputListener from "./receivers/input-handler";
import setInsertData, { syncTemplateCommands } from "./receivers/insert";

export default class MNComp extends Plugin {
  settings: MNCompSettings = cloneDeep(DEFAULT_SETTINGS);

  inputListener = new InputListener(this);
  mnHandler = new MNDataHandler(this);

  private registeredTplCmdIds = new Set<string>();

  loadSettings = loadSettings.bind(this);
  saveSettings = saveSettings.bind(this);

  syncTemplateCommands(): void {
    syncTemplateCommands(this, this.registeredTplCmdIds);
  }

  async onload() {
    icons.forEach((params) => addIcon(...params));

    await this.loadSettings();
    this.addSettingTab(new MNCompSettingTab(this));

    // register mn note handlers
    this.inputListener.init();
    setInsertData(this);

    this.registerEditorMenu();

    // URL Scheme handlers
    this.registerObsidianProtocolHandler("mncomp", (params) => {
      if (params.version) this.inputListener.trigger("url-received", params);
    });
  }

  registerEditorMenu() {
    const populateMenu = (
      menu: Menu,
      view: MarkdownView | MarkdownFileInfo,
      data: SupportedReturnBody,
    ) => {
      const templates = this.settings.templates[data.type],
        getClickHandler = (tpl: string) => () => {
          void this.mnHandler.insertToNote(view, {
            target: data.type,
            tplName: tpl,
          });
        };
      const unpinned: string[] = [];
      for (const [name, tpl] of templates.cfgs) {
        if (tpl.pin) {
          menu.addItem((item) =>
            item
              .setTitle(`${data.type}: ${name}`)
              .setIcon("mn-fill")
              .onClick(getClickHandler(name)),
          );
        } else {
          unpinned.push(name);
        }
      }
      if (unpinned.length > 0) {
        const populateSubMenu = (subMenu: Menu) => {
          subMenu.setNoIcon();
          for (const name of unpinned) {
            subMenu.addItem((subItem) =>
              subItem.setTitle(name).onClick(getClickHandler(name)),
            );
          }
        };

        menu.addItem((item) => {
          item.setTitle(`${data.type}: ...`).setIcon("mn-fill");
          if (typeof item.setSubmenu === "function") {
            populateSubMenu(item.setSubmenu());
          } else {
            const subMenu = new Menu();
            populateSubMenu(subMenu);
            item.onClick((evt) => {
              if (evt instanceof MouseEvent) {
                subMenu.showAtMouseEvent(evt);
              } else {
                const rect = item.iconEl.getBoundingClientRect();
                subMenu.showAtPosition({ x: rect.left, y: rect.bottom });
              }
            });
          }
        });
      }
    };
    const onEditorMenu = (
      menu: Menu,
      _editor: Editor,
      view: MarkdownView | MarkdownFileInfo,
    ) => {
      const syncData = this.inputListener.readFromInputSync();
      if (syncData) {
        populateMenu(menu, view, syncData);
        return;
      }
      // Refresh cache silently without mutating the already-open menu or spamming error notices
      void this.inputListener.readFromInput(true);
    };
    this.registerEvent(this.app.workspace.on("editor-menu", onEditorMenu));
  }
}
