import { notFound } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';
import { DocumentEditor } from '@/components/DocumentEditor';
import { ShareDialog } from '@/components/ShareDialog';

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: doc } = await supabase
    .from('documents')
    .select(
      '*, document_shares(id, can_edit, shared_with_id, profiles(email, display_name)), document_editors(user_id, last_edited_at, profiles(email, display_name))',
    )
    .eq('id', id)
    .single();

  if (!doc) notFound();

  const isOwner = doc.owner_id === user!.id;
  const myShare = doc.document_shares?.find((s: { shared_with_id: string }) => s.shared_with_id === user!.id);
  const canEdit = isOwner || Boolean(myShare?.can_edit);

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="mb-5 flex items-center justify-between">
        <a href="/documents" className="link-accent text-sm">← All documents</a>
        {isOwner && <ShareDialog documentId={doc.id} shares={doc.document_shares ?? []} />}
        {!isOwner && (
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent-dark">
            {canEdit ? 'Can edit' : 'View only'}
          </span>
        )}
      </div>
      {!!doc.document_editors?.length && (
        <p className="mb-3 text-xs font-medium text-accent-dark">
          Edited by {doc.document_editors
            .map((e: { profiles: { display_name: string; email: string } | null }) => e.profiles?.display_name ?? e.profiles?.email)
            .join(', ')}
        </p>
      )}
      <DocumentEditor documentId={doc.id} initialTitle={doc.title} initialContent={doc.content} readOnly={!canEdit} />
    </div>
  );
}
