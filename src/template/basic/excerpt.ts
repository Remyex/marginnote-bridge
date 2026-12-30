import Text from "./text";

export default class Excerpt {
  constructor(
    private textFirst: boolean,
    public Text: Text | undefined,
    public Pic: string | undefined,
    private readonly missingPic = false,
  ) {}

  get PicFirst(): Excerpt {
    return new Excerpt(false, this.Text, this.Pic, this.missingPic);
  }
  /** textFirst = true */
  get TextFirst(): Excerpt {
    return new Excerpt(true, this.Text, this.Pic, this.missingPic);
  }
  toString(): string {
    if (!this.Text && !this.Pic) return "";

    if (this.missingPic && this.Text) {
      return this.Text.toString();
    }

    return (
      (this.textFirst ? this.Text ?? this.Pic : this.Pic ?? this.Text) as
        | Text
        | string
    ).toString();
  }
}
