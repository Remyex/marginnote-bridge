import "./setting-tab.less";

import assertNever from "assert-never";
import { cloneDeep } from "lodash-es";
import {
  moment,
  Notice,
  PluginSettingTab,
  SettingDefinitionGroup,
  SettingDefinitionItem,
  SettingDefinitionPage,
} from "obsidian";

import t from "./lang/helper";
import MNComp from "./main";
import { DEFAULT_SETTINGS, DEFAULT_TPL_NAME } from "./settings";
import { NoteViewKeys } from "./template/note-template";
import { TocViewKeys } from "./template/toc-template";
import {
  Templates,
  TplCfgRec,
  TplCfgRecs,
  TplCfgTypes,
} from "./typings/tpl-cfg";
import PreviewModal from "./ui/preview-modal";

interface TemplateRef {
  type: TplCfgTypes;
  cfg: TplCfgRecs;
  isDefault: boolean;
}

const getTemplateStatus = (cfg: TplCfgRecs): string => {
  const parts: string[] = [];
  if (cfg.pin) parts.push(t("settings.tpl_cfg.status.menu"));
  if (cfg.cmd) parts.push(t("settings.tpl_cfg.status.command"));
  return parts.length > 0 ? parts.join(" · ") : t("settings.tpl_cfg.status.hidden");
};

const getNextTemplateName = (map: Map<string, TplCfgRecs>): string => {
  let idx = 1;
  while (map.has(`template-${idx}`)) {
    idx++;
  }
  return `template-${idx}`;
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
    const map = this.plugin.settings.templates[ref.type].cfgs as Map<
      string,
      TplCfgRecs
    >;
    for (const [name, cfg] of map.entries()) {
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
      el.createEl("br");
      el.appendText(t("settings.general.date_format_preview") + " ");
      this.datePreviewEl = el.createEl("code", {
        text: this.formatDatePreview(this.plugin.settings.defaultDateFormat),
      });
      el.appendText(" · ");
      el.createEl("a", {
        text: t("settings.general.check_details"),
        href: "https://momentjs.com/docs/#/displaying/format/",
      });
    });
  }

  private createTemplateDesc(
    base: string,
    placeholders: string[],
  ): DocumentFragment {
    return createFragment((el) => {
      el.appendText(base);
      el.createEl("br");
      el.appendText(t("settings.tpl_cfg.placeholders_label") + " ");
      placeholders.forEach((ph, idx) => {
        if (idx > 0) el.appendText(", ");
        el.createEl("code", { text: ph });
      });
    });
  }

  private getTemplateFieldMeta(
    type: TplCfgTypes,
    fieldKey: string,
  ): { name: string; desc: DocumentFragment; rows: number } {
    if (type === "note") {
      const key = fieldKey as keyof Templates<"note">;
      const phs = NoteViewKeys[key].map((v) => `{{${v}}}`);
      switch (key) {
        case "body":
          return {
            name: t("settings.tpl_cfg.templates_name.note_body"),
            desc: this.createTemplateDesc(
              t("settings.tpl_cfg.templates_desc.note_body"),
              ["{{> Comments}}", "{{> CmtBreak}}", ...phs],
            ),
            rows: 8,
          };
        case "comment":
          return {
            name: t("settings.tpl_cfg.templates_name.note_comment"),
            desc: this.createTemplateDesc(
              t("settings.tpl_cfg.templates_desc.note_comment"),
              ["{{.}}", ...phs],
            ),
            rows: 4,
          };
        case "cmt_linked":
          return {
            name: t("settings.tpl_cfg.templates_name.note_cmt_linked"),
            desc: this.createTemplateDesc(
              t("settings.tpl_cfg.templates_desc.note_cmt_linked"),
              phs,
            ),
            rows: 4,
          };
        default:
          return assertNever(key);
      }
    }
    const key = fieldKey as keyof Templates<"toc">;
    const phs = TocViewKeys.map((v) => `{{${v}}}`);
    switch (key) {
      case "item":
        return {
          name: t("settings.tpl_cfg.templates_name.toc_item"),
          desc: this.createTemplateDesc(
            t("settings.tpl_cfg.templates_desc.toc_item"),
            phs,
          ),
          rows: 4,
        };
      default:
        return assertNever(key);
    }
  }

  private buildTemplatePage(
    type: TplCfgTypes,
    name: string,
    cfg: TplCfgRecs,
  ): SettingDefinitionPage {
    const isDefault = name === DEFAULT_TPL_NAME;
    const id = this.getOrCreateTemplateId({ type, cfg, isDefault });
    const prefix = `tpl:${id}`;

    const optionItems: SettingDefinitionItem[] = [];
    if (!isDefault) {
      optionItems.push({
        id: `${prefix}:name`,
        name: t("settings.tpl_cfg.name_label"),
        desc: t("settings.tpl_cfg.name_desc"),
        control: {
          type: "text",
          key: `${prefix}:name`,
          placeholder: "my-template",
          validate: (raw) => {
            const candidate = raw.trim();
            if (!candidate) {
              return t("settings.tpl_cfg.errors.empty_name");
            }
            const ref = this.tplRefs.get(id);
            if (!ref) return undefined;
            const current = this.getCurrentTemplateName(ref);
            const map = this.plugin.settings.templates[type].cfgs as Map<
              string,
              TplCfgRecs
            >;
            if (candidate !== current && map.has(candidate)) {
              return t("settings.tpl_cfg.errors.duplicate_name");
            }
            return undefined;
          },
        },
      });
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

    const templateItems: SettingDefinitionItem[] = Object.keys(
      cfg.templates,
    ).map((fieldKey) => {
      const meta = this.getTemplateFieldMeta(type, fieldKey);
      return {
        id: `${prefix}:field:${fieldKey}`,
        name: meta.name,
        desc: meta.desc,
        control: {
          type: "textarea",
          key: `${prefix}:field:${fieldKey}`,
          rows: meta.rows,
        },
      };
    });

    const groups: SettingDefinitionItem[] = [
      {
        type: "group",
        id: `${prefix}:options`,
        heading: t("settings.tpl_cfg.groups.options"),
        items: optionItems as SettingDefinitionGroup["items"],
      },
      {
        type: "group",
        id: `${prefix}:content`,
        heading: t("settings.tpl_cfg.groups.content"),
        items: templateItems as SettingDefinitionGroup["items"],
      },
      {
        type: "group",
        id: `${prefix}:actions`,
        heading: t("settings.tpl_cfg.groups.actions"),
        items: [
          {
            id: `${prefix}:preview`,
            name: t("settings.tpl_cfg.preview_name"),
            desc: t("settings.tpl_cfg.preview_desc"),
            action: () => {
              const ref = this.tplRefs.get(id);
              const currentName = ref
                ? this.getCurrentTemplateName(ref)
                : name;
              if (!currentName) return;
              void this.plugin.mnHandler
                .previewWith(type, currentName)
                .then((preview) => {
                  if (preview) {
                    new PreviewModal(this.app, currentName, preview).open();
                  } else if (typeof preview === "string") {
                    new Notice(t("notice.preview_empty"));
                  }
                });
            },
          },
        ],
      },
    ];

    return {
      type: "page",
      id,
      name,
      desc: isDefault ? t("settings.tpl_cfg.default_desc") : undefined,
      displayValue: () => getTemplateStatus(cfg),
      items: groups,
    };
  }

  private buildTemplateSection(type: TplCfgTypes): SettingDefinitionItem[] {
    const map = this.plugin.settings.templates[type].cfgs as Map<
      string,
      TplCfgRecs
    >;
    const defaultCfg = map.get(DEFAULT_TPL_NAME);
    const customEntries = Array.from(map.entries()).filter(
      ([name]) => name !== DEFAULT_TPL_NAME,
    );
    const heading = t(`settings.tpl_cfg.headings.${type}`);

    const defaultItems: SettingDefinitionPage[] = defaultCfg
      ? [this.buildTemplatePage(type, DEFAULT_TPL_NAME, defaultCfg)]
      : [];

    const customItems: SettingDefinitionPage[] = customEntries.map(
      ([name, cfg]) => this.buildTemplatePage(type, name, cfg),
    );

    const items: SettingDefinitionItem[] = [];
    if (defaultItems.length > 0) {
      items.push({
        type: "group",
        id: `tpl-default-${type}`,
        heading,
        items: defaultItems,
      });
    }

    items.push({
      type: "list",
      id: `tpl-custom-${type}`,
      heading:
        defaultItems.length > 0
          ? t("settings.tpl_cfg.custom_heading")
          : heading,
      emptyState: t("settings.tpl_cfg.empty_custom"),
      items: customItems,
      addItem: {
        name: t("settings.tpl_cfg.add_new"),
        action: () => {
          const fallback =
            DEFAULT_SETTINGS.templates[type].cfgs.get(DEFAULT_TPL_NAME);
          if (!fallback) return;
          const newName = getNextTemplateName(map);
          map.set(newName, cloneDeep(fallback));
          void this.plugin.saveSettings();
          this.update();
        },
      },
      onDelete: (index) => {
        const target = customEntries[index];
        if (!target) return;
        const [targetName] = target;
        map.delete(targetName);
        void this.plugin.saveSettings();
        this.update();
      },
    });

    return items;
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
      ...this.buildTemplateSection("note"),
      ...this.buildTemplateSection("toc"),
      this.buildVideoSection(),
    ];
  }

  override getControlValue(key: string): unknown {
    if (key === "defaultDateFormat") {
      return this.plugin.settings.defaultDateFormat;
    }

    if (key.startsWith("tpl:")) {
      const [, id, prop, fieldKey] = key.split(":");
      if (!id || !prop) return undefined;
      const ref = this.tplRefs.get(id);
      if (!ref) return undefined;

      switch (prop) {
        case "name":
          return this.getCurrentTemplateName(ref) ?? "";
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
        case "field": {
          if (!fieldKey) return "";
          const templates = ref.cfg.templates as Record<string, string>;
          return templates[fieldKey] ?? "";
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
      const [, id, prop, fieldKey] = key.split(":");
      if (!id || !prop) return;
      const ref = this.tplRefs.get(id);
      if (!ref) return;

      switch (prop) {
        case "name": {
          if (ref.isDefault || typeof value !== "string") return;
          const nextName = value.trim();
          const currentName = this.getCurrentTemplateName(ref);
          const map = this.plugin.settings.templates[ref.type].cfgs as Map<
            string,
            TplCfgRecs
          >;
          if (
            !nextName ||
            !currentName ||
            nextName === currentName ||
            map.has(nextName)
          ) {
            return;
          }
          renameMapKey(map, currentName, nextName);
          await this.plugin.saveSettings();
          return;
        }
        case "pin":
          if (typeof value === "boolean") {
            ref.cfg.pin = value;
            await this.plugin.saveSettings();
          }
          return;
        case "cmd":
          if (typeof value === "boolean") {
            ref.cfg.cmd = value;
            await this.plugin.saveSettings();
          }
          return;
        case "indentAuto":
          if (ref.type === "toc" && typeof value === "boolean") {
            (ref.cfg as TplCfgRec<"toc">).indentChar = value ? true : "";
            await this.plugin.saveSettings();
            this.update();
          }
          return;
        case "indentCustom":
          if (ref.type === "toc" && typeof value === "string") {
            (ref.cfg as TplCfgRec<"toc">).indentChar = value;
            await this.plugin.saveSettings();
          }
          return;
        case "field":
          if (fieldKey && typeof value === "string") {
            const templates = ref.cfg.templates as Record<string, string>;
            templates[fieldKey] = value;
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
