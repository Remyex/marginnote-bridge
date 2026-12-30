import {
  checkVersion,
  isDataFromMN,
  JsonToObj,
  UrlToObj,
} from "@aidenlx/obsidian-bridge";
import {
  EventRef,
  Events,
  Notice,
  ObsidianProtocolData,
  Platform,
  Plugin,
} from "obsidian";

import t from "../lang/helper";
import { OBBRIDGE_MIN_VERSION } from "../misc";
import { SupportedReturnBody } from "../typings/tpl-cfg";

const RECIEVED_FLAG = "<!--MN_LINK_RECIEVED--->";

type DesktopClipboard = {
  readText: () => string | Promise<string>;
};

type CbInfo = {
  kind: "clipboard";
  instance: DesktopClipboard | null;
};
type UrlInfo = {
  kind: "url";
  paramsCache: ObsidianProtocolData | null;
};
const isCbInfo = (info: InputListener["info"]): info is CbInfo =>
  info.kind === "clipboard";

const resolveElectronClipboard = (): DesktopClipboard | null => {
  const nodeRequire = (
    window as unknown as { require?: (id: string) => unknown }
  ).require;
  if (typeof nodeRequire !== "function") return null;
  try {
    const electron = nodeRequire("electron") as {
      clipboard?: DesktopClipboard;
      remote?: { clipboard?: DesktopClipboard };
    };
    if (typeof electron?.clipboard?.readText === "function") {
      return electron.clipboard;
    }
    if (typeof electron?.remote?.clipboard?.readText === "function") {
      return electron.remote.clipboard;
    }
  } catch {
    // Electron module unavailable or restricted; try @electron/remote below
  }
  try {
    const remote = nodeRequire("@electron/remote") as
      | { clipboard?: DesktopClipboard }
      | undefined;
    if (typeof remote?.clipboard?.readText === "function") {
      return remote.clipboard;
    }
  } catch {
    // @electron/remote unavailable; fall back to navigator.clipboard
  }
  return null;
};

export default class InputListener extends Events {
  info: CbInfo | UrlInfo;

  private desktopCache: {
    raw: string;
    body: SupportedReturnBody | null;
  } | null = null;
  private listenersInitialized = false;

  constructor(private plugin: Plugin) {
    super();
    if (Platform.isDesktopApp && !Platform.isMobile) {
      this.info = { kind: "clipboard", instance: resolveElectronClipboard() };
    } else {
      this.info = { kind: "url", paramsCache: null };
      // insert recieved flag to clipboard and save val to cache
      this.on("url-recieved", (params) => {
        if (!isCbInfo(this.info)) {
          this.info.paramsCache = params;
          if (navigator.clipboard?.writeText) {
            void navigator.clipboard
              .writeText(RECIEVED_FLAG)
              .catch((error) => {
                console.error("Failed to write clipboard flag:", error);
              });
          }
        } else {
          console.error(
            "url-recieved triggered with invaild info, %o",
            this.info,
          );
        }
      });
    }
  }

  init(): void {
    if (this.listenersInitialized || !isCbInfo(this.info)) return;
    this.listenersInitialized = true;
    this.plugin.registerDomEvent(window, "focus", () => {
      void this.refreshDesktopCache();
    });
    this.plugin.registerDomEvent(document, "copy", () => {
      window.setTimeout(() => void this.refreshDesktopCache(), 50);
    });
    this.plugin.registerDomEvent(document, "cut", () => {
      window.setTimeout(() => void this.refreshDesktopCache(), 50);
    });
    void this.refreshDesktopCache();
  }

  private async readClipboardText(): Promise<string | null> {
    if (isCbInfo(this.info) && this.info.instance) {
      try {
        return await this.info.instance.readText();
      } catch {
        // Fall back to Web Clipboard API below
      }
    }
    if (!navigator.clipboard?.readText) return null;
    try {
      return await navigator.clipboard.readText();
    } catch (error) {
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        return null;
      }
      console.error("Failed to read clipboard text:", error);
      return null;
    }
  }

  private updateDesktopCache(
    raw: string,
    silent = false,
  ): SupportedReturnBody | null {
    if (this.desktopCache && this.desktopCache.raw === raw) {
      return this.desktopCache.body;
    }
    const body = this.parse(raw, silent);
    this.desktopCache = { raw, body };
    return body;
  }

  private async refreshDesktopCache(): Promise<void> {
    const text = await this.readClipboardText();
    if (text === null) return;
    this.updateDesktopCache(text, true);
  }

  checkIsMNData(input: ClipboardEvent | string): boolean {
    const text =
      typeof input === "string" ? input : input.clipboardData?.getData("text");
    if (isCbInfo(this.info)) return !!text && isDataFromMN(text);
    return !!text && text === RECIEVED_FLAG;
  }

  parseClipboardEvent(evt: ClipboardEvent): SupportedReturnBody | null {
    const text = evt.clipboardData?.getData("text");
    if (!text) return null;
    if (isCbInfo(this.info)) {
      const body = this.parse(text, false);
      this.desktopCache = { raw: text, body };
      return body;
    }
    if (text === RECIEVED_FLAG) {
      if (this.info.paramsCache)
        return this.parse(this.info.paramsCache, false);
      new Notice("Flag in clipboard, no cache in info");
      return null;
    }
    return null;
  }

  readFromInputSync(): SupportedReturnBody | null {
    if (!isCbInfo(this.info)) return null;
    if (this.info.instance) {
      try {
        const res = this.info.instance.readText();
        if (typeof res === "string") {
          return this.updateDesktopCache(res, true);
        }
        void res
          .then((text) => {
            if (typeof text === "string") {
              this.updateDesktopCache(text, true);
            }
          })
          .catch(() => undefined);
        return this.desktopCache?.body ?? null;
      } catch {
        return this.desktopCache?.body ?? null;
      }
    }
    return this.desktopCache?.body ?? null;
  }

  isDataAvailable(): boolean {
    if (isCbInfo(this.info)) {
      if (this.info.instance) {
        try {
          const res = this.info.instance.readText();
          return typeof res === "string"
            ? this.checkIsMNData(res)
            : !!this.desktopCache?.body;
        } catch {
          return !!this.desktopCache?.body;
        }
      }
      return !!this.desktopCache?.body;
    }
    return !!this.info.paramsCache;
  }

  /** read from clipboard/cache */
  async readFromInput(silent = false): Promise<SupportedReturnBody | null> {
    if (isCbInfo(this.info)) {
      const text = await this.readClipboardText();
      if (text === null) return null;
      if (silent && this.desktopCache?.raw === text) {
        return this.desktopCache.body;
      }
      if (!text) {
        this.desktopCache = { raw: "", body: null };
        return null;
      }
      const body = this.parse(text, silent);
      this.desktopCache = { raw: text, body };
      return body;
    }
    const cbText = await this.readClipboardText();
    if (cbText === RECIEVED_FLAG) {
      if (this.info.paramsCache)
        return this.parse(this.info.paramsCache, silent);
      if (!silent) new Notice("Flag in clipboard, no cache in info");
      return null;
    }
    return null;
  }

  private parse(
    src: string | ObsidianProtocolData,
    silent = false,
  ): SupportedReturnBody | null {
    let result: ReturnType<typeof JsonToObj> = null;
    try {
      result = typeof src === "string" ? JsonToObj(src) : UrlToObj(src);
    } catch (error) {
      if (!silent) {
        new Notice(t("notice.error.invalid_payload"));
        console.error("Failed to parse MarginNote data:", error);
      }
      return null;
    }
    if (!result) return null;
    const verCompare = checkVersion(result[0], OBBRIDGE_MIN_VERSION);
    if (verCompare === null) {
      if (!silent) {
        new Notice(`Unable to compare version: ${result[0]}`);
        console.error("Unable to compare version in %o", result);
      }
      return null;
    }
    if (verCompare < 0) {
      if (!silent) {
        new Notice(
          `Please Upgrade Obsidian Bridge to v${OBBRIDGE_MIN_VERSION} or Higher`,
        );
      }
      return null;
    }
    if (result[1].type === "sel") {
      return null;
    }
    return result[1];
  }

  on(
    name: "url-recieved",
    callback: (params: ObsidianProtocolData) => void,
  ): EventRef;
  on(
    name: string,
    callback: (...data: unknown[]) => unknown,
    ctx?: unknown,
  ): EventRef;
  on(
    name: string,
    callback:
      | ((params: ObsidianProtocolData) => void)
      | ((...data: unknown[]) => unknown),
    ctx?: unknown,
  ): EventRef {
    return super.on(name, callback as (...data: unknown[]) => unknown, ctx);
  }
  trigger(name: "url-recieved", params: ObsidianProtocolData): void;
  trigger(name: string, ...data: unknown[]): void {
    if (name !== "url-recieved" || isDataFromMN(data[0] as ObsidianProtocolData))
      super.trigger(name, ...data);
  }
}
