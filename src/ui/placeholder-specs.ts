import { TplCfgTypes } from "../typings/tpl-cfg";

export type PlaceholderKind = "value" | "partial" | "section";

export interface PlaceholderSubItem {
  label: string;
  hint: string;
  insert?: string;
  wrap?: readonly [open: string, close: string];
  section?: string;
}

export interface PlaceholderSpec {
  label: string;
  hint: string;
  menuHint?: string;
  kind?: PlaceholderKind;
  insert?: string;
  wrap?: readonly [open: string, close: string];
  children?: PlaceholderSubItem[];
}

export interface PlaceholderGroup {
  label: string;
  items: PlaceholderSpec[];
}

export interface ScopedPlaceholderSection {
  id: string;
  label: string;
  hint: string;
  matchToken: string;
  headerItems: PlaceholderSpec[];
  groups: PlaceholderGroup[];
}

export interface PlaceholderCatalog {
  groups: PlaceholderGroup[];
  scoped?: ScopedPlaceholderSection;
}

const TITLE_SUB_ITEMS: PlaceholderSubItem[] = [
  {
    label: "{{Title}}",
    insert: "{{Title}}",
    hint: "Primary title (before first semicolon)",
    section: "parts",
  },
  {
    label: "{{Aliases}}",
    insert: "{{Aliases}}",
    hint: "Aliases after semicolons, formatted as [a, b]",
    section: "parts",
  },
  {
    label: "{{RawTitle}}",
    insert: "{{RawTitle}}",
    hint: "Full unmodified MarginNote title",
    section: "parts",
  },
];

const PAGE_SUB_ITEMS: PlaceholderSubItem[] = [
  {
    label: "{{Page}}",
    insert: "{{Page}}",
    hint: "Page number or range (e.g. 1 or 26-30)",
    section: "parts",
  },
  {
    label: "{{StartPage}}",
    insert: "{{StartPage}}",
    hint: "Starting page number only",
    section: "parts",
  },
  {
    label: "{{EndPage}}",
    insert: "{{EndPage}}",
    hint: "Ending page number only",
    section: "parts",
  },
];

const DOC_SUB_ITEMS: PlaceholderSubItem[] = [
  {
    label: "{{DocTitle}}",
    insert: "{{DocTitle}}",
    hint: "Source document title (without extension)",
    section: "doc",
  },
  {
    label: "{{DocMd5}}",
    insert: "{{DocMd5}}",
    hint: "Unique document hash (docMd5)",
    section: "doc",
  },
  {
    label: "{{FilePath}}",
    insert: "{{FilePath}}",
    hint: "Raw MarginNote document path",
    section: "doc",
  },
];

const ID_SUB_ITEMS: PlaceholderSubItem[] = [
  {
    label: "{{NoteId}}",
    insert: "{{NoteId}}",
    hint: "Unique MarginNote card ID (UUID)",
    section: "ids",
  },
  {
    label: "{{ShortNoteId}}",
    insert: "{{ShortNoteId}}",
    hint: "Last UUID segment after the final hyphen (display ID)",
    section: "ids",
  },
  {
    label: "{{OriginNoteId}}",
    insert: "{{OriginNoteId}}",
    hint: "Original source excerpt ID (when cloned/copied)",
    section: "ids",
  },
];

const ID_SHORT_SUB_ITEMS: PlaceholderSubItem[] = ID_SUB_ITEMS.slice(0, 2);

const DATE_SUB_ITEMS: PlaceholderSubItem[] = [
  {
    label: "{{Modified}}",
    insert: "{{Modified}}",
    hint: "Last modified date and time",
    section: "dates",
  },
  {
    label: "{{Created}}",
    insert: "{{Created}}",
    hint: "Creation date and time",
    section: "dates",
  },
];

const linkSubItems = (name: "Link" | "RefLink"): PlaceholderSubItem[] => [
  {
    label: `{{${name}}}`,
    insert: `{{${name}}}`,
    hint: "Default Markdown link: [ ](marginnote4app://...)",
    section: "formats",
  },
  {
    label: `{{${name}.Url}}`,
    insert: `{{${name}.Url}}`,
    hint: "Raw URL: marginnote4app://note/...",
    section: "formats",
  },
  {
    label: `{{${name}.Bare}}`,
    insert: `{{${name}.Bare}}`,
    hint: "Autolink: <marginnote4app://note/...>",
    section: "formats",
  },
  {
    label: `{{${name}.Inline}}`,
    insert: `{{${name}.Inline}}`,
    hint: `Alias of {{${name}}} (same output)`,
    section: "formats",
  },
];

const EXCERPT_SUB_ITEMS: PlaceholderSubItem[] = [
  {
    label: "{{Excerpt}}",
    insert: "{{Excerpt}}",
    hint: "Text or media according to MarginNote textFirst",
    section: "default",
  },
  {
    label: "{{Excerpt.Text}}",
    insert: "{{Excerpt.Text}}",
    hint: "Excerpt text only",
    section: "parts",
  },
  {
    label: "{{Excerpt.Pic}}",
    insert: "{{Excerpt.Pic}}",
    hint: "Image or video only (%% Missing image %% if missing)",
    section: "parts",
  },
  {
    label: "{{Excerpt.TextFirst}}",
    insert: "{{Excerpt.TextFirst}}",
    hint: "Prefer text over image/video",
    section: "order",
  },
  {
    label: "{{Excerpt.PicFirst}}",
    insert: "{{Excerpt.PicFirst}}",
    hint: "Prefer image/video over text",
    section: "order",
  },
];

const TEXT_SUB_ITEMS: PlaceholderSubItem[] = [
  {
    label: "{{Text}}",
    insert: "{{Text}}",
    hint: "Default (same as {{Text.Full}})",
    section: "formats",
  },
  {
    label: "{{Text.Full}}",
    insert: "{{Text.Full}}",
    hint: "HtmlNote → Markdown (preserves Cocoa styles)",
    section: "formats",
  },
  {
    label: "{{Text.Plain}}",
    insert: "{{Text.Plain}}",
    hint: "Plain text without HTML/styles (no 80-char wrap)",
    section: "formats",
  },
];

const QUERY_SUB_ITEMS: PlaceholderSubItem[] = [
  {
    label: "{{Query}}",
    insert: "{{Query}}",
    hint: "All available fields combined (page=...&doc-md5=...)",
    section: "fields",
  },
  {
    label: "{{Query.Page}}",
    insert: "{{Query.Page}}",
    hint: "Page pair: page=start,end (e.g. page=1,1)",
    section: "fields",
  },
  {
    label: "{{Query.DocTitle}}",
    insert: "{{Query.DocTitle}}",
    hint: "doc-title=...",
    section: "fields",
  },
  {
    label: "{{Query.DocMd5}}",
    insert: "{{Query.DocMd5}}",
    hint: "doc-md5=...",
    section: "fields",
  },
  {
    label: "{{Query.FilePath}}",
    insert: "{{Query.FilePath}}",
    hint: "file-path=...",
    section: "fields",
  },
  {
    label: "{{Query.Encode}}",
    insert: "{{Query.Encode}}",
    hint: "URL-encode values (chainable, e.g. {{Query.Encode.DocTitle}})",
    section: "modifiers",
  },
  {
    label: "{{#Query.isEmpty}}…{{/Query.isEmpty}}",
    wrap: ["{{#Query.isEmpty}}", "{{/Query.isEmpty}}"],
    hint: "Render only when all query fields are empty",
    section: "modifiers",
  },
];

const SUMMARY_SUB_ITEMS: PlaceholderSubItem[] = [
  {
    label: "{{Summary}}",
    insert: "{{Summary}}",
    hint: "First non-empty: Title → Excerpt → Comments",
    section: "parts",
  },
  {
    label: "{{Summary.Title}}",
    insert: "{{Summary.Title}}",
    hint: "Note title only",
    section: "parts",
  },
  {
    label: "{{Summary.Excerpt}}",
    insert: "{{Summary.Excerpt}}",
    hint: "Single-line excerpt text only",
    section: "parts",
  },
  {
    label: "{{Summary.Comments}}",
    insert: "{{Summary.Comments}}",
    hint: "Comments joined with '; '",
    section: "parts",
  },
  {
    label: "{{Summary.AllText}}",
    insert: "{{Summary.AllText}}",
    hint: "Excerpt and comments joined with '; '",
    section: "parts",
  },
];

// Reusable family chips shared consistently across Note body, MergedNotes, Comments, and TOC
const titleSpec: PlaceholderSpec = {
  label: "Title",
  insert: "{{Title}}",
  hint: "{{Title}} — title before first semicolon",
  menuHint: "Also: Aliases, RawTitle",
  children: TITLE_SUB_ITEMS,
};

const excerptSpec = (hint: string): PlaceholderSpec => ({
  label: "Excerpt",
  insert: "{{Excerpt}}",
  hint,
  menuHint: "Also: .Text, .Pic, .TextFirst, .PicFirst",
  children: EXCERPT_SUB_ITEMS,
});

const linkSpec = (hint: string): PlaceholderSpec => ({
  label: "Link",
  insert: "{{Link}}",
  hint,
  menuHint: "Also: .Url, .Bare, .Inline",
  children: linkSubItems("Link"),
});

const pageSpec: PlaceholderSpec = {
  label: "Page",
  insert: "{{Page}}",
  hint: "{{Page}} — page number or range (e.g. 1 or 26-30)",
  menuHint: "Also: StartPage, EndPage",
  children: PAGE_SUB_ITEMS,
};

const docTitleSpec: PlaceholderSpec = {
  label: "DocTitle",
  insert: "{{DocTitle}}",
  hint: "{{DocTitle}} — source document title",
  menuHint: "Also: DocMd5, FilePath",
  children: DOC_SUB_ITEMS,
};

const querySpec: PlaceholderSpec = {
  label: "Query",
  insert: "{{Query}}",
  hint: "{{Query}} — URL query string builder",
  menuHint: "Fields, .Encode, #Query.isEmpty",
  children: QUERY_SUB_ITEMS,
};

const hasSourceSpec: PlaceholderSpec = {
  label: "#hasSource",
  wrap: ["{{#hasSource}}", "{{/hasSource}}"],
  kind: "section",
  hint: "{{#hasSource}}…{{/hasSource}} — only when anchored to PDF/video",
};

const noteIdFamilySpec: PlaceholderSpec = {
  label: "NoteId",
  insert: "{{NoteId}}",
  hint: "{{NoteId}} — unique card ID (UUID)",
  menuHint: "Also: ShortNoteId, OriginNoteId",
  children: ID_SUB_ITEMS,
};

const noteIdOnlySpec = (hint: string): PlaceholderSpec => ({
  label: "NoteId",
  insert: "{{NoteId}}",
  hint,
  menuHint: "Also: ShortNoteId",
  children: ID_SHORT_SUB_ITEMS,
});

const modifiedSpec: PlaceholderSpec = {
  label: "Modified",
  insert: "{{Modified}}",
  hint: "{{Modified}} — last modified date",
  menuHint: "Also: Created",
  children: DATE_SUB_ITEMS,
};

const NOTE_BODY_CATALOG: PlaceholderCatalog = {
  groups: [
    {
      label: "Content",
      items: [
        titleSpec,
        excerptSpec("{{Excerpt}} — excerpt text or media"),
        {
          label: "> Comments",
          insert: "{{> Comments}}",
          kind: "partial",
          hint: "{{> Comments}} — render comments and merged notes",
        },
        {
          label: "> CmtBreak",
          insert: "{{> CmtBreak}}",
          kind: "partial",
          hint: "{{> CmtBreak}} — blank lines before comments when present",
        },
      ],
    },
    {
      label: "Source",
      items: [hasSourceSpec, pageSpec, docTitleSpec, querySpec],
    },
    {
      label: "Meta",
      items: [
        linkSpec("{{Link}} — backlink to this note"),
        noteIdFamilySpec,
        modifiedSpec,
      ],
    },
  ],
  scoped: {
    id: "merged-notes",
    label: "MergedNotes",
    hint: "Fields available inside {{#MergedNotes}}…{{/MergedNotes}}",
    matchToken: "MergedNotes",
    headerItems: [
      {
        label: "#MergedNotes",
        wrap: ["{{#MergedNotes}}", "{{/MergedNotes}}"],
        kind: "section",
        hint: "{{#MergedNotes}}…{{/MergedNotes}} — loop over merged note metadata",
        menuHint: "Also: {{#MergedNotes.length}}",
        children: [
          {
            label: "{{#MergedNotes}}…{{/MergedNotes}}",
            wrap: ["{{#MergedNotes}}", "{{/MergedNotes}}"],
            hint: "Loop over metadata for each merged note",
            section: "blocks",
          },
          {
            label: "{{#MergedNotes.length}}…{{/MergedNotes.length}}",
            wrap: ["{{#MergedNotes.length}}", "{{/MergedNotes.length}}"],
            hint: "Show wrapper/header once when any merged notes exist",
            section: "blocks",
          },
        ],
      },
    ],
    groups: [
      {
        label: "Content",
        items: [titleSpec],
      },
      {
        label: "Source",
        items: [hasSourceSpec, pageSpec, docTitleSpec, querySpec],
      },
      {
        label: "Meta",
        items: [
          linkSpec("{{Link}} — backlink to the merged note"),
          noteIdFamilySpec,
          modifiedSpec,
        ],
      },
      {
        label: "Compare",
        items: [
          {
            label: "#sameDoc",
            wrap: ["{{#sameDoc}}", "{{/sameDoc}}"],
            kind: "section",
            hint: "{{#sameDoc}}…{{/sameDoc}} — same document (DocMd5) as parent",
          },
          {
            label: "^sameDoc",
            wrap: ["{{^sameDoc}}", "{{/sameDoc}}"],
            kind: "section",
            hint: "{{^sameDoc}}…{{/sameDoc}} — different document from parent",
          },
          {
            label: "#samePage",
            wrap: ["{{#samePage}}", "{{/samePage}}"],
            kind: "section",
            hint: "{{#samePage}}…{{/samePage}} — same document and exact (StartPage, EndPage)",
          },
          {
            label: "^samePage",
            wrap: ["{{^samePage}}", "{{/samePage}}"],
            kind: "section",
            hint: "{{^samePage}}…{{/samePage}} — different page range or different document",
          },
        ],
      },
    ],
  },
};

const NOTE_COMMENT_CATALOG: PlaceholderCatalog = {
  groups: [
    {
      label: "Content",
      items: [
        {
          label: ".",
          insert: "{{.}}",
          hint: "{{.}} — full comment content",
        },
        {
          label: "Text",
          insert: "{{Text}}",
          hint: "{{Text}} — comment text",
          menuHint: "Also: .Full, .Plain",
          children: TEXT_SUB_ITEMS,
        },
        {
          label: "Media",
          insert: "{{Media}}",
          hint: "{{Media}} — comment image or drawing",
        },
        {
          label: "RefLink",
          insert: "{{RefLink}}",
          hint: "{{RefLink}} — target URL when comment is a link",
          menuHint: "Also: .Url, .Bare, .Inline",
          children: linkSubItems("RefLink"),
        },
      ],
    },
    {
      label: "Filter",
      items: [
        {
          label: "^isLink",
          wrap: ["{{^isLink}}", "{{/isLink}}"],
          kind: "section",
          hint: "{{^isLink}}…{{/isLink}} — skip marginnote4app:// link comments",
        },
        {
          label: "#isLink",
          wrap: ["{{#isLink}}", "{{/isLink}}"],
          kind: "section",
          hint: "{{#isLink}}…{{/isLink}} — match only marginnote4app:// link comments",
        },
      ],
    },
    {
      label: "Meta",
      items: [
        linkSpec(
          "{{Link}} — source merged card link (empty on own comments)",
        ),
      ],
    },
  ],
};

const NOTE_MERGED_CATALOG: PlaceholderCatalog = {
  groups: [
    {
      label: "Content",
      items: [excerptSpec("{{Excerpt}} — merged note excerpt")],
    },
    {
      label: "Meta",
      items: [
        linkSpec("{{Link}} — backlink to the merged note"),
        noteIdOnlySpec("{{NoteId}} — unique merged card ID (UUID)"),
        hasSourceSpec,
      ],
    },
  ],
};

const TOC_ITEM_CATALOG: PlaceholderCatalog = {
  groups: [
    {
      label: "Content",
      items: [
        {
          label: "Summary",
          insert: "{{Summary}}",
          hint: "{{Summary}} — Title → Excerpt → Comments",
          menuHint: "Also: .Title, .Excerpt, .Comments, .AllText",
          children: SUMMARY_SUB_ITEMS,
        },
      ],
    },
    {
      label: "Source",
      items: [pageSpec, docTitleSpec, querySpec],
    },
    {
      label: "Meta",
      items: [
        linkSpec("{{Link}} — backlink to this item"),
        noteIdOnlySpec("{{NoteId}} — unique card ID (UUID)"),
      ],
    },
  ],
};

const addGroupAliases = (
  groups: PlaceholderGroup[],
  aliases: Set<string>,
): void => {
  for (const group of groups) {
    for (const item of group.items) {
      if (item.insert) aliases.add(item.insert);
      if (item.wrap) aliases.add(item.wrap.join(""));
      for (const child of item.children ?? []) {
        if (child.insert) aliases.add(child.insert);
        if (child.wrap) aliases.add(child.wrap.join(""));
      }
    }
  }
};

export const collectCatalogAliases = (catalog: PlaceholderCatalog): string[] => {
  const aliases = new Set<string>();
  addGroupAliases(catalog.groups, aliases);
  if (catalog.scoped) {
    addGroupAliases(
      [{ label: "", items: catalog.scoped.headerItems }],
      aliases,
    );
    addGroupAliases(catalog.scoped.groups, aliases);
  }
  return Array.from(aliases);
};

export const getCatalogForField = (
  type: TplCfgTypes,
  fieldKey: string,
): PlaceholderCatalog => {
  if (type === "note") {
    if (fieldKey === "body") return NOTE_BODY_CATALOG;
    if (fieldKey === "comment") return NOTE_COMMENT_CATALOG;
    return NOTE_MERGED_CATALOG;
  }
  return TOC_ITEM_CATALOG;
};
