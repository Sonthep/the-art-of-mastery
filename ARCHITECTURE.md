# Architecture

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **vinext** 1.4 (Next.js App Router API on Vite 8) | Next.js-compatible routing, RSC and Server Actions that run natively in workerd through `@cloudflare/vite-plugin`. One adapter only, no OpenNext. |
| Runtime | Cloudflare Workers (`nodejs_compat`) | Free Plan |
| Database | Cloudflare D1 + Drizzle ORM | SQLite, local via wrangler/miniflare |
| Validation | Zod | Every server action and API input |
| Auth | Cloudflare Access + in-worker JWT verification (`jose`) | No passwords stored |
| UI | Tailwind CSS v4, shadcn-style components, Lucide icons | |
| Content | Markdown + YAML frontmatter, compiled at build time | No runtime filesystem on Workers |
| Charts / graph | Recharts, React Flow (`@xyflow/react`) | |
| Math | KaTeX (rendered at build time) | |
| Tests | Vitest (unit), Playwright (e2e) | |

## Request flow

```
Browser ──► Cloudflare Access (edge login) ──► Worker
                                                │
                                proxy.ts: verify Access JWT (or loopback dev bypass)
                                          same-origin check for mutations
                                          security + no-store headers
                                                │
                              App Router (RSC) pages / Server Actions / route handlers
                                                │
                             lib/server/session.ts requireUser() → profile row (D1)
                                                │
                                  Drizzle queries always scoped by userId
```

`requireUser()` re-runs the same verification inside the render, so a page or
action is never reachable without a verified identity even if the proxy matcher
changes.

## Folders

```
app/                 Routes (App Router). Each feature is a folder: curriculum, lessons, training,
                     planner, review, progress, journal, portfolio, library, map, references, paths,
                     search, notes, settings, api/{search,export,backup/restore}
components/          ui/ primitives, shell/ (sidebar, palette), lesson/, training/, review/,
                     charts/, map/, knowledge/, journal/, settings/
lib/auth/access.ts   Pure auth logic (JWT verify, dev-bypass rules, CSRF check) — unit tested
lib/server/          env, db, session, user settings, data queries, planner, milestones, backup I/O
lib/actions/         "use server" actions, one file per feature; all Zod-validated and owner-scoped
lib/domain/          Pure logic: SRS scheduling, planner recurrence, constants
lib/content/         Content schema, compiler, validator, Markdown pipelines, search, registry access
lib/backup/format.ts Pure backup validation — unit tested
lib/db/schema.ts     Drizzle schema (22 tables)
content/             Source content (YAML + Markdown)
generated/           Build output of the content compiler (git-ignored, regenerated on dev/build/test)
scripts/             build-content.ts
migrations/          D1 SQL migrations
tests/               Vitest unit tests
e2e/                 Playwright tests
```

## Content pipeline

`scripts/build-content.ts` reads `content/**`, validates it with Zod and
`lib/content/validate.ts` (IDs, references, prerequisite cycles, required
sections for published lessons), renders lesson Markdown to HTML once
(remark → rehype, callouts, KaTeX, heading anchors, TOC) and writes:

- `generated/registry.js` — curriculum structure and metadata (no bodies)
- `generated/search-index.js` — search documents
- `generated/lessons/<id>.js` — one module per published lesson body, loaded lazily via `import.meta.glob`

This keeps the Worker free of filesystem access and Markdown parsing for
curated content. **User-written** Markdown (notes, journal, portfolio) is
rendered at request time by `lib/content/user-markdown.ts` with raw HTML
disabled and `rehype-sanitize`.

## Key design decisions

- **Progress ≠ mastery.** Lesson completion is tracked in `lesson_progress`;
  mastery (0–5) only changes through an explicit assessment, and levels ≥ 3
  require practical or real-world evidence.
- **Deterministic SRS.** Fixed ladder (default 1, 3, 7, 14, 30, 60, 90, 180 days,
  editable in Settings). Again → step 0, Hard → same step, Good → +1, Easy → +2.
  Pure function in `lib/domain/srs.ts`.
- **Dates are local.** All "today" logic uses the user's timezone (default
  `Asia/Bangkok`) via `Intl`, never the server clock's date.
- **Objective vs subjective.** Analytics shows measured data (minutes, sessions,
  reviews, completions) separately from self-ratings.
- **Free Plan limits.** Backup restore is chunked client-side (≤ 200 rows/request,
  ≤ 95 bound parameters/statement); the knowledge map loads progressively.
- **No caching of personal data.** Root layout is `force-dynamic`; the proxy
  sets `Cache-Control: private, no-store`.
