"use client";

/** Client-only rich text field. Imported lazily by the site content view. */

import { useEffect, useRef } from "react";
import { Placeholder } from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { sanitizeRichHtml } from "@/lib/store/admin/content-sanitize";

export type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  loadingLabel: string;
  placeholderLabel?: string;
};

export function RichTextEditor({
  value,
  onChange,
  loadingLabel,
  placeholderLabel,
}: RichTextEditorProps) {
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: placeholderLabel ?? loadingLabel,
      }),
    ],
    content: value,
    onUpdate: ({ editor: current }) => {
      onChangeRef.current(sanitizeRichHtml(current.getHTML()));
    },
  });

  useEffect(() => {
    if (!editor || editor.isFocused) return;
    const clean = sanitizeRichHtml(value);
    if (editor.getHTML() !== clean) {
      editor.commands.setContent(clean, { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor) {
    return (
      <div
        className="min-h-24 animate-pulse rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
        aria-busy="true"
      >
        {loadingLabel}
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-background">
      <EditorContent
        editor={editor}
        className="prose prose-sm max-w-none dark:prose-invert px-3 py-2"
      />
    </div>
  );
}
