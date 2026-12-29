import { MarkdownView } from "obsidian";

import MNComp from "../main";
import getSrcMenu, { isObjSrc } from "./src-menu";

const getViewSrc = (plugin: MNComp) => {
  const view = plugin.app.workspace.getActiveViewOfType(MarkdownView);
  if (!view?.file) return null;
  const sources: unknown = plugin.app.metadataCache.getFileCache(view.file)
    ?.frontmatter?.sources;
  if (sources) {
    return { view, sources };
  }
  return null;
};

const addSrcCommand = (plugin: MNComp) => {
  plugin.addCommand({
    id: "open-src",
    name: "Open Source Link",
    checkCallback: (checking) => {
      const viewSrc = getViewSrc(plugin);
      if (checking) {
        return !!(viewSrc && isObjSrc(viewSrc.sources));
      }
      if (viewSrc && isObjSrc(viewSrc.sources)) {
        const { view, sources } = viewSrc;
        const keys = Object.keys(sources);
        if (keys.length === 1 && keys[0] !== undefined) {
          const entry = sources[keys[0]];
          const url = typeof entry === "string" ? entry : entry?.url;
          if (url) window.open(url);
        } else {
          const { x, y } = view.contentEl.getBoundingClientRect();
          getSrcMenu(sources)?.showAtPosition({ x, y });
        }
      }
      return false;
    },
  });
};

export default addSrcCommand;
