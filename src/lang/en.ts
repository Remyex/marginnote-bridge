const dict = {
  cmd: {
    insert2doc: "Insert MarginNote Data to Active Note",
    insert2doc_tpl:
      "{{data_type}}({{tplName}} Template): Insert to Active Note",
  },
  notice: {
    preview_empty: "Template rendered an empty string.",
    template_created: 'Created template "{{name}}".',
    template_reset: 'Reset template "{{name}}" to built-in defaults.',
    template_deleted: 'Deleted template "{{name}}".',
    data_type: {
      note: "note",
      toc: "table of contents",
    },
    error: {
      general: "Error while {{action}}, check console for details",
      action_insert: "inserting MarginNote data",
      no_target_data: "Received {{type}} data cannot use this template",
      no_md_view: "No note is currently active",
      no_mn_data: "No MarginNote data received",
      invalid_payload: "Failed to parse MarginNote data",
      no_tpl_found: "No template named {{tpl}} found for {{type}}",
      render_error:
        "Failed to render template named {{tpl}} for {{type}} data, internal error: {{error}}",
    },
  },
  settings: {
    general: {
      heading: "General",
      date_format_name: "Date and time format",
      date_format_desc: "Format used for date and time placeholders.",
      date_format_preview: "Preview:",
      check_details: "Format reference",
    },
    tpl_cfg: {
      headings: {
        note: "Note templates",
        toc: "Table of contents templates",
      },
      content_headings: {
        note: "Note template",
        toc: "Table of contents template",
      },
      default_name: "Default",
      default_desc: {
        note: "Used when pasting notes directly.",
        toc: "Used when pasting a table of contents directly.",
      },
      custom_desc: "Custom template.",
      add_tooltip: {
        note: "New note template",
        toc: "New table of contents template",
      },
      name_label: "Template name",
      name_desc: "Unique name shown in menus and commands.",
      placeholders_label: "Insert:",
      placeholders_hint: "Select a placeholder to insert at the cursor",
      groups: {
        options: "Options",
        actions: "Actions",
      },
      actions: {
        preview_name: "Preview with clipboard data",
        preview_desc:
          "Render this template using the current MarginNote data in your clipboard.",
        preview_btn: "Preview",
        duplicate_name: "Duplicate template",
        duplicate_desc: "Create a new custom template starting from this one.",
        duplicate_btn: "Duplicate",
        reset_name: "Reset to default",
        reset_desc: "Restore the built-in template content and options.",
        reset_btn: "Reset",
        reset_confirm_title: "Reset template",
        reset_confirm_msg:
          'Restore "{{name}}" to the built-in default content and options? Your edits will be overwritten.',
        delete_name: "Delete template",
        delete_desc: "Permanently remove this custom template.",
        delete_btn: "Delete",
        delete_confirm_title: "Delete template",
        delete_confirm_msg:
          'Permanently delete "{{name}}"? This action cannot be undone.',
      },
      status: {
        menu: "Menu",
        submenu: "Submenu",
        command: "Command",
      },
      errors: {
        empty_name: "Template name cannot be empty.",
        reserved_name: 'The name "default" is reserved.',
        duplicate_name: "A template with this name already exists.",
      },
      indent_auto_name: "Use editor indentation",
      indent_auto_desc:
        "Match your Obsidian tab or space indentation settings.",
      indent_char_name: "Custom indent characters",
      indent_char_desc: "Repeated once per nesting level.",
      toggles_name: {
        pin: "Pin to editor menu",
        cmd: "Add as command",
      },
      toggles_desc: {
        pin: "Show this template directly in the editor context menu instead of the submenu.",
        cmd: "Register a dedicated command in the command palette for this template.",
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
        toc_item: "Template rendered line by line for each item.",
      },
      modals: {
        cancel: "Cancel",
        close: "Close",
        new_template: {
          title_new: "New {{type}} template",
          title_duplicate: "Duplicate {{type}} template",
          name_label: "Template name",
          name_desc: "Unique name shown in menus and commands.",
          source_label: "Start from",
          source_desc:
            "Copy initial template content and options from an existing template.",
          builtin_default: "Built-in default",
          current_default: "Default (current)",
          create: "Create",
          duplicate: "Duplicate",
        },
        preview: {
          title: "Preview: {{name}}",
          copy_btn: "Copy output",
          copied: "Copied rendered preview to clipboard.",
          copy_failed: "Failed to copy preview to clipboard.",
        },
      },
    },
    video: {
      heading: "Mapped videos",
      empty: "No videos have been mapped yet.",
    },
  },
} as const;

export default dict;
