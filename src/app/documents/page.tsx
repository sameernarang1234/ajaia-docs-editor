import Link from 'next/link';

import { createClient } from '@/lib/supabase/server';
import { CreateDocumentButton } from '@/components/CreateDocumentButton';
import { ImportDocumentButton } from '@/components/ImportDocumentButton';
import { SignOutButton } from '@/components/SignOutButton';
import type { Document } from '@/lib/types';

function DocumentCard({ doc, badge }: { doc: Document; badge?: string }) {
  return (
    <Link
      href={`/documents/${doc.id}`}
      className="group ui-card flex flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft font-serif text-accent-dark">
          {doc.title.trim().charAt(0).toUpperCase() || 'U'}
        </div>
        {badge && (
          <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-dark">
            {badge}
          </span>
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate font-serif text-base font-semibold text-foreground group-hover:text-accent-dark">
          {doc.title}
        </p>
        <p className="mt-0.5 truncate text-xs text-foreground/50">
          {doc.profiles ? `by ${doc.profiles.display_name ?? doc.profiles.email} · ` : ''}
          Updated {new Date(doc.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </p>
        {!!doc.document_editors?.length && (
          <p className="mt-1 truncate text-xs font-medium text-accent-dark">
            Edited by {doc.document_editors.map((e) => e.profiles?.display_name ?? e.profiles?.email).join(', ')}
          </p>
        )}
      </div>
    </Link>
  );
}

export default async function DocumentsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: owned } = await supabase
    .from('documents')
    .select('*, document_editors(user_id, last_edited_at, profiles(display_name, email))')
    .eq('owner_id', user!.id)
    .order('updated_at', { ascending: false });

  // documents has two distinct paths to profiles here — the owner (via
  // owner_id) and each editor (via document_editors.user_id) — so the owner
  // embed needs an explicit FK hint or PostgREST can't tell which "profiles"
  // join is meant and rejects the whole query (PGRST201).
  const { data: sharedRows, error: sharedError } = await supabase
    .from('document_shares')
    .select(
      'can_edit, documents(*, profiles!documents_owner_id_fkey(display_name, email), document_editors(user_id, last_edited_at, profiles(display_name, email)))',
    )
    .eq('shared_with_id', user!.id);
  if (sharedError) console.error('Failed to load shared documents:', sharedError.message);

  const shared = (sharedRows ?? [])
    .map((r) => r.documents)
    .filter(Boolean) as unknown as Document[];

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-foreground">Your documents</h1>
          <p className="mt-1 text-sm text-foreground/55">Write, format, and share — all in one place.</p>
        </div>
        <div className="flex items-center gap-3">
          <ImportDocumentButton />
          <CreateDocumentButton />
          <SignOutButton />
        </div>
      </div>

      <section className="mb-10">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-foreground/40">Owned by you</h2>
        {!owned?.length && (
          <p className="ui-card px-4 py-6 text-center text-sm text-foreground/50">
            No documents yet — create one to get started.
          </p>
        )}
        {!!owned?.length && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {owned.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-foreground/40">Shared with you</h2>
        {!shared.length && (
          <p className="ui-card px-4 py-6 text-center text-sm text-foreground/50">
            Nothing has been shared with you yet.
          </p>
        )}
        {!!shared.length && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shared.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} badge="Shared" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
