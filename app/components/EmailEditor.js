"use client";

import { useEffect, useMemo, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";

export default function EmailEditor({ value, onChange }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: "noopener noreferrer nofollow" },
      }),
    ],
    content: value || "<p></p>",
    onUpdate({ editor }) {
      onChange?.(editor.getHTML());
    },
  });

  const [mode, setMode] = useState("edit");

  useEffect(() => {
    if (editor && typeof value === "string" && value !== editor.getHTML()) {
      editor.commands.setContent(value, false);
    }
  }, [value, editor]);

  const toolbar = useMemo(
    () => (
      <div className="row" style={{ flexWrap: "wrap" }}>
        <button
          onClick={() => editor?.chain().focus().toggleBold().run()}
          disabled={!editor}
        >
          Bold
        </button>
        <button
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          disabled={!editor}
        >
          Italic
        </button>
        <button
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
          disabled={!editor}
        >
          Underline
        </button>
        <button
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          disabled={!editor}
        >
          Bullets
        </button>
        <button
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          disabled={!editor}
        >
          Numbers
        </button>
        <button
          onClick={() => {
            const url = prompt("Enter URL");
            if (!url) return;
            editor?.chain().focus().setLink({ href: url }).run();
          }}
          disabled={!editor}
        >
          Link
        </button>
        <span style={{ flex: 1 }} />
        <button
          className={mode === "edit" ? "primary" : ""}
          onClick={() => setMode("edit")}
        >
          Edit
        </button>
        <button
          className={mode === "preview" ? "primary" : ""}
          onClick={() => setMode("preview")}
        >
          Preview
        </button>
      </div>
    ),
    [editor, mode]
  );

  return (
    <section>
      <div className="grid">
        {toolbar}
        {mode === "edit" ? (
          <div
            style={{
              background: "#0b1126",
              border: "1px solid #223",
              borderRadius: 8,
              padding: 8,
            }}
          >
            <EditorContent editor={editor} />
          </div>
        ) : (
          <div
            className="preview"
            dangerouslySetInnerHTML={{ __html: value || "" }}
          />
        )}
        <div className="small">
          Use template variables like {"{{first_name}}"}. They will be replaced
          if a matching column is present (optional; you can send a generic
          message).
        </div>
      </div>
    </section>
  );
}
