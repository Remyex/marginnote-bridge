export default class Link {
  private _mnUrl: { id: string; linkTo: "notebook" | "note" } | string;
  constructor(
    mnUrl: { id: string; linkTo?: "notebook" | "note" } | string,
    private config?: {
      linktext?: string;
    },
  ) {
    if (typeof mnUrl !== "string") mnUrl.linkTo = mnUrl.linkTo ?? "note";
    this._mnUrl = mnUrl as Link["_mnUrl"];
  }
  static getInst(
    urlOrInfo:
      | { id: string | undefined; linkTo?: "notebook" | "note" }
      | string,
    config?: {
      linktext?: string;
    },
  ): Link | undefined {
    if (typeof urlOrInfo === "string") {
      return new Link(urlOrInfo, config);
    }
    return urlOrInfo.id
      ? new Link({ id: urlOrInfo.id, linkTo: urlOrInfo.linkTo }, config)
      : undefined;
  }

  private get linktext(): string {
    return this.config?.linktext ?? "";
  }

  get Url(): string {
    return typeof this._mnUrl === "string"
      ? this._mnUrl
      : Link.getUrl(this._mnUrl.id, this._mnUrl.linkTo);
  }
  get Bare(): string {
    return `<${this.Url}>`;
  }
  get Inline(): string {
    return this.linktext ? `[${this.linktext}](${this.Url})` : `[ ](${this.Url})`;
  }
  toString() {
    return this.Inline;
  }

  static getUrl(id: string, linkTo: "notebook" | "note" = "note") {
    return `marginnote4app://${linkTo}/${id}`;
  }
}
