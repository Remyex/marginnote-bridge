import Link from "./link";
import Text from "./text";

export default class Comment {
  private readonly link: Link | undefined = undefined;
  constructor(
    private content: Text | string | Link | undefined,
    srcNoteId?: string,
  ) {
    if (srcNoteId) this.link = Link.getInst({ id: srcNoteId });
  }

  get isRegular(): true {
    return true;
  }
  get isLink(): boolean {
    return this.content instanceof Link;
  }
  get Text(): Text | undefined {
    return this.content instanceof Text ? this.content : undefined;
  }
  get RefLink(): Link | undefined {
    return this.content instanceof Link ? this.content : undefined;
  }
  get Media(): string | undefined {
    return typeof this.content === "string" ? this.content : undefined;
  }
  get Link(): Link | undefined {
    return this.link;
  }

  toString(): string {
    return this.content?.toString() ?? "";
  }
}
