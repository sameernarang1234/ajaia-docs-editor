// A small, deliberately limited Markdown -> TipTap JSON converter for the file
// import feature. Supports: #/##/### headings, -/* bullet lists, 1. numbered
// lists, **bold**, *italic*, and plain paragraphs. This is NOT a full
// CommonMark parser (no nested lists, tables, code blocks, links) — scoped
// intentionally, see README's "supported file types" note.

interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  text?: string;
  marks?: { type: string }[];
}

function parseInline(text: string): TiptapNode[] {
  const nodes: TiptapNode[] = [];
  // Matches **bold** or *italic*, keeping everything else as plain text.
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({ type: 'text', text: text.slice(lastIndex, match.index) });
    }
    if (match[2] !== undefined) {
      nodes.push({ type: 'text', text: match[2], marks: [{ type: 'bold' }] });
    } else if (match[3] !== undefined) {
      nodes.push({ type: 'text', text: match[3], marks: [{ type: 'italic' }] });
    }
    lastIndex = pattern.lastIndex;
  }
  if (lastIndex < text.length) {
    nodes.push({ type: 'text', text: text.slice(lastIndex) });
  }
  return nodes.length ? nodes : [{ type: 'text', text: '' }];
}

export function markdownToTiptap(markdown: string): TiptapNode {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const content: TiptapNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      content.push({
        type: 'heading',
        attrs: { level: heading[1].length },
        content: parseInline(heading[2]),
      });
      i++;
      continue;
    }

    const bullet = /^[-*]\s+(.*)$/.exec(line);
    if (bullet) {
      const items: TiptapNode[] = [];
      while (i < lines.length) {
        const m = /^[-*]\s+(.*)$/.exec(lines[i]);
        if (!m) break;
        items.push({ type: 'listItem', content: [{ type: 'paragraph', content: parseInline(m[1]) }] });
        i++;
      }
      content.push({ type: 'bulletList', content: items });
      continue;
    }

    const numbered = /^\d+\.\s+(.*)$/.exec(line);
    if (numbered) {
      const items: TiptapNode[] = [];
      while (i < lines.length) {
        const m = /^\d+\.\s+(.*)$/.exec(lines[i]);
        if (!m) break;
        items.push({ type: 'listItem', content: [{ type: 'paragraph', content: parseInline(m[1]) }] });
        i++;
      }
      content.push({ type: 'orderedList', content: items });
      continue;
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    content.push({ type: 'paragraph', content: parseInline(line) });
    i++;
  }

  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] };
}

export function plainTextToTiptap(text: string): TiptapNode {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  return {
    type: 'doc',
    content: paragraphs.length
      ? paragraphs.map((p) => ({ type: 'paragraph', content: p ? [{ type: 'text', text: p }] : undefined }))
      : [{ type: 'paragraph' }],
  };
}
