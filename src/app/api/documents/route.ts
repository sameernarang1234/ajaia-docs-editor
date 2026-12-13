import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { EMPTY_DOC } from '@/lib/types';

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const { data, error } = await supabase
    .from('documents')
    .insert({ owner_id: user.id, title: 'Untitled document', content: EMPTY_DOC })
    .select('id')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ id: data.id });
}
