# AI workflow note

*Draft — review and adjust before submitting; this should reflect your own account of the session.*

## Tools used

Claude Code (Anthropic), using the Sonnet model, as the primary pair-programmer for this
entire build — scaffolding, schema design, RLS policies, API routes, UI components, the
Markdown converter, and this documentation.

## Where AI materially sped up the work

- **Boilerplate that would otherwise eat the timebox**: Next.js/Supabase auth wiring
  (`src/lib/supabase/{client,server}.ts`, `src/middleware.ts`), the TipTap editor
  integration, and the CRUD API routes. None of this is hard, but typing it all out by
  hand is exactly the kind of work a 4-6 hour budget can't afford to spend on.
- **RLS policy drafting**: writing correct Postgres Row Level Security policies by hand is
  easy to get subtly wrong (recursive policy references, missing `WITH CHECK` clauses).
  Having a first draft generated, then reading it line-by-line against "what should user X
  be able to see/do," was faster than writing from scratch and still required real review.
- **The Markdown→TipTap-JSON converter**: a small, self-contained parsing function with
  clear inputs/outputs — a good candidate for AI-first-draft-then-review, and fast to
  unit-test against once written.

## What AI-generated output was changed or rejected

- The first draft of the `documents` RLS policies had `documents` and `document_shares`
  policies subquery each other directly, which risks exactly the kind of recursive-policy
  evaluation problem Postgres RLS is known for. Reworked to make `document_shares` grants
  check against `documents.owner_id` only in one direction, avoiding the cycle.
- Rejected an initial suggestion to store editor content as sanitized HTML. TipTap's native
  JSON format round-trips losslessly and removes an entire class of HTML-sanitization bugs
  (XSS via stored rich text) — storing structured JSON in a `jsonb` column is both simpler
  and safer than storing and re-parsing HTML strings.
- Rejected building a full CommonMark-compliant Markdown parser (AI suggested pulling in a
  larger library) in favor of a small, explicitly-scoped converter that handles exactly the
  Markdown subset this app's editor supports (headings, bold/italic, two list types) —
  matches the brief's "keep the project intentionally scoped" constraint better than a
  general-purpose dependency would have.
- Initially used Next.js's experimental "Cache Components" prerendering feature from the
  default scaffold without checking it against an auth-gated app; it broke the production
  build (every page needs per-request cookies, so nothing here is prerenderable). Diagnosed
  from the actual build error and disabled it rather than annotating every page — the
  simpler fix for an app that's entirely dynamic by nature.

## How correctness, UX, and reliability were verified

- `npm run build` (TypeScript + Next.js production build) run and fixed to a clean pass
  before calling any piece "done" — not just eyeballing the code.
- `npm test` — a real, non-trivial test suite for the Markdown converter (headings, nested
  bold/italic within one line, consecutive-list grouping, blank-line paragraph splitting,
  empty input) run and passing, not written-and-never-run.
- RLS policies were read against each of the three roles that matter (owner, shared
  view-only user, shared edit user) and matched against the application's own permission
  checks in the API routes, checking the two layers agree rather than trusting either alone.
- [Fill in after manual testing: sign in as both demo accounts, confirm Alice sees her
  document under "Owned," Bob sees it under "Shared" with a "View only" badge and cannot
  edit it, then share a new document from Alice to Bob with edit access and confirm Bob can
  now type in it.]
