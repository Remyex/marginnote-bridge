import Text from "./text";

export default class Excerpt {
  constructor(
    private textFirst: boolean,
    public Text: Text | undefined,
    public Pic: string | undefined,
  ) {}

  get PicFirst(): Excerpt {
    return new Excerpt(false, this.Text, this.Pic);
  }
  /** textFirst = true */
  get TextFirst(): Excerpt {
    return new Excerpt(true, this.Text, this.Pic);
  }
  toString(): string {
    if (!this.Text && !this.Pic) return "";

    return (
      (this.textFirst ? this.Text ?? this.Pic : this.Pic ?? this.Text) as
        | Text
        | string
    ).toString();
  }
}
