<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project rules

Instructions for AI coding agents (Claude Code, Codex, Cursor…) and a short checklist for people.

## What this is

A Next.js 16 App Router site over jsonplaceholder: feed `/`, post `/post-{id}`,
comments `/post-{id}-comments`. Decisions are recorded in `docs/adr/` — read them before
changing routing or the feed.

## Invariants

- **URLs are built only through `routes` in `src/lib/routes.ts`.** Never concatenate
  `"/post-" + id`. Public URL patterns live there and are reused by `next.config.ts`.
- Pages live at internal paths (`app/posts/[id]`), the public URLs are rewrites. Do not add a
  root catch-all segment (`app/[slug]`) — see ADR 0001.
- The browser never calls jsonplaceholder. Upstream access is server-only:
  `src/lib/api/jsonplaceholder.ts` (plain fetchers, zod-validated) → `src/lib/api/queries.ts`
  (`'use cache'` policy). Pages and Server Functions use `queries.ts`.
- Validate every upstream response and every Server Function input with zod. Bound arguments
  and previous action state come from the client and are untrusted.
- Feed state lives in the URL (`?page`), not in client state — see ADR 0002.
- Keep reading working without JavaScript: Show More is a link and pages are complete HTML,
  not content streamed behind `<Suspense>` (an inline script reveals that). `e2e/no-js.spec.ts`
  guards this. Posting a comment needs JavaScript (see the comment on `SubmitButton`).
- Post and comments pages export `ensureStatic = "navigation"`: unknown ids render fully before
  the response starts, so 404/308 keep their status. Don't add request-time data there.

## Commands

```bash
npm run dev            # dev server, http://localhost:3000
npm run check          # lint + typecheck + unit/integration tests
npm run build && npm run test:e2e   # Playwright against the production build
```

`PW_CHANNEL=chrome` runs E2E in the installed Google Chrome instead of a downloaded browser.

## Before you finish

- `npm run check` passes; for routing, feed or form changes also `npm run test:e2e`.
- New behaviour has a test at the cheapest level that proves it (unit → integration → E2E).
- No secrets, `.env*` files or build output in the diff.
