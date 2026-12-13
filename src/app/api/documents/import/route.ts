import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { markdownToTiptap, plainTextToTiptap } from '@/lib/markdown-to-tiptap';

const MAX_SIZE_BYTES = 1024 * 1024; // 1MB — plenty for text/markdown, keeps the route simple

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }
  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: 'File too large (1MB max)' }, { status: 400 });
  }

  const name = file.name.toLowerCase();
  const isMarkdown = name.endsWith('.md');
  const isText = name.endsWith('.txt');
  if (!isMarkdown && !isText) {
    return NextResponse.json({ error: 'Only .txt and .md files are supported' }, { status: 400 });
  }

  const text = await file.text();
  const content = isMarkdown ? markdownToTiptap(text) : plainTextToTiptap(text);
  const title = file.name.replace(/\.(md|txt)$/i, '') || 'Imported document';

  const { data, error } = await supabase
    .from('documents')
    .insert({ owner_id: user.id, title, content })
    .select('id')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ id: data.id });
}
