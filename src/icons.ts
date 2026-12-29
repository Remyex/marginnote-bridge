import "./icon.less";

import mnFill from "../assets/mn-fill.svg";
import type { addIcon } from "obsidian";

const NO_SVG_TAG = /<\/?svg([^>])*>/gm;

const icons = [["mn-fill", mnFill.replace(NO_SVG_TAG, "")]] as [
  id: string,
  svgRaw: string,
][];

export default icons as Parameters<typeof addIcon>[];
