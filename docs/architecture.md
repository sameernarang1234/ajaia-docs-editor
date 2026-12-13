# Architecture note

## Stack, and why

- **Next.js (App Router) + TypeScript**, deployed on Vercel's free tier. One codebase for
  UI, API routes, and the auth middleware — no separate backend service to stand up or
  deploy, which matters for a 4-6 hour timebox and for reviewers who just need one URL.
- **Supabase** (hosted Postgres + Auth + Row Level Security), free tier. Chosen over a
  bespoke Express+SQLite backend because it gives real multi-user auth, a real relational
  database, and database-enforced access control for free, with no server to manage.
  Chosen over a local-only SQLite file because the brief requires a *live, reviewer-
  testable* deployment — a serverless host like Vercel has no persistent writable disk, so
  file-based SQLite would silently lose data between requests.
- **TipTap** (ProseMirror-based) for the rich text editor. It stores its document as JSON
  (not HTML), which round-trips losslessly and maps directly onto a `jsonb` Postgres
  column — no separate serialize/parse step, no HTML-sanitization surface to worry about.

## Data model

```
profiles            — id (= auth.users.id), email, display_name
documents            — id, owner_id -> profiles, title, content (jsonb, TipTap doc), created_at, updated_at
document_shares      — id, document_id -> documents, shared_with_id -> profiles, can_edit (bool)
```

`profiles` exists (rather than reading `auth.users` directly) because `auth.users` lives in
a schema the client can't query, and because a join target needs normal foreign keys.
A trigger (`handle_new_user`, in `0003_triggers.sql`) creates the `profiles` row
automatically on signup — the app never writes to this table directly.

`document_shares` is a many-to-many join with one extra bit of data: `can_edit`. That one
boolean is the whole permission model. It's intentionally not a richer role enum
(`viewer`/`commenter`/`editor`/`owner`) — the assignment asked for "a visible distinction
between owned and shared documents" and "a way to grant access," not a permissions system,
and a third state would need UI and policy work with no clear requirement driving it yet.

## How sharing/visibility is enforced

Row Level Security policies (`0002_rls.sql`) do the enforcement, not application code:

- A user can always `select`/`update`/`delete` a `documents` row where `owner_id = auth.uid()`.
- A user can `select` a `documents` row if a `document_shares` row grants them access; they
  can additionally `update` it if that grant has `can_edit = true`.
- `document_shares` rows are only ever written by the document's owner (checked via a
  subquery against `documents`), and only ever readable by the owner or the person the
  grant names.

This matters because it means the access check can't be bypassed by a bug in a route
handler — even a route that forgot to filter by user would get back only the rows Postgres
is willing to show that session's JWT. The API routes under `src/app/api/documents/` still
do their own checks (e.g. "only the owner can share") so they can return a clear 403/404
instead of a confusing empty result, but RLS is the actual backstop.

One real gap, not worked around: RLS controls which *rows* a query can return, not which
*columns* within an allowed row. There's no field in this schema sensitive enough to need
per-column redaction (a shared document's content is meant to be fully visible to whoever
it's shared with), so this didn't come up — flagging it here because it's the kind of thing
that would matter the moment a "redact this field from certain viewers" requirement showed
up, and RLS alone doesn't solve it (a Postgres `view` with column-level grants, or an RPC
that assembles a restricted shape, would).

## File import

Deliberately scoped to `.txt` and `.md` only (stated in the README and in the import
button's tooltip), not `.docx`. A real `.docx` importer means either shipping a WASM/Node
docx-parsing library or doing it server-side with something like `mammoth` — doable, but it
was a worse use of the timebox than making the two simpler formats actually work well,
including a hand-rolled (not pulled from a dependency) Markdown→TipTap-JSON converter
(`src/lib/markdown-to-tiptap.ts`) covering headings, bold/italic, and both list types. It's
intentionally not full CommonMark (no nested lists, tables, links, code blocks) — see the
"what's not included" list in the README for what a fuller version would add.

## Folder structure

```
src/app/(auth)/{login,signup}/        — auth pages
src/app/documents/                    — document list
src/app/documents/[id]/               — editor page (server component: fetch + access check)
src/app/api/documents/                — create, import
src/app/api/documents/[id]/           — update (PATCH), delete
src/app/api/documents/[id]/share/     — grant/revoke access
src/components/                       — DocumentEditor, EditorToolbar, ShareDialog, etc.
src/lib/supabase/{client,server}.ts   — browser vs. server Supabase clients
src/middleware.ts                     — refreshes the auth session, redirects signed-out users
supabase/migrations/                  — schema, RLS policies, triggers
scripts/seed-users.ts                 — creates the two demo accounts + a sample shared doc
```

## What was prioritized, and what was cut

Prioritized: a real multi-user access model enforced at the database layer (not just
hidden UI), an editing experience that's actually usable (toolbar, autosave, list/heading
support), and a deployable-by-default stack (free hosting on both ends, no credit card
anywhere in the setup). Cut: real-time collaboration, version history, and `.docx` — all
listed as explicit stretch/non-goals in the brief, and all meaningfully larger scope than
anything else here.
