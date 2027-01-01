import "./setting-tab.less";

import { cloneDeep } from "lodash-es";
import {
  moment,
  Notice,
  PluginSettingTab,
  SettingDefinitionGroup,
  SettingDefinitionItem,
  SettingDefinitionPage,
  SettingGroupItem,
} from "obsidian";

import t from "./lang/helper";
import MNComp from "./main";
import { DEFAULT_SETTINGS, DEFAULT_TPL_NAME } from "./settings";
import { TplCfgRec, TplCfgRecs, TplCfgTypes } from "./typings/tpl-cfg";
import ConfirmModal from "./ui/confirm-modal";
import NewTemplateModal from "./ui/new-template-modal";
import PreviewModal from "./ui/preview-modal";
import {
  getTemplateFieldMeta,
  renderTemplateEditor,
} from "./ui/template-editor";

interface TemplateRef {
  type: TplCfgTypes;
  cfg: TplCfgRecs;
  isDefault: boolean;
}

const getDisplayName = (name: string): string =>
  name === DEFAULT_TPL_NAME ? t("settings.tpl_cfg.default_name") : name;

const getTemplateStatus = (cfg: TplCfgRecs): string => {
  const parts: string[] = [
    cfg.pin
      ? t("settings.tpl_cfg.status.menu")
      : t("settings.tpl_cfg.status.submenu"),
  ];
  if (cfg.cmd) {
    parts.push(t("settings.tpl_cfg.status.command"));
  }
  return parts.join(" · ");
};

const renameMapKey = <V>(
  map: Map<string, V>,
  oldKey: string,
  newKey: string,
): void => {
  if (oldKey === newKey || !map.has(oldKey)) return;
  const entries = Array.from(map.entries()).map(([k, v]) =>
    k === oldKey ? ([newKey, v] as const) : ([k, v] as const),
  );
  map.clear();
  for (const [k, v] of entries) {
    map.set(k, v);
  }
};

export class MNCompSettingTab extends PluginSettingTab {
  icon = "mn-fill" as const;

  private tplIdCounter = 0;
  private tplIds = new WeakMap<TplCfgRecs, string>();
  private tplRefs = new Map<string, TemplateRef>();
  private datePreviewEl: HTMLElement | null = null;

  constructor(public plugin: MNComp) {
    super(plugin.app, plugin);
  }

  private getTemplateMap(type: TplCfgTypes): Map<string, TplCfgRecs> {
    return this.plugin.settings.templates[type].cfgs;
  }

  private getOrCreateTemplateId(ref: TemplateRef): string {
    let id = this.tplIds.get(ref.cfg);
    if (!id) {
      this.tplIdCounter++;
      id = `tpl-${this.tplIdCounter}`;
      this.tplIds.set(ref.cfg, id);
    }
    this.tplRefs.set(id, ref);
    return id;
  }

  private getCurrentTemplateName(ref: TemplateRef): string | undefined {
    for (const [name, cfg] of this.getTemplateMap(ref.type).entries()) {
      if (cfg === ref.cfg) return name;
    }
    return undefined;
  }

  private formatDatePreview(pattern: string): string {
    const effective = pattern.trim() || DEFAULT_SETTINGS.defaultDateFormat;
    return moment().format(effective);
  }

  private createDateFormatDesc(): DocumentFragment {
    return createFragment((el) => {
      el.appendText(t("settings.general.date_format_desc"));
      const row = el.createDiv({ cls: "mn-date-preview-row" });
      row.createSpan({ text: t("settings.general.date_format_preview") });
      this.datePreviewEl = row.createSpan({
        cls: "mn-date-preview",
        text: this.formatDatePreview(this.plugin.settings.defaultDateFormat),
      });
      row.createSpan({ text: "·", cls: "mn-date-preview-sep" });
      row.createEl("a", {
        text: t("settings.general.check_details"),
        href: "https://momentjs.com/docs/#/displaying/format/",
      });
    });
  }

  private openNewTemplateModal(
    type: TplCfgTypes,
    duplicateFrom?: string,
  ): void {
    const map = this.getTemplateMap(type);
    const existingNames = Array.from(map.keys());

    new NewTemplateModal(this.app, {
      type,
      existingNames,
      duplicateFrom,
      onSubmit: async (newName, sourceKey) => {
        const sourceCfg =
          (sourceKey ? map.get(sourceKey) : undefined) ??
          DEFAULT_SETTINGS.templates[type].cfgs.get(DEFAULT_TPL_NAME);
        if (!sourceCfg) return;
        map.set(newName, cloneDeep(sourceCfg));
        await this.plugin.saveSettings();
        this.plugin.syncTemplateCommands();
        this.update();
        new Notice(t("notice.template_created", { name: newName }));
      },
    }).open();
  }

  private buildTemplateNameItem(
    id: string,
    prefix: string,
    type: TplCfgTypes,
  ): SettingGroupItem {
    return {
      id: `${prefix}:name`,
      name: t("settings.tpl_cfg.name_label"),
      desc: t("settings.tpl_cfg.name_desc"),
      render: (setting) => {
        setting.setClass("mn-name-field");
        const ref = this.tplRefs.get(id);
        const current = ref ? (this.getCurrentTemplateName(ref) ?? "") : "";
        let draft = current;
        let inputEl: HTMLInputElement | null = null;

        const validateName = (raw: string): string | null => {
          const candidate = raw.trim();
          if (!candidate) return t("settings.tpl_cfg.errors.empty_name");
          if (candidate.toLowerCase() === DEFAULT_TPL_NAME) {
            return t("settings.tpl_cfg.errors.reserved_name");
          }
          const active = ref ? this.getCurrentTemplateName(ref) : current;
          const map = this.getTemplateMap(type);
          if (candidate !== active && map.has(candidate)) {
            return t("settings.tpl_cfg.errors.duplicate_name");
          }
          return null;
        };

        let tornDown = false;
        let commitRename: ((refresh: boolean) => void) | null = null;

        setting.addText((text) => {
          inputEl = text.inputEl;
          commitRename = (refresh: boolean) => {
            const active = ref ? this.getCurrentTemplateName(ref) : undefined;
            if (!active) return;
            const candidate = draft.trim();
            const err = validateName(draft);
            if (err) {
              draft = active;
              text.setValue(active);
              errorEl.setText("");
              errorEl.removeClass("is-visible");
              text.inputEl.removeClass("is-invalid");
              return;
            }
            if (candidate === active) {
              if (draft !== active) text.setValue(active);
              return;
            }
            renameMapKey(this.getTemplateMap(type), active, candidate);
            this.plugin.syncTemplateCommands();
            void this.plugin.saveSettings();
            if (refresh) this.update();
          };
          text
            .setPlaceholder(type === "note" ? "Callout" : "Compact")
            .setValue(current)
            .onChange((val) => {
              draft = val;
              const err = validateName(val);
              errorEl.setText(err ?? "");
              errorEl.toggleClass("is-visible", err !== null);
              text.inputEl.toggleClass("is-invalid", err !== null);
            });
          text.inputEl.addEventListener("keydown", (evt) => {
            if (evt.key === "Enter") {
              evt.preventDefault();
              text.inputEl.blur();
            }
          });
          text.inputEl.addEventListener("blur", () => {
            if (!tornDown) commitRename?.(true);
          });
        });

        const errorEl = setting.controlEl.createDiv({
          cls: "mn-inline-error",
        });

        return () => {
          tornDown = true;
          if (inputEl && activeDocument.activeElement === inputEl) {
            commitRename?.(false);
          }
        };
      },
    };
  }

  private buildTemplateActionsGroup(
    id: string,
    prefix: string,
    type: TplCfgTypes,
    isDefault: boolean,
  ): SettingDefinitionGroup {
    const resolveName = (): string | undefined => {
      const ref = this.tplRefs.get(id);
      return ref ? this.getCurrentTemplateName(ref) : undefined;
    };

    const actionItems: SettingGroupItem[] = [
      {
        id: `${prefix}:preview`,
        name: t("settings.tpl_cfg.actions.preview_name"),
        desc: t("settings.tpl_cfg.actions.preview_desc"),
        render: (setting) => {
          setting.addButton((btn) =>
            btn
              .setButtonText(t("settings.tpl_cfg.actions.preview_btn"))
              .onClick(async () => {
                const currentName = resolveName();
                if (!currentName) return;
                const preview = await this.plugin.mnHandler.previewWith(
                  type,
                  currentName,
                );
                if (preview) {
                  new PreviewModal(
                    this.app,
                    getDisplayName(currentName),
                    preview,
                  ).open();
                } else if (typeof preview === "string") {
                  new Notice(t("notice.preview_empty"));
                }
              }),
          );
        },
      },
      {
        id: `${prefix}:duplicate`,
        name: t("settings.tpl_cfg.actions.duplicate_name"),
        desc: t("settings.tpl_cfg.actions.duplicate_desc"),
        render: (setting) => {
          setting.addButton((btn) =>
            btn
              .setButtonText(t("settings.tpl_cfg.actions.duplicate_btn"))
              .onClick(() => {
                const currentName = resolveName();
                if (!currentName) return;
                this.openNewTemplateModal(type, currentName);
              }),
          );
        },
      },
      {
        id: `${prefix}:reset`,
        name: t("settings.tpl_cfg.actions.reset_name"),
        desc: t("settings.tpl_cfg.actions.reset_desc"),
        render: (setting) => {
          setting.addButton((btn) =>
            btn
              .setButtonText(t("settings.tpl_cfg.actions.reset_btn"))
              .onClick(() => {
                const ref = this.tplRefs.get(id);
                const currentName = resolveName();
                const builtIn =
                  DEFAULT_SETTINGS.templates[type].cfgs.get(DEFAULT_TPL_NAME);
                if (!ref || !currentName || !builtIn) return;
                const displayName = getDisplayName(currentName);
                new ConfirmModal(this.app, {
                  title: t("settings.tpl_cfg.actions.reset_confirm_title"),
                  message: t("settings.tpl_cfg.actions.reset_confirm_msg", {
                    name: displayName,
                  }),
                  confirmText: t("settings.tpl_cfg.actions.reset_btn"),
                  onConfirm: async () => {
                    Object.assign(ref.cfg, cloneDeep(builtIn));
                    await this.plugin.saveSettings();
                    this.plugin.syncTemplateCommands();
                    this.update();
                    new Notice(
                      t("notice.template_reset", { name: displayName }),
                    );
                  },
                }).open();
              }),
          );
        },
      },
    ];

    if (!isDefault) {
      actionItems.push({
        id: `${prefix}:delete`,
        name: t("settings.tpl_cfg.actions.delete_name"),
        desc: t("settings.tpl_cfg.actions.delete_desc"),
        render: (setting) => {
          setting.addButton((btn) =>
            btn
              .setButtonText(t("settings.tpl_cfg.actions.delete_btn"))
              .setDestructive()
              .onClick(() => {
                const currentName = resolveName();
                if (!currentName) return;
                new ConfirmModal(this.app, {
                  title: t("settings.tpl_cfg.actions.delete_confirm_title"),
                  message: t("settings.tpl_cfg.actions.delete_confirm_msg", {
                    name: currentName,
                  }),
                  confirmText: t("settings.tpl_cfg.actions.delete_btn"),
                  isWarning: true,
                  onConfirm: async () => {
                    this.getTemplateMap(type).delete(currentName);
                    await this.plugin.saveSettings();
                    this.plugin.syncTemplateCommands();
                    this.update();
                    new Notice(
                      t("notice.template_deleted", { name: currentName }),
                    );
                  },
                }).open();
              }),
          );
        },
      });
    }

    return {
      type: "group",
      id: `${prefix}:actions`,
      heading: t("settings.tpl_cfg.groups.actions"),
      items: actionItems,
    };
  }

  private buildTemplatePage(
    type: TplCfgTypes,
    name: string,
    cfg: TplCfgRecs,
  ): SettingDefinitionPage {
    const isDefault = name === DEFAULT_TPL_NAME;
    const id = this.getOrCreateTemplateId({ type, cfg, isDefault });
    const prefix = `tpl:${id}`;

    const optionItems: SettingGroupItem[] = [];
    if (!isDefault) {
      optionItems.push(this.buildTemplateNameItem(id, prefix, type));
    }

    optionItems.push(
      {
        id: `${prefix}:pin`,
        name: t("settings.tpl_cfg.toggles_name.pin"),
        desc: t("settings.tpl_cfg.toggles_desc.pin"),
        control: { type: "toggle", key: `${prefix}:pin` },
      },
      {
        id: `${prefix}:cmd`,
        name: t("settings.tpl_cfg.toggles_name.cmd"),
        desc: t("settings.tpl_cfg.toggles_desc.cmd"),
        control: { type: "toggle", key: `${prefix}:cmd` },
      },
    );

    if (type === "toc") {
      const tocCfg = cfg as TplCfgRec<"toc">;
      optionItems.push(
        {
          id: `${prefix}:indentAuto`,
          name: t("settings.tpl_cfg.indent_auto_name"),
          desc: t("settings.tpl_cfg.indent_auto_desc"),
          control: { type: "toggle", key: `${prefix}:indentAuto` },
        },
        {
          id: `${prefix}:indentCustom`,
          name: t("settings.tpl_cfg.indent_char_name"),
          desc: t("settings.tpl_cfg.indent_char_desc"),
          visible: () => tocCfg.indentChar !== true,
          control: {
            type: "text",
            key: `${prefix}:indentCustom`,
            placeholder: "  ",
          },
        },
      );
    }

    const templateItems: SettingGroupItem[] = Object.keys(cfg.templates).map(
      (fieldKey) => {
        const meta = getTemplateFieldMeta(type, fieldKey);
        return {
          id: `${prefix}:field:${fieldKey}`,
          name: meta.name,
          desc: meta.desc,
          aliases: meta.aliases,
          render: (setting) =>
            renderTemplateEditor(setting, {
              rows: meta.rows,
              catalog: meta.catalog,
              getValue: () => {
                const templates = cfg.templates as Record<string, string>;
                return templates[fieldKey] ?? "";
              },
              onSave: (value) => {
                const templates = cfg.templates as Record<string, string>;
                if (templates[fieldKey] === value) return;
                templates[fieldKey] = value;
                void this.plugin.saveSettings();
              },
            }),
        };
      },
    );

    const groups: SettingDefinitionItem[] = [
      {
        type: "group",
        id: `${prefix}:options`,
        heading: t("settings.tpl_cfg.groups.options"),
        items: optionItems,
      },
      {
        type: "group",
        id: `${prefix}:content`,
        cls: "mn-template-content-group",
        heading: t(`settings.tpl_cfg.content_headings.${type}`),
        items: templateItems,
      },
      this.buildTemplateActionsGroup(id, prefix, type, isDefault),
    ];

    return {
      type: "page",
      id,
      name: getDisplayName(name),
      desc: isDefault
        ? t(`settings.tpl_cfg.default_desc.${type}`)
        : t("settings.tpl_cfg.custom_desc"),
      displayValue: () => getTemplateStatus(cfg),
      items: groups,
    };
  }

  private buildTemplateGroup(type: TplCfgTypes): SettingDefinitionGroup {
    const map = this.getTemplateMap(type);
    const defaultCfg = map.get(DEFAULT_TPL_NAME);
    const customEntries = Array.from(map.entries()).filter(
      ([name]) => name !== DEFAULT_TPL_NAME,
    );

    const pages: SettingDefinitionPage[] = [];
    if (defaultCfg) {
      pages.push(this.buildTemplatePage(type, DEFAULT_TPL_NAME, defaultCfg));
    }
    for (const [name, cfg] of customEntries) {
      pages.push(this.buildTemplatePage(type, name, cfg));
    }

    return {
      type: "group",
      id: `tpl-group-${type}`,
      cls: "mn-tpl-group",
      heading: t(`settings.tpl_cfg.headings.${type}`),
      extraButtons: [
        (btn) =>
          btn
            .setIcon("plus")
            .setTooltip(t(`settings.tpl_cfg.add_tooltip.${type}`))
            .onClick(() => this.openNewTemplateModal(type)),
      ],
      items: pages,
    };
  }

  private buildVideoSection(): SettingDefinitionItem {
    const entries = Array.from(this.plugin.settings.videoMap.entries());
    return {
      type: "list",
      id: "video-map",
      heading: t("settings.video.heading"),
      visible: () => this.plugin.settings.videoMap.size > 0,
      emptyState: t("settings.video.empty"),
      items: entries.map(([md5, info]) => ({
        id: `video:${md5}`,
        name: info.customName ?? info.srcName,
        desc: info.mapTo,
      })),
      onDelete: (index) => {
        const target = entries[index];
        if (!target) return;
        this.plugin.settings.videoMap.delete(target[0]);
        void this.plugin.saveSettings();
        this.update();
      },
    };
  }

  override getSettingDefinitions(): SettingDefinitionItem[] {
    this.tplRefs.clear();

    return [
      {
        type: "group",
        id: "general",
        cls: "mn-general-group",
        heading: t("settings.general.heading"),
        items: [
          {
            id: "defaultDateFormat",
            name: t("settings.general.date_format_name"),
            desc: this.createDateFormatDesc(),
            control: {
              type: "text",
              key: "defaultDateFormat",
              placeholder: DEFAULT_SETTINGS.defaultDateFormat,
            },
          },
        ],
      },
      this.buildTemplateGroup("note"),
      this.buildTemplateGroup("toc"),
      this.buildVideoSection(),
    ];
  }

  override getControlValue(key: string): unknown {
    if (key === "defaultDateFormat") {
      return this.plugin.settings.defaultDateFormat;
    }

    if (key.startsWith("tpl:")) {
      const [, id, prop] = key.split(":");
      if (!id || !prop) return undefined;
      const ref = this.tplRefs.get(id);
      if (!ref) return undefined;

      switch (prop) {
        case "pin":
          return ref.cfg.pin;
        case "cmd":
          return ref.cfg.cmd;
        case "indentAuto":
          return (ref.cfg as TplCfgRec<"toc">).indentChar === true;
        case "indentCustom": {
          const val = (ref.cfg as TplCfgRec<"toc">).indentChar;
          return val === true ? "" : val;
        }
        default:
          return undefined;
      }
    }

    return super.getControlValue(key);
  }

  override async setControlValue(key: string, value: unknown): Promise<void> {
    if (key === "defaultDateFormat" && typeof value === "string") {
      this.plugin.settings.defaultDateFormat = value;
      if (this.datePreviewEl) {
        this.datePreviewEl.setText(this.formatDatePreview(value));
      }
      await this.plugin.saveSettings();
      return;
    }

    if (key.startsWith("tpl:")) {
      const [, id, prop] = key.split(":");
      if (!id || !prop) return;
      const ref = this.tplRefs.get(id);
      if (!ref) return;

      switch (prop) {
        case "pin":
          if (typeof value === "boolean") {
            ref.cfg.pin = value;
            await this.plugin.saveSettings();
            this.update();
          }
          return;
        case "cmd":
          if (typeof value === "boolean") {
            ref.cfg.cmd = value;
            await this.plugin.saveSettings();
            this.plugin.syncTemplateCommands();
            this.update();
          }
          return;
        case "indentAuto":
          if (ref.type === "toc" && typeof value === "boolean") {
            (ref.cfg as TplCfgRec<"toc">).indentChar = value ? true : "";
            await this.plugin.saveSettings();
            this.refreshDomState();
          }
          return;
        case "indentCustom":
          if (ref.type === "toc" && typeof value === "string") {
            (ref.cfg as TplCfgRec<"toc">).indentChar = value;
            await this.plugin.saveSettings();
          }
          return;
        default:
          return;
      }
    }

    await super.setControlValue(key, value);
  }
}
