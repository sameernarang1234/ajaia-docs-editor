import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const { email, canEdit } = await req.json();
  if (typeof email !== 'string' || !email.includes('@')) {
    return NextResponse.json({ error: 'Enter a valid email' }, { status: 400 });
  }

  // Confirm the caller actually owns this document before doing anything else
  // — gives a clear error instead of a confusing RLS failure on the insert.
  const { data: doc } = await supabase.from('documents').select('owner_id').eq('id', id).maybeSingle();
  if (!doc || doc.owner_id !== user.id) {
    return NextResponse.json({ error: 'Only the owner can share this document' }, { status: 403 });
  }

  const { data: targetProfile } = await supabase
    .from('profiles')
    .select('id')
    .ilike('email', email.trim())
    .maybeSingle();

  if (!targetProfile) {
    return NextResponse.json({ error: 'No user found with that email — they need an account first' }, { status: 404 });
  }
  if (targetProfile.id === user.id) {
    return NextResponse.json({ error: "You already own this document" }, { status: 400 });
  }

  const { error } = await supabase
    .from('document_shares')
    .upsert(
      { document_id: id, shared_with_id: targetProfile.id, can_edit: Boolean(canEdit) },
      { onConflict: 'document_id,shared_with_id' },
    );

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const { shareId } = await req.json();
  const { error } = await supabase.from('document_shares').delete().eq('id', shareId).eq('document_id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
