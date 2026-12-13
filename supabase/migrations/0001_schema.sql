-- Lightweight collaborative document editor schema.

create extension if not exists "pgcrypto";

-- One row per auth.users, auto-created by trigger (see 0002_triggers.sql).
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null,
  created_at timestamptz not null default now()
);

-- TipTap's native JSON document format is stored directly — it round-trips
-- losslessly (no HTML-parsing ambiguity) and is what the editor already
-- produces/consumes, so no serialization layer is needed between editor and DB.
create table documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  title text not null default 'Untitled document',
  content jsonb not null default '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per (document, user) grant. can_edit distinguishes "can type in it"
-- from "can only read it" — a small but real permission axis, not just a
-- binary owner/not-owner split.
create table document_shares (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  shared_with_id uuid not null references profiles(id) on delete cascade,
  can_edit boolean not null default false,
  created_at timestamptz not null default now(),
  unique (document_id, shared_with_id)
);

create index documents_owner_id_idx on documents(owner_id);
create index document_shares_document_id_idx on document_shares(document_id);
create index document_shares_shared_with_id_idx on document_shares(shared_with_id);
