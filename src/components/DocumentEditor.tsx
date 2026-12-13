'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';

import { EditorToolbar } from '@/components/EditorToolbar';

interface Props {
  documentId: string;
  initialTitle: string;
  initialContent: object;
  readOnly: boolean;
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function DocumentEditor({ documentId, initialTitle, initialContent, readOnly }: Props) {
  const [title, setTitle] = useState(initialTitle);
  const [status, setStatus] = useState<SaveStatus>('idle');
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const editor = useEditor({
    extensions: [StarterKit, Underline, Placeholder.configure({ placeholder: 'Start writing…' })],
    content: initialContent,
    editable: !readOnly,
    immediatelyRender: false,
    onUpdate: () => scheduleSave(),
  });

  const save = useCallback(
    async (nextTitle: string) => {
      setStatus('saving');
      const res = await fetch(`/api/documents/${documentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: nextTitle, content: editor?.getJSON() }),
      });
      setStatus(res.ok ? 'saved' : 'error');
    },
    [documentId, editor],
  );

  function scheduleSave() {
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(() => save(title), 800);
  }

  useEffect(() => {
    return () => {
      if (saveTimeout.current) clearTimeout(saveTimeout.current);
    };
  }, []);

  if (!editor) return null;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <input
          value={title}
          disabled={readOnly}
          onChange={(e) => {
            setTitle(e.target.value);
            scheduleSave();
          }}
          className="min-w-0 flex-1 border-none bg-transparent font-serif text-2xl font-semibold text-foreground outline-none disabled:text-foreground/70"
        />
        {/* Fixed width (not just shrink-0) so the title input next to it never
            resizes as this text changes between "", "Saving…", "Saved", etc. —
            that resize was visible as the whole title bar jittering while typing. */}
        <span className="w-24 shrink-0 pl-4 text-right text-xs text-foreground/40">
          {status === 'saving' && 'Saving…'}
          {status === 'saved' && '✓ Saved'}
          {status === 'error' && 'Failed to save'}
        </span>
      </div>

      {!readOnly && <EditorToolbar editor={editor} />}

      <div
        className="ui-card min-h-[300px] cursor-text px-8 py-6"
        onClick={() => editor.chain().focus().run()}
      >
        <EditorContent editor={editor} className="editor-content max-w-none focus:outline-none" />
      </div>
    </div>
  );
}
