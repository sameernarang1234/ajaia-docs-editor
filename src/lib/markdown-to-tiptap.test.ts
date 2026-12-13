import { describe, expect, it } from 'vitest';

import { markdownToTiptap, plainTextToTiptap } from './markdown-to-tiptap';

describe('markdownToTiptap', () => {
  it('converts a heading', () => {
    const result = markdownToTiptap('# Title');
    expect(result.content?.[0]).toEqual({
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'Title' }],
    });
  });

  it('converts bold and italic inline marks within a paragraph', () => {
    const result = markdownToTiptap('This is **bold** and *italic*.');
    const para = result.content?.[0];
    expect(para?.type).toBe('paragraph');
    expect(para?.content).toEqual([
      { type: 'text', text: 'This is ' },
      { type: 'text', text: 'bold', marks: [{ type: 'bold' }] },
      { type: 'text', text: ' and ' },
      { type: 'text', text: 'italic', marks: [{ type: 'italic' }] },
      { type: 'text', text: '.' },
    ]);
  });

  it('groups consecutive bullet lines into one bulletList', () => {
    const result = markdownToTiptap('- one\n- two\n- three');
    expect(result.content?.length).toBe(1);
    expect(result.content?.[0].type).toBe('bulletList');
    expect(result.content?.[0].content?.length).toBe(3);
  });

  it('groups consecutive numbered lines into one orderedList', () => {
    const result = markdownToTiptap('1. first\n2. second');
    expect(result.content?.[0].type).toBe('orderedList');
    expect(result.content?.[0].content?.length).toBe(2);
  });

  it('treats a blank line as a paragraph separator, not content', () => {
    const result = markdownToTiptap('para one\n\npara two');
    expect(result.content?.length).toBe(2);
    expect(result.content?.every((n) => n.type === 'paragraph')).toBe(true);
  });

  it('falls back to a single empty paragraph for empty input', () => {
    const result = markdownToTiptap('');
    expect(result).toEqual({ type: 'doc', content: [{ type: 'paragraph' }] });
  });
});

describe('plainTextToTiptap', () => {
  it('turns each line into its own paragraph', () => {
    const result = plainTextToTiptap('line one\nline two');
    expect(result.content).toEqual([
      { type: 'paragraph', content: [{ type: 'text', text: 'line one' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'line two' }] },
    ]);
  });

  it('does not interpret markdown syntax', () => {
    const result = plainTextToTiptap('# not a heading');
    expect(result.content?.[0]).toEqual({
      type: 'paragraph',
      content: [{ type: 'text', text: '# not a heading' }],
    });
  });
});
