import srcButton from "./controls/heading-src";
import MNComp from "./main";
import addSrcCommand from "./to-source/src-cmd";

const setupToSrcTools = (plugin: MNComp) => {
  addSrcCommand(plugin);
  plugin.registerMarkdownPostProcessor(srcButton(plugin.app));
};

export default setupToSrcTools;
