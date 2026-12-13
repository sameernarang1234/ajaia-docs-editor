import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const body = await req.json();
  const title = typeof body.title === 'string' ? body.title.slice(0, 200) : undefined;
  const content = body.content;

  if (title === undefined && content === undefined) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  // RLS enforces that only the owner, or a collaborator with can_edit, can
  // actually write this row — this update will silently affect 0 rows for
  // anyone else, which we surface as a 403 below.
  const { data, error } = await supabase
    .from('documents')
    .update({ ...(title !== undefined && { title }), ...(content !== undefined && { content }) })
    .eq('id', id)
    .select('id, owner_id')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: 'Not found or not allowed to edit' }, { status: 403 });

  // Record this as a collaborator edit (for the "Edited by ..." label) only
  // when someone other than the owner made the change — the owner editing
  // their own document isn't noteworthy.
  if (data.owner_id !== user.id) {
    await supabase
      .from('document_editors')
      .upsert({ document_id: id, user_id: user.id, last_edited_at: new Date().toISOString() });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const { error } = await supabase.from('documents').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
