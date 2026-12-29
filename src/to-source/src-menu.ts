import { Menu } from "obsidian";

interface SourceObject {
  [key: string]: unknown;
  url: string;
}

interface Sources {
  [book: string]: SourceObject | string;
}

const isRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === "object" && val !== null;

export const isObjSrc = (obj: unknown): obj is Sources => {
  if (!isRecord(obj)) return false;
  let hasProp = false;
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      hasProp = true;
      const entry = obj[key];
      if (
        !(
          typeof entry === "string" ||
          (isRecord(entry) && typeof entry.url === "string")
        )
      )
        return false;
    }
  }
  return hasProp;
};

const getSrcMenu = (sources: unknown): Menu | null => {
  if (isObjSrc(sources)) {
    const menu = new Menu();
    for (const key in sources) {
      if (Object.prototype.hasOwnProperty.call(sources, key)) {
        const docName = key;
        const info = sources[key];
        if (!info) continue;
        const url = typeof info === "string" ? info : info.url;
        menu.addItem((item) => {
          item
            .setIcon(
              url.startsWith("marginnote4app") ? "mn-fill-color" : "link",
            )
            .setTitle(docName)
            .onClick(() => window.open(url));
        });
      }
    }
    menu.select(0);
    return menu;
  }
  return null;
};

export default getSrcMenu;
