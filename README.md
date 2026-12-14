# The Art of Mastery · ศาสตร์แห่งความเชี่ยวชาญ

A private, single-user web app for long-term personal development: a structured
curriculum of 13 disciplines, a lesson reader, a training ground, a daily planner,
spaced repetition, mastery tracking, a journal, a portfolio, and a knowledge map.

It runs on **Cloudflare Workers + D1** (Free Plan compatible), is protected by a
built-in owner password (or **Cloudflare Access**, switchable), and uses **no AI APIs**. All scoring is deterministic or
self-assessed.

## Quick start (local)

Requirements: Node.js 22+ (tested on 24), npm.

```bash
npm install
cp .dev.vars.example .dev.vars        # local-only auth bypass, see below
npm run db:migrate:local              # creates the local D1 database
npm run dev                           # http://localhost:5173
```

`npm run dev` compiles the content first (`content:build`). Local data lives in
`.wrangler/state` (git-ignored).

**Local authentication.** `.dev.vars` sets `ENVIRONMENT=development` and
`AUTH_DEV_BYPASS=true`. The bypass only works when *both* are set **and** the
request host is a loopback address (`localhost`, `127.0.0.1`, `[::1]`). In
production it is ignored (see [SECURITY.md](SECURITY.md)).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Content build + Vite dev server (workerd runtime, local D1) |
| `npm run build` | Content build + production build to `dist/` |
| `npm run start` | Serve the built worker locally with `wrangler dev` |
| `npm run typecheck` | Content build, `wrangler types`, `tsc --noEmit` |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright; starts/reuses the dev server, **writes to local D1**) |
| `npm run content:build` | Compile `content/` → `generated/` |
| `npm run content:validate` | Validate content without writing |
| `npm run db:generate` | Generate a migration from `lib/db/schema.ts` |
| `npm run db:migrate:local` / `db:migrate:remote` | Apply migrations |
| `npm run deploy` | Deploy the built worker (Workers Builds also runs it on every push to `main`) |
| `npm run auth:set-password` | Set/change the owner password (password mode) |

## Status

| Area | State |
|---|---|
| App features (all 16 spec sections) | Implemented; core flows covered by e2e tests |
| Curriculum structure | 13 disciplines · 61 modules · 250 topics · 435 lessons outlined |
| Published lessons | **30** complete 22-section lessons; 405 readable short practice drafts pending expansion and reference review (see [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md)) |
| References | 66 entries, **none yet marked verified** — 26 flagged `requires_verification` |
| Tests | 55 unit tests, Playwright browser tests including draft navigation |
| Deployment | Deployed to Cloudflare Workers (`the-art-of-mastery.the-art-of-mastery.workers.dev`), password mode, auto-deployed on push to `main` (Workers Builds) — see [DEPLOYMENT.md](DEPLOYMENT.md) |

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — stack, request flow, folders, design decisions
- [DATABASE.md](DATABASE.md) — tables, migrations, backup format
- [CURRICULUM.md](CURRICULUM.md) — disciplines and published lessons
- [CONTENT_GUIDELINES.md](CONTENT_GUIDELINES.md) — how to write and verify lessons
- [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md) — what to write next
- [SECURITY.md](SECURITY.md) — auth model and safeguards
- [DEPLOYMENT.md](DEPLOYMENT.md) — Cloudflare setup, step by step
- [ROADMAP.md](ROADMAP.md) — completed / remaining checklist
- [CHANGELOG.md](CHANGELOG.md)
