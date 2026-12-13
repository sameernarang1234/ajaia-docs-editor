# Docs — a lightweight collaborative document editor

A small Google-Docs-inspired editor built for the Ajaia "Candidate Assessment Portal" take-home.
Next.js (App Router) + TipTap (rich text) + Supabase (Postgres, Auth, Row Level Security).

## What's included

- Create / rename / edit / reopen documents, with rich text: bold, italic, underline,
  headings (H1/H2), bulleted and numbered lists. Autosaves ~800ms after you stop typing.
- Import `.txt` or `.md` files into a brand-new document. **Only `.txt` and `.md` are
  supported** — stated here and in the import button's tooltip. `.md` gets a basic
  conversion (headings, bold/italic, bullet/numbered lists); `.txt` becomes one paragraph
  per line. Max file size 1MB.
- Sharing: a document's owner can grant another signed-up user view-only or edit access by
  email. The documents list separates "Owned by you" from "Shared with you", and a shared
  document shows a "View only" / "Can edit" badge.
- Persistence via Postgres (Supabase). Row Level Security enforces access at the database
  level, not just in the UI — a user literally cannot query a document they don't own or
  that wasn't shared with them.
- Auth via Supabase email/password. Two demo accounts are seeded for reviewers (below).

## What's deliberately not included

- No real-time multi-cursor editing (last save wins if two people edit at once — TipTap
  supports CRDT-based collaboration via `@tiptap/extension-collaboration`, but wiring up
  Yjs + a sync server was out of scope for the timebox).
- No comments/suggestion mode, no version history, no PDF export.
- No `.docx` import — only `.txt`/`.md`, see above.
- No granular permission levels beyond view/edit (no "can re-share," no per-field redaction).
- No file attachments separate from document import (upload = "turn this file into a
  document," not "attach a file to a document").

With another 2-4 hours, the next things worth building: Markdown export (the import
converter already has the data structure to invert), a "shared with me, edit requested"
notification, and replacing the custom Markdown parser with a proper CommonMark library
for edge cases (nested lists, code blocks, links).

## Local setup

1. **Create a free Supabase project** at supabase.com (no credit card required on the free
   tier). Note its Project URL and anon public key from Project Settings → API.
2. Copy `.env.example` to `.env` and fill in `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and (for seeding only) `SUPABASE_SERVICE_ROLE_KEY`.
3. Run the migrations in `supabase/migrations/` against your project, in order — either
   paste each file's contents into the Supabase SQL Editor, or, if you have the Supabase
   CLI linked to the project: `supabase db push`.
4. Install dependencies and seed the two demo accounts:
   ```
   npm install
   npm run seed
   ```
5. `npm run dev` and open http://localhost:3000.

## Demo accounts (for reviewing the sharing flow)

| Email | Password | Role in the demo |
|---|---|---|
| `alice@demo.test` | `Password123!` | Owns a document already shared (view-only) with Bob |
| `bob@demo.test` | `Password123!` | Sees Alice's document under "Shared with you" |

Sign in as either to see the seeded "Welcome (shared demo)" document. Create your own
documents and share them between the two accounts (or sign up a third account) to exercise
the full flow.

## Running tests

```
npm test
```
Covers `src/lib/markdown-to-tiptap.ts` — the Markdown→editor-JSON conversion used by file
import (headings, lists, bold/italic, paragraph splitting, empty input).

## Architecture

See [`docs/architecture.md`](docs/architecture.md) for the full write-up (stack choices,
data model, how sharing/visibility is enforced, and tradeoffs).

## AI workflow note

See [`docs/ai-workflow.md`](docs/ai-workflow.md).
