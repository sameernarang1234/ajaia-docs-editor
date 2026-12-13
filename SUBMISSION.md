# Submission contents

- **Source code**: this folder (`ajaia-docs-editor/`), full working tree including git history.
- **README.md** — setup/run instructions, demo accounts, what's included vs. deliberately cut.
- **docs/architecture.md** — architecture note: stack choices, data model, how sharing/
  visibility is enforced (Row Level Security), tradeoffs.
- **docs/ai-workflow.md** — AI workflow note: tools used, where AI sped things up, what was
  changed/rejected, how correctness was verified.
- **Live product URL**: https://ajaia-docs-editor-olive.vercel.app
- **Source repository**: https://github.com/sameernarang1234/ajaia-docs-editor
- **Walkthrough video**: `<fill in — unlisted Loom/YouTube link, in walkthrough-video-url.txt>`
- **Demo/test accounts**: see README's "Demo accounts" table (`alice@demo.test` /
  `bob@demo.test`, password `Password123!` for both) — these exercise the sharing flow
  directly; a reviewer can also sign up their own account via `/signup`.
- **Screenshots**: `screenshots/` in the submission folder — login, documents list, editor,
  and the share dialog, taken on the live production deployment.

## What's working

- Document create/rename/edit/reopen with rich text (bold, italic, underline, headings,
  bulleted/numbered lists), autosaved.
- File import for `.txt` and `.md` into a new document.
- Sharing by email with view-only or edit access; owned vs. shared documents are visually
  distinct in the documents list.
- Persistence across refresh, enforced via Postgres + Row Level Security (not just hidden
  in the UI).
- One automated test suite (`npm test`), covering the Markdown import converter.

## What's incomplete / explicitly out of scope

See the README's "What's deliberately not included" section: no real-time co-editing, no
comments/version history/PDF export, no `.docx` import, no roles beyond view/edit.

## What I'd build next with another 2-4 hours

1. Markdown export (invert the existing import converter).
2. A notification when someone shares a document with you (currently it just appears in
   "Shared with you" on next load — no toast/email).
3. Swap the hand-rolled Markdown parser for a proper CommonMark library to handle edge
   cases (nested lists, links, code blocks) the current one intentionally skips.
