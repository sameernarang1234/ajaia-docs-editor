// One-time setup script: creates the demo accounts reviewers use to test the
// sharing flow, plus a sample document already shared between them. Needs
// SUPABASE_SERVICE_ROLE_KEY (never used anywhere else in the app) because
// creating users via the admin API bypasses normal signup. Safe to re-run —
// it skips any account that already exists.
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. in .env) before running this.');
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

const DEMO_USERS = [
  { email: 'alice@demo.test', password: 'Password123!', display_name: 'Alice' },
  { email: 'bob@demo.test', password: 'Password123!', display_name: 'Bob' },
];

async function ensureUser(email: string, password: string, displayName: string) {
  const { data: existing } = await admin.auth.admin.listUsers();
  const found = existing.users.find((u) => u.email === email);
  if (found) {
    console.log(`Already exists: ${email}`);
    return found.id;
  }
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });
  if (error) throw error;
  console.log(`Created: ${email}`);
  return data.user.id;
}

async function main() {
  const ids: Record<string, string> = {};
  for (const u of DEMO_USERS) {
    ids[u.email] = await ensureUser(u.email, u.password, u.display_name);
  }

  const aliceId = ids['alice@demo.test'];
  const bobId = ids['bob@demo.test'];

  const { data: existingDoc } = await admin.from('documents').select('id').eq('owner_id', aliceId).eq('title', 'Welcome (shared demo)').maybeSingle();

  let docId = existingDoc?.id;
  if (!docId) {
    const { data: doc, error } = await admin
      .from('documents')
      .insert({
        owner_id: aliceId,
        title: 'Welcome (shared demo)',
        content: {
          type: 'doc',
          content: [
            { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Welcome' }] },
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: 'This document is owned by Alice and shared with Bob (view-only). ' },
                { type: 'text', text: 'Sign in as either demo account to see it.', marks: [{ type: 'italic' }] },
              ],
            },
          ],
        },
      })
      .select('id')
      .single();
    if (error) throw error;
    docId = doc.id;
    console.log('Created shared demo document');
  }

  const { error: shareError } = await admin
    .from('document_shares')
    .upsert({ document_id: docId, shared_with_id: bobId, can_edit: false }, { onConflict: 'document_id,shared_with_id' });
  if (shareError) throw shareError;

  console.log('\nDemo accounts ready:');
  for (const u of DEMO_USERS) console.log(`  ${u.email} / ${u.password}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
