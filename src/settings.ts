import { cloneDeep } from "lodash-es";

import MNComp from "./main";
import TemplateSettings, {
  ExtParams,
  Templates,
  TplCfgTypes,
} from "./typings/tpl-cfg";

export type MNCompSettings = {
  defaultDateFormat: string;
} & {
  [K in keyof PatchJSON]: PatchJSON[K]["src"];
};
interface VideoMapInfo {
  srcName: string;
  customName?: string;
  // Path/Url
  mapTo: string;
}

interface PatchJSON {
  videoMap: {
    src: Map<string, VideoMapInfo>;
    json: Record<string, VideoMapInfo>;
  };
  templates: TemplateSettings;
}

export const DEFAULT_TPL_NAME = "default";

const getDefault = <T extends TplCfgTypes>(
  templates: Templates<T>,
  extra: ExtParams<T>,
) => ({
  cfgs: new Map([[DEFAULT_TPL_NAME, { templates, ...extra }]]),
});

export const DEFAULT_SETTINGS: MNCompSettings = {
  defaultDateFormat: "YY-MM-DD HH:mm",
  templates: {
    note: getDefault<"note">(
      {
        body: "\n{{#Title}}\n## {{.}}\n\n{{/Title}}{{Excerpt}}{{Link}}{{> CmtBreak}}{{> Comments}}\n",
        comment: "> - {{.}}\n",
        cmt_linked: "> - {{Excerpt}}{{Link}}\n",
      },
      { pin: true, cmd: true },
    ),
    toc: getDefault<"toc">(
      {
        item: `- {{Summary}} {{Link}}`,
      },
      { pin: true, indentChar: true, cmd: true },
    ),
  },
  videoMap: new Map<string, VideoMapInfo>(),
};

type SerializedMNCompSettings = {
  defaultDateFormat: string;
} & {
  [K in keyof PatchJSON]: PatchJSON[K]["json"];
};

type CvtMap = {
  [K in keyof PatchJSON]: {
    fromJSON: (json: PatchJSON[K]["json"]) => PatchJSON[K]["src"];
    toJSON: (src: PatchJSON[K]["src"]) => PatchJSON[K]["json"];
  };
};

const cvtFunc: CvtMap = {
  videoMap: {
    toJSON: (src) => Object.fromEntries(src),
    fromJSON: (json) => new Map(Object.entries(json)),
  },
  templates: {
    toJSON: (src) => {
      const result: Record<string, { cfgs: Record<string, unknown> }> = {};
      for (const cfgType of Object.keys(
        DEFAULT_SETTINGS.templates,
      ) as TplCfgTypes[]) {
        const entry = src[cfgType];
        if (!entry?.cfgs || !(entry.cfgs instanceof Map)) continue;
        const cfgsObj: Record<string, unknown> = {};
        for (const [k, v] of entry.cfgs) {
          cfgsObj[k] = cloneDeep(v);
        }
        result[cfgType] = {
          ...cloneDeep(entry),
          cfgs: cfgsObj,
        };
      }
      return result as unknown as TemplateSettings["json"];
    },
    fromJSON: (json) => {
      const record = json as unknown as Record<
        string,
        { cfgs: Record<string, unknown> }
      >;
      const result: Record<string, { cfgs: Map<string, unknown> }> = {};
      for (const cfgType of Object.keys(record)) {
        if (!(cfgType in DEFAULT_SETTINGS.templates)) {
          console.warn(
            "Unexpected template config type %s found, skipping",
            cfgType,
          );
          continue;
        }
        const typedKey = cfgType as TplCfgTypes;
        const rawEntry = record[cfgType];
        if (!rawEntry?.cfgs || typeof rawEntry.cfgs !== "object") continue;
        const map = new Map<string, unknown>(Object.entries(rawEntry.cfgs));
        const defaultTpl =
          DEFAULT_SETTINGS.templates[typedKey].cfgs.get(DEFAULT_TPL_NAME);

        map.forEach((val, key) => {
          const entry =
            typeof val === "object" && val !== null
              ? (val as Record<string, unknown>)
              : {};
          const rawTemplates =
            typeof entry.templates === "object" && entry.templates !== null
              ? (entry.templates as Record<string, unknown>)
              : {};
          map.set(key, {
            ...cloneDeep(defaultTpl),
            ...entry,
            templates: {
              ...defaultTpl?.templates,
              ...rawTemplates,
            },
          });
        });
        // Add default template to json if not specified in config file
        if (!map.has(DEFAULT_TPL_NAME) && defaultTpl) {
          map.set(DEFAULT_TPL_NAME, cloneDeep(defaultTpl));
        }
        result[cfgType] = { ...rawEntry, cfgs: map };
      }
      for (const cfgType of Object.keys(
        DEFAULT_SETTINGS.templates,
      ) as TplCfgTypes[]) {
        if (!result[cfgType]) {
          result[cfgType] = cloneDeep(DEFAULT_SETTINGS.templates[cfgType]);
        }
      }
      return result as unknown as TemplateSettings["src"];
    },
  },
};

export async function loadSettings(this: MNComp) {
  const defaults = cloneDeep(DEFAULT_SETTINGS);
  const raw = (await this.loadData()) as Partial<
    Record<keyof MNCompSettings, unknown>
  > | null;
  if (raw) {
    const videoMap =
      raw.videoMap && typeof raw.videoMap === "object"
        ? cvtFunc.videoMap.fromJSON(
            raw.videoMap as PatchJSON["videoMap"]["json"],
          )
        : defaults.videoMap;
    const templates =
      raw.templates && typeof raw.templates === "object"
        ? cvtFunc.templates.fromJSON(
            raw.templates as PatchJSON["templates"]["json"],
          )
        : defaults.templates;
    const defaultDateFormat =
      typeof raw.defaultDateFormat === "string"
        ? raw.defaultDateFormat
        : defaults.defaultDateFormat;
    this.settings = {
      defaultDateFormat,
      videoMap,
      templates,
    };
  } else {
    this.settings = defaults;
  }
}

export function serializeSettings(
  src: MNCompSettings,
): SerializedMNCompSettings {
  return {
    defaultDateFormat: src.defaultDateFormat,
    videoMap: cvtFunc.videoMap.toJSON(src.videoMap),
    templates: cvtFunc.templates.toJSON(src.templates),
  };
}

interface SaveQueueState {
  inFlight: Promise<void> | null;
  pending: boolean;
}

const saveQueues = new WeakMap<MNComp, SaveQueueState>();

export async function saveSettings(this: MNComp) {
  let state = saveQueues.get(this);
  if (!state) {
    state = { inFlight: null, pending: false };
    saveQueues.set(this, state);
  }
  state.pending = true;
  if (state.inFlight) {
    await state.inFlight;
    return;
  }

  const run = async () => {
    try {
      while (state.pending) {
        state.pending = false;
        await this.saveData(serializeSettings(this.settings));
      }
    } finally {
      state.inFlight = null;
    }
  };

  state.inFlight = run();
  await state.inFlight;
}
