-- Row Level Security: a user sees their own profile, documents they own, and
-- documents explicitly shared with them — nothing else.
--
-- The documents and document_shares policies each need to check the other
-- table (is this doc shared with me? / do I own the doc this share row points
-- at?). Referencing the other table directly in a policy's USING clause makes
-- Postgres evaluate *that* table's own RLS policies while answering the
-- subquery — which in turn references this table again, causing
-- "infinite recursion detected in policy" errors. SECURITY DEFINER helper
-- functions break the cycle: they run with the privileges of their owner
-- (bypassing RLS) for just that one internal lookup.

alter table profiles enable row level security;
alter table documents enable row level security;
alter table document_shares enable row level security;

create or replace function is_document_owner(doc_id uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from documents d where d.id = doc_id and d.owner_id = auth.uid());
$$;

create or replace function shared_with_me(doc_id uuid, require_edit boolean default false) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from document_shares s
    where s.document_id = doc_id
      and s.shared_with_id = auth.uid()
      and (not require_edit or s.can_edit = true)
  );
$$;

create policy "profiles_self_select" on profiles for select
  using (id = auth.uid());

-- Needed so an owner can look up a collaborator by email when sharing, and so
-- a shared document's "shared by / with" UI can show names.
create policy "profiles_readable_by_authenticated" on profiles for select
  using (auth.role() = 'authenticated');

create policy "documents_owner_all" on documents for all
  using (owner_id = auth.uid());

create policy "documents_shared_select" on documents for select
  using (shared_with_me(id));

create policy "documents_shared_update_if_can_edit" on documents for update
  using (shared_with_me(id, true));

-- Only the document's owner manages who it's shared with.
create policy "shares_owner_manage" on document_shares for all
  using (is_document_owner(document_id));

-- A user can see the share rows that grant *them* access (so their "Shared
-- with me" list and the document fetch above both work).
create policy "shares_select_own_grant" on document_shares for select
  using (shared_with_id = auth.uid());
