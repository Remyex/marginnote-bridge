const dict = {
  cmd: {
    insert2doc: "Insert MarginNote Data to Active Note",
    insert2doc_tpl:
      "{{data_type}}({{tplName}} Template): Insert to Active Note",
  },
  notice: {
    preview_empty: "Template rendered an empty string.",
    error: {
      general: "Error while {{action}}, check console for details",
      no_target_data: "Recieved {{type}} data cannot use this template",
      no_md_view: "No Note is currently active",
      no_mn_data: "No MarginNote data recieved",
      no_tpl_found: "No template named {{tpl}} found for {{type}}",
      render_error:
        "Failed to render template named {{tpl}} for {{type}} data, internal error: {{error}}",
    },
  },
  settings: {
    general: {
      heading: "General",
      date_format_name: "Date and time format",
      date_format_desc:
        "Format used for date and time placeholders in templates.",
      date_format_preview: "Preview:",
      check_details: "Format reference",
    },
    tpl_cfg: {
      headings: {
        note: "Note templates",
        toc: "Table of contents templates",
      },
      custom_heading: "Custom templates",
      default_desc: "Built-in default template (cannot be deleted).",
      empty_custom: "No custom templates yet. Select + to add one.",
      add_new: "Add template",
      name_label: "Template name",
      name_desc: "Unique identifier used in menus and commands.",
      placeholders_label: "Placeholders:",
      preview_name: "Preview with clipboard data",
      preview_desc:
        "Render this template using the current MarginNote data in your clipboard.",
      groups: {
        options: "Options",
        content: "Template content",
        actions: "Actions",
      },
      status: {
        menu: "Menu",
        command: "Command",
        hidden: "Hidden",
      },
      errors: {
        empty_name: "Template name cannot be empty.",
        duplicate_name: "A template with this name already exists.",
      },
      indent_auto_name: "Use editor indentation",
      indent_auto_desc:
        "Match your Obsidian tab or space indentation settings.",
      indent_char_name: "Custom indent character",
      indent_char_desc: "Repeated once per nesting level.",
      toggles_name: {
        pin: "Pin to editor menu",
        cmd: "Add as command",
      },
      toggles_desc: {
        pin: "Show this template directly in the editor context menu instead of a submenu.",
        cmd: "Register a dedicated command for this template (reload Obsidian to apply).",
      },
      templates_name: {
        note_body: "Note body",
        note_comment: "Comments",
        note_cmt_linked: "Merged notes",
        toc_item: "Item template",
      },
      templates_desc: {
        note_body:
          "Main template for imported notes. Use {{> Comments}} to insert comments and merged notes.",
        note_comment: "Subtemplate rendered for each regular comment.",
        note_cmt_linked: "Subtemplate rendered for each merged note.",
        toc_item: "Template rendered line by line for each TOC item.",
      },
    },
    video: {
      heading: "Mapped videos",
      empty: "No videos have been mapped yet.",
    },
  },
} as const;

export default dict;
