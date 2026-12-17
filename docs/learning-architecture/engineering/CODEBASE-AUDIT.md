# Codebase & Database Audit (O0)

- **Base commit:** `0bcd307` (main, 2026-12-18). Engine work is on branch `feat/learning-engine` in a separate worktree, so the uncommitted work in the main working tree (dashboard/sanctuary redesign, nav, planner) was not touched.
- **Auditor:** Claude (Opus), engineering scope only. This is not a curriculum audit; that belongs to the curriculum team (Gemini) under `docs/learning-architecture/curriculum/`.

## Actual stack (verified from source, not assumed)

| Layer | Fact |
|---|---|
| Framework | vinext 1.4 (Next.js App Router API on Vite 8), RSC + Server Actions |
| Runtime | Cloudflare Workers (`nodejs_compat`), Workers Builds deploys `main` on push |
| DB | Cloudflare D1 (SQLite) via Drizzle ORM; migrations in `migrations/` (0000, 0001 before this work) |
| Auth | Single owner. `AUTH_MODE=password` in production (`wrangler.jsonc`), Cloudflare Access JWT otherwise. Every query is scoped by `userId` (`requireUser()`) |
| Curriculum | **Not in the DB.** Markdown + YAML in `content/`, compiled at build time by `scripts/build-content.ts` into `generated/registry.js` (metadata) and `public/_content/lessons/*.json` (bodies, served via ASSETS) |
| Tests | Vitest (`tests/`, Node env), Playwright (`e2e/`, dev server + local D1 + dev auth bypass) |
| Lint | **No linter configured** (no ESLint/Biome config, no `lint` script) |

## Curriculum inventory (from the compiled registry)

13 disciplines · 61 modules · 250 topics · **435 lessons (all `published`)** · 40 library entries · 217 references · 2 content learning paths (`foundations-of-mastery`, `voice-and-rhetoric`).

Lesson IDs are stable dotted strings (`<discipline>.<topic>.<slug>`). User tables reference them as text.

Lesson frontmatter already contains `prerequisites[]` (validated acyclic by `lib/content/validate.ts`), `relatedLessons[]`, `relatedDisciplines[]`, `learningObjectives[]`, `exercises[]` (with rubric strings) and `recall[]`.

## Existing features relevant to this work

| Feature | Where | Reuse decision |
|---|---|---|
| Learning Paths | `content/learning-paths/*.yaml`, `/paths`, `/paths/[pathId]` | Kept. Roadmap added as `/paths/roadmap` rather than a competing page |
| Recommended next | `recommendNext()` in `lib/server/data.ts` (in-progress first, then lessons whose prerequisites are complete, breadth-first) | Replaced on the dashboard by the deterministic engine. The old behaviour is kept as its lowest-priority fallback rule. The function is left in place because uncommitted dashboard code may still call it |
| Progress | `lesson_progress` (`in_progress`/`completed`) | Reused as the **progress** dimension, unchanged |
| Mastery | `mastery_assessments` (0–5, per discipline/topic, self-assessed; levels ≥3 need evidence) + `mastery_evidence` | Kept unchanged. The lesson-level 0–6 framework lives in the new `learning_evidence` table, so existing history isn't re-scaled |
| SRS review | `review_cards` / `review_history`, keyed by `sourceKey = lessonId#i` | Reused as a "due review" input to recommendations |
| Training / Journal / Portfolio | `training_sessions`, `exercise_submissions`, `journal_entries`, `portfolio_items` | Reused as linkable artifacts for evidence (owner-checked) |
| Daily planner | `training_plans` / `settings.daily_target_minutes` | The daily target minus minutes trained today is the "available study time" tie-break |
| Knowledge Map | `/map` (React Flow, structure plus the user's custom nodes) | Kept. The data-backed concept graph is a separate route, `/map/knowledge` |
| Sanctuary | `app/sanctuary/` exists only as **uncommitted** work in the main tree | Not touched. Kept distinct from the knowledge graph |
| Backup | `lib/backup/format.ts` (`BACKUP_TABLES`) | New user tables were added so backups stay complete |

## Baseline (before any change, commit `0bcd307`)

| Check | Command | Result |
|---|---|---|
| Content validation | `npm run content:validate` | pass (435 lessons) |
| Unit tests | `npm test` | **57/57 pass** (7 files) |
| Typecheck | `npx wrangler types && npx tsc --noEmit` | pass (fails without `wrangler types` because `worker-configuration.d.ts` is generated) |
| Build | `npx vite build` | pass |
| Lint | — | not available |
| E2E | not run at baseline. Run after the change (see FINAL-REPORT) | — |

## Risks noted

- **Worker size:** the 3 MiB limit led to commit `2e4461c` (bodies moved to ASSETS). `generated/learning.js` is bundled into the Worker. A full 435-lesson handoff with assessments could be large, so check `dist/server` size after the first real import. The mitigation is to move assessments to ASSETS the same way.
- **Parallel work:** the main working tree has uncommitted edits to `app/page.tsx` (the dashboard is being moved to `app/dashboard/`), `nav.ts`, `lib/actions/*`. This branch changes `app/page.tsx` in one place (the Recommended Next card), so merging will need a small manual resolution (see INTEGRATION.md).
- A `vite dev` server from the main tree was listening on port 5173. E2E for this branch was run on port 5199 with `reuseExistingServer: false`, so it couldn't test the wrong tree.
