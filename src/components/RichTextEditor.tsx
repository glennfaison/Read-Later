"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import { DOMParser as ProseMirrorDOMParser } from "@tiptap/pm/model";
import { useEffect } from "react";
import { sanitizeMessageHtml } from "@/lib/content";

type Props = {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
};

export function RichTextEditor({ value, onChange, disabled = false }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        blockquote: false,
        codeBlock: false,
        heading: false,
        horizontalRule: false,
        link: false,
      }),
      Link.configure({
        autolink: true,
        openOnClick: false,
        protocols: ["http", "https", "mailto"],
      }),
    ],
    content: sanitizeMessageHtml(value),
    editorProps: {
      attributes: {
        id: "message-content",
        class: "rich-editor",
        "aria-label": "Timed message",
        "data-placeholder": "Write your message...",
      },
      handlePaste(view, event) {
        const html = event.clipboardData?.getData("text/html");
        if (!html) return false;
        event.preventDefault();
        const cleaned = sanitizeMessageHtml(html);
        const container = document.createElement("div");
        container.innerHTML = cleaned;
        const slice = ProseMirrorDOMParser.fromSchema(view.state.schema).parseSlice(container, {
          preserveWhitespace: true,
        });
        view.dispatch(view.state.tr.replaceSelection(slice).scrollIntoView());
        return true;
      },
    },
    onUpdate({ editor: currentEditor }) {
      onChange(sanitizeMessageHtml(currentEditor.getHTML()));
    },
  });

  useEffect(() => {
    if (editor && editor.getHTML() !== value) {
      editor.commands.setContent(sanitizeMessageHtml(value), { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [disabled, editor]);

  if (!editor) return <div className="editor-loading" aria-hidden="true" />;

  return (
    <div className={`editor-shell${disabled ? " editor-disabled" : ""}`}>
      {!disabled && (
        <div className="editor-toolbar" role="toolbar" aria-label="Text formatting">
          <button
            type="button"
            className={editor.isActive("bold") ? "tool active" : "tool"}
            aria-label="Bold"
            aria-pressed={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            className={editor.isActive("italic") ? "tool active" : "tool"}
            aria-label="Italic"
            aria-pressed={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <em>I</em>
          </button>
          <button
            type="button"
            className={editor.isActive("strike") ? "tool active" : "tool"}
            aria-label="Strikethrough"
            aria-pressed={editor.isActive("strike")}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <s>S</s>
          </button>
          <button
            type="button"
            className={editor.isActive("code") ? "tool active" : "tool"}
            aria-label="Monospace"
            aria-pressed={editor.isActive("code")}
            onClick={() => editor.chain().focus().toggleCode().run()}
          >
            {"</>"}
          </button>
          <span className="toolbar-divider" aria-hidden="true" />
          <button
            type="button"
            className={editor.isActive("bulletList") ? "tool active" : "tool"}
            aria-label="Bulleted list"
            aria-pressed={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            •
          </button>
          <button
            type="button"
            className={editor.isActive("orderedList") ? "tool active" : "tool"}
            aria-label="Numbered list"
            aria-pressed={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            1.
          </button>
          <button
            type="button"
            className={editor.isActive("link") ? "tool active" : "tool"}
            aria-label="Add link"
            aria-pressed={editor.isActive("link")}
            onClick={() => {
              const current = editor.getAttributes("link").href as string | undefined;
              const href = window.prompt("Enter a link URL", current ?? "https://");
              if (href === null) return;
              if (!href.trim()) editor.chain().focus().unsetLink().run();
              else editor.chain().focus().setLink({ href: href.trim() }).run();
            }}
          >
            ↗
          </button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
