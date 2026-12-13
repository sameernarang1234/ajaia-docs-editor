-- Tracks which non-owner collaborators have actually edited a document (not
-- just viewed it), so the UI can show an "Edited by ..." label. One row per
-- (document, user) — updated, not inserted again, on each subsequent edit.
create table document_editors (
  document_id uuid not null references documents(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  last_edited_at timestamptz not null default now(),
  primary key (document_id, user_id)
);

alter table document_editors enable row level security;

-- Readable by anyone who can already read the parent document (owner or a
-- collaborator it's shared with) — reuses the same SECURITY DEFINER checks
-- from 0002_rls.sql to avoid the same cross-table recursion problem.
create policy "document_editors_select" on document_editors for select
  using (is_document_owner(document_id) or shared_with_me(document_id));

-- A user can only ever record themselves as having edited something, and
-- only on a document they're actually allowed to write to.
create policy "document_editors_insert_self" on document_editors for insert
  with check (
    user_id = auth.uid()
    and (is_document_owner(document_id) or shared_with_me(document_id, true))
  );

create policy "document_editors_update_self" on document_editors for update
  using (user_id = auth.uid());
