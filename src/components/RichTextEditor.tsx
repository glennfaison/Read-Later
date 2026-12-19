"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import { DOMParser as ProseMirrorDOMParser } from "@tiptap/pm/model";
import { useEffect, useRef, useState } from "react";
import { sanitizeMessageHtml } from "@/lib/content";

type Props = {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
};

const EMOJI_CATEGORIES = [
  "Smileys",
  "People",
  "Love",
  "Nature",
  "Celebrations",
  "Food",
] as const;

type EmojiCategory = (typeof EMOJI_CATEGORIES)[number];

const EMOJI_OPTIONS: { emoji: string; name: string; category: EmojiCategory }[] = [
  { emoji: "😀", name: "grinning face", category: "Smileys" },
  { emoji: "😃", name: "grinning face with big eyes", category: "Smileys" },
  { emoji: "😄", name: "grinning face with smiling eyes", category: "Smileys" },
  { emoji: "😁", name: "beaming face", category: "Smileys" },
  { emoji: "😂", name: "face with tears of joy", category: "Smileys" },
  { emoji: "🥹", name: "face holding back tears", category: "Smileys" },
  { emoji: "😊", name: "smiling face with smiling eyes", category: "Smileys" },
  { emoji: "😍", name: "smiling face with heart eyes", category: "Smileys" },
  { emoji: "🥰", name: "smiling face with hearts", category: "Smileys" },
  { emoji: "😎", name: "smiling face with sunglasses", category: "Smileys" },
  { emoji: "🤔", name: "thinking face", category: "Smileys" },
  { emoji: "🙃", name: "upside down face", category: "Smileys" },
  { emoji: "😭", name: "loudly crying face", category: "Smileys" },
  { emoji: "🤗", name: "hugging face", category: "Smileys" },
  { emoji: "😘", name: "face blowing a kiss", category: "Smileys" },
  { emoji: "🥲", name: "smiling face with tear", category: "Smileys" },
  { emoji: "🤩", name: "star struck", category: "Smileys" },
  { emoji: "🫠", name: "melting face", category: "Smileys" },
  { emoji: "👋", name: "waving hand", category: "People" },
  { emoji: "🙌", name: "raising hands", category: "People" },
  { emoji: "👏", name: "clapping hands", category: "People" },
  { emoji: "🙏", name: "folded hands", category: "People" },
  { emoji: "🫶", name: "heart hands", category: "People" },
  { emoji: "💃", name: "woman dancing", category: "People" },
  { emoji: "🕺", name: "man dancing", category: "People" },
  { emoji: "🤝", name: "handshake", category: "People" },
  { emoji: "❤️", name: "red heart", category: "Love" },
  { emoji: "🧡", name: "orange heart", category: "Love" },
  { emoji: "💛", name: "yellow heart", category: "Love" },
  { emoji: "💚", name: "green heart", category: "Love" },
  { emoji: "💙", name: "blue heart", category: "Love" },
  { emoji: "💜", name: "purple heart", category: "Love" },
  { emoji: "🤍", name: "white heart", category: "Love" },
  { emoji: "💕", name: "two hearts", category: "Love" },
  { emoji: "💖", name: "sparkling heart", category: "Love" },
  { emoji: "💘", name: "heart with arrow", category: "Love" },
  { emoji: "💌", name: "love letter", category: "Love" },
  { emoji: "✨", name: "sparkles", category: "Nature" },
  { emoji: "⭐", name: "star", category: "Nature" },
  { emoji: "🌟", name: "glowing star", category: "Nature" },
  { emoji: "🌙", name: "crescent moon", category: "Nature" },
  { emoji: "☀️", name: "sun", category: "Nature" },
  { emoji: "🌈", name: "rainbow", category: "Nature" },
  { emoji: "🌸", name: "cherry blossom", category: "Nature" },
  { emoji: "🌷", name: "tulip", category: "Nature" },
  { emoji: "🌹", name: "rose", category: "Nature" },
  { emoji: "🌻", name: "sunflower", category: "Nature" },
  { emoji: "🍀", name: "four leaf clover", category: "Nature" },
  { emoji: "❄️", name: "snowflake", category: "Nature" },
  { emoji: "🎉", name: "party popper", category: "Celebrations" },
  { emoji: "🎊", name: "confetti ball", category: "Celebrations" },
  { emoji: "🎈", name: "balloon", category: "Celebrations" },
  { emoji: "🎁", name: "wrapped gift", category: "Celebrations" },
  { emoji: "🎄", name: "Christmas tree", category: "Celebrations" },
  { emoji: "🥳", name: "partying face", category: "Celebrations" },
  { emoji: "🥂", name: "clinking glasses", category: "Celebrations" },
  { emoji: "☕", name: "hot beverage", category: "Food" },
  { emoji: "🎂", name: "birthday cake", category: "Food" },
  { emoji: "🍰", name: "shortcake", category: "Food" },
  { emoji: "🍓", name: "strawberry", category: "Food" },
  { emoji: "🍪", name: "cookie", category: "Food" },
  { emoji: "🍕", name: "pizza", category: "Food" },
  { emoji: "🍫", name: "chocolate bar", category: "Food" },
  { emoji: "🥐", name: "croissant", category: "Food" },
];

export function RichTextEditor({ value, onChange, disabled = false }: Props) {
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [emojiSearch, setEmojiSearch] = useState("");
  const [emojiCategory, setEmojiCategory] = useState<EmojiCategory>("Smileys");
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const emojiTriggerRef = useRef<HTMLButtonElement>(null);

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

  useEffect(() => {
    if (!emojiPickerOpen) return;

    function closeOnOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !emojiPickerRef.current?.contains(event.target)) {
        setEmojiPickerOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setEmojiPickerOpen(false);
        emojiTriggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [emojiPickerOpen]);

  if (!editor) return <div className="editor-loading" aria-hidden="true" />;

  const searchTerm = emojiSearch.trim().toLowerCase();
  const visibleEmojis = EMOJI_OPTIONS.filter((option) =>
    searchTerm
      ? option.name.includes(searchTerm)
      : option.category === emojiCategory,
  );

  return (
    <div className={`editor-shell${disabled ? " editor-disabled" : ""}`}>
      {!disabled && (
        <div className="editor-toolbar" role="toolbar" aria-label="Message tools">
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
          <span className="toolbar-divider" aria-hidden="true" />
          <div className="emoji-picker" ref={emojiPickerRef}>
            <button
              ref={emojiTriggerRef}
              type="button"
              className="tool emoji-picker-trigger"
              aria-label="Choose emoji"
              aria-haspopup="dialog"
              aria-expanded={emojiPickerOpen}
              aria-controls={emojiPickerOpen ? "emoji-picker" : undefined}
              title="Choose emoji"
              onClick={() => setEmojiPickerOpen((open) => !open)}
            >
              😊
            </button>
            {emojiPickerOpen && (
              <div
                className="emoji-picker-popover"
                id="emoji-picker"
                role="dialog"
                aria-label="Choose an emoji"
              >
                <input
                  className="emoji-search"
                  type="search"
                  aria-label="Search emoji"
                  placeholder="Search emoji"
                  autoComplete="off"
                  value={emojiSearch}
                  onChange={(event) => setEmojiSearch(event.currentTarget.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.preventDefault();
                  }}
                />
                <div className="emoji-categories" aria-label="Emoji categories">
                  {EMOJI_CATEGORIES.map((category) => (
                    <button
                      key={category}
                      type="button"
                      className={
                        emojiCategory === category && !searchTerm
                          ? "emoji-category emoji-category-active"
                          : "emoji-category"
                      }
                      aria-pressed={emojiCategory === category && !searchTerm}
                      onClick={() => {
                        setEmojiCategory(category);
                        setEmojiSearch("");
                      }}
                    >
                      {category}
                    </button>
                  ))}
                </div>
                <div className="emoji-grid" aria-label="Emoji results">
                  {visibleEmojis.map((option) => (
                    <button
                      key={option.emoji}
                      type="button"
                      className="emoji-option"
                      aria-label={option.name}
                      title={option.name}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        editor.chain().focus().insertContent(option.emoji).run();
                        setEmojiPickerOpen(false);
                        setEmojiSearch("");
                      }}
                    >
                      {option.emoji}
                    </button>
                  ))}
                  {visibleEmojis.length === 0 && (
                    <p className="emoji-empty" role="status">No emoji found.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
