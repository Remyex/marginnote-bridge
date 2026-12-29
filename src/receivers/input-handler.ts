import {
  checkVersion,
  isDataFromMN,
  JsonToObj,
  ReturnBody,
  ReturnBody_Note,
  UrlToObj,
} from "@aidenlx/obsidian-bridge";
import assertNever from "assert-never";
import equal from "fast-deep-equal/es6";
import { EventRef, Events, Notice, Platform, Plugin } from "obsidian";
import { ObsidianProtocolData } from "obsidian";

import { OBBRIDGE_MIN_VERSION } from "../misc";

const RECIEVED_FLAG = "<!--MN_LINK_RECIEVED--->";

type DesktopClipboard = {
  readText: () => string | Promise<string>;
};

type CbInfo = {
  /** 0 when not watching */
  intervalId: number;
  instance: DesktopClipboard | null;
};
type UrlInfo = {
  /** trigger changed event */
  autoPasteRef: EventRef | null;
  paramsCache: ObsidianProtocolData | null;
};
const isCbInfo = (info: InputListener["info"]): info is CbInfo =>
  typeof (info as CbInfo).intervalId === "number";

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

  /** only used for auto paste */
  private lastValue: {
    raw: string | ObsidianProtocolData;
    body: ReturnBody | null;
  } | null = null;
  private isInit = true;
  private desktopCache: { raw: string; body: ReturnBody | null } | null = null;
  private isPolling = false;
  private listenersInitialized = false;

  /**
   * @param immediate emit event immediately after calling start()
   */
  constructor(
    private plugin: Plugin,
    public timeInterval = 500,
    public immediate = false,
  ) {
    super();
    plugin.register(this.destroy.bind(this));
    if (Platform.isDesktopApp && !Platform.isMobile) {
      this.info = { instance: resolveElectronClipboard(), intervalId: 0 };
    } else {
      this.info = { autoPasteRef: null, paramsCache: null };
      // insert recieved flag to clipboard and save val to cache
      this.on("url-recieved", (params) => {
        if (!this.info || isCbInfo(this.info))
          console.error(
            "url-recieved triggered with invaild info, %o",
            this.info,
          );
        else {
          this.info.paramsCache = params;
          void navigator.clipboard.writeText(RECIEVED_FLAG);
        }
      });
    }
  }

  init(): void {
    if (this.listenersInitialized || !isCbInfo(this.info)) return;
    this.listenersInitialized = true;
    this.plugin.registerDomEvent(window, "focus", () => {
      void this.refreshDesktopCache(true);
    });
    this.plugin.registerDomEvent(document, "copy", () => {
      window.setTimeout(() => void this.refreshDesktopCache(false), 50);
    });
    this.plugin.registerDomEvent(document, "cut", () => {
      window.setTimeout(() => void this.refreshDesktopCache(false), 50);
    });
    void this.refreshDesktopCache(false);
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

  private updateDesktopCache(raw: string, silent = false): ReturnBody | null {
    if (this.desktopCache && this.desktopCache.raw === raw) {
      return this.desktopCache.body;
    }
    const body = this.parse(raw, silent);
    this.desktopCache = { raw, body };
    return body;
  }

  private async refreshDesktopCache(triggerAutoPaste: boolean): Promise<void> {
    const text = await this.readClipboardText();
    if (text === null) return;
    this.updateDesktopCache(text, true);
    if (triggerAutoPaste && this._watching) {
      this.tryTriggerChange(text);
    }
  }

  checkIsMNData(input: ClipboardEvent | string): boolean {
    const text =
      typeof input === "string" ? input : input.clipboardData?.getData("text");
    if (isCbInfo(this.info)) return !!text && isDataFromMN(text);
    else if (this.info === undefined) return false;
    else return !!text && text === RECIEVED_FLAG;
  }

  parseClipboardEvent(evt: ClipboardEvent): ReturnBody | null {
    const text = evt.clipboardData?.getData("text");
    if (!text || this.info === undefined) return null;
    if (isCbInfo(this.info)) {
      const body = this.parse(text, false);
      this.desktopCache = { raw: text, body };
      return body;
    } else if (text === RECIEVED_FLAG) {
      if (this.info.paramsCache)
        return this.parse(this.info.paramsCache, false);
      new Notice("flag in clipboard, no cache in info");
      return null;
    }
    return null;
  }

  readFromInputSync(): ReturnBody | null {
    if (!this.info || !isCbInfo(this.info)) return null;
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
    if (this.info === undefined) {
      console.error("Call InputListener before init");
      return false;
    } else if (isCbInfo(this.info)) {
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
    } else {
      return !!this.info.paramsCache;
    }
  }

  /** read from clipboard/cache */
  async readFromInput(): Promise<ReturnBody | null> {
    if (this.info === undefined) {
      console.error("Call InputListener before init");
      return null;
    } else if (isCbInfo(this.info)) {
      const text = await this.readClipboardText();
      if (!text) return null;
      const body = this.parse(text, false);
      this.desktopCache = { raw: text, body };
      return body;
    } else {
      const cbText = await this.readClipboardText();
      if (cbText === RECIEVED_FLAG) {
        if (this.info.paramsCache)
          return this.parse(this.info.paramsCache, false);
        else {
          new Notice("flag in clipboard, no cache in info");
          return null;
        }
      } else return null;
    }
  }
  /**
   * @returns null if invaild
   */
  private parse(
    src: string | ObsidianProtocolData,
    silent = false,
  ): ReturnBody | null {
    const result = typeof src === "string" ? JsonToObj(src) : UrlToObj(src);
    if (!result) return null;
    const verCompare = checkVersion(result[0], OBBRIDGE_MIN_VERSION);
    if (verCompare === null) {
      if (!silent) {
        new Notice(`Unable to compare version: ${result[0]}`);
        console.error("Unable to compare version in %o", result);
      }
      return null;
    } else if (verCompare < 0) {
      if (!silent) {
        new Notice(
          `Please Upgrade Obsidian Bridge to v${OBBRIDGE_MIN_VERSION} or Higher`,
        );
      }
      return null;
    } else return result[1];
  }

  private _watching = false;
  public get autoPaste(): boolean {
    return this._watching;
  }
  public set autoPaste(v: boolean) {
    v ? this.start() : this.stop();
  }

  // refs: EventRef[] = [];
  on(
    name: "url-recieved",
    callback: (params: ObsidianProtocolData) => void,
  ): EventRef;
  on(name: "changed", callback: (data: ReturnBody) => void): EventRef;
  on(name: string, callback: (...data: any[]) => any, ctx?: any): EventRef {
    return super.on(name, callback, ctx);
  }
  trigger(name: "url-recieved", params: ObsidianProtocolData): void;
  trigger(name: "changed", data: ReturnBody): void;
  trigger(name: string, ...data: unknown[]): void {
    if (name !== "url-recieved" || isDataFromMN(data[0] as ObsidianProtocolData))
      super.trigger(name, ...data);
  }

  /**
   * Start watching for the clipboard changes
   */
  start(): void {
    this._watching = true;
    if (isCbInfo(this.info)) {
      const info = this.info;
      if (info.intervalId !== 0) return;
      this.isInit = true;
      info.intervalId = window.setInterval(() => {
        if (this.isPolling) return;
        this.isPolling = true;
        void (async () => {
          try {
            const text = await this.readClipboardText();
            if (text !== null && this._watching) {
              this.updateDesktopCache(text, true);
              this.tryTriggerChange(text);
            }
          } finally {
            this.isPolling = false;
          }
        })();
      }, this.timeInterval);
    } else {
      this.info.autoPasteRef = this.on("url-recieved", this.tryTriggerChange);
      this.isInit = false;
    }
  }

  /**
   * @returns ReturnBody if updated successfully, null if the same/invaild
   */
  private tryUpdateLastValue(raw: string | ObsidianProtocolData): {
    body: ReturnBody;
    sameData: boolean /** same data, but different timestamp */;
  } | null {
    /**
     * save if given body param not null
     * @returns given param body
     */
    const save = <T extends ReturnBody | null>(
      body: T,
      sameData = false,
    ): { body: NonNullable<T>; sameData: boolean } | null => {
      this.lastValue = { raw, body };
      return body ? { body, sameData } : null;
    };
    const saveRaw = () => ((this.lastValue = { raw, body: null }), null);

    if (this.lastValue && raw === this.lastValue.raw) {
      return null;
    } else if (!this.lastValue || !this.lastValue.body) {
      const body = this.parse(raw);
      return save(body);
    } else {
      const body = this.parse(raw);
      if (!body) return saveRaw();
      if (body.type !== this.lastValue.body.type) return save(body);

      let isEqual: boolean;
      switch (body.type) {
        case "note":
        case "toc":
          isEqual =
            body.data.noteId ===
              (this.lastValue.body as ReturnBody_Note).data.noteId ||
            equal(body.data, this.lastValue.body.data);
          break;
        case "sel":
          isEqual = equal(body.data, this.lastValue.body.data);
          break;
        default:
          assertNever(body);
      }
      return isEqual ? save(body, true) : save(body);
    }
  }

  /** toggle true once triggered "changed" evt, enable same data filter */
  private noMoreSameDataAllowed = false;
  private tryTriggerChange = (raw: string | ObsidianProtocolData) => {
    const result = this.tryUpdateLastValue(raw);
    if (!result) {
      // if clipboard data not saved in lastValue, toggle init false
      if ((!this.lastValue || !this.lastValue.body) && this.isInit)
        this.isInit = false;
      return;
    }
    const { body, sameData } = result;
    if (
      !(!this.immediate && this.isInit) &&
      (!this.noMoreSameDataAllowed || !sameData)
    ) {
      this.trigger("changed", body);
      if (!this.noMoreSameDataAllowed) this.noMoreSameDataAllowed = true;
    }
    if (this.isInit) this.isInit = false;
  };

  /**
   * Stop watching
   */
  stop(): void {
    this._watching = false;
    if (isCbInfo(this.info)) {
      if (this.info.intervalId !== undefined) {
        window.clearInterval(this.info.intervalId);
        this.info.intervalId = 0;
        // this.refs.forEach((ref) => this.offref(ref));
        this.lastValue = null;
        this.noMoreSameDataAllowed = false;
        this.isPolling = false;
      }
    } else {
      this.info.autoPasteRef && this.offref(this.info.autoPasteRef);
      this.info.autoPasteRef = null;
    }
  }

  destroy() {
    this.stop();
  }
}
