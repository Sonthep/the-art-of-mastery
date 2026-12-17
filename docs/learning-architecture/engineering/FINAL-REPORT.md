# Final Report: Intelligent Learning Architecture (engineering)

> **Current state (checkpoint 3): Foundation Release Candidate.** See **FOUNDATION-RC.md** for the scope, the readiness checklist, verified results and open decisions. The sections below record checkpoint 1 (infrastructure before the pilot). Where they say "not delivered" or "blocked", FOUNDATION-RC.md and INTEGRATION.md supersede them.

Branch `feat/learning-engine` · base `0bcd307` · pushed to `origin/feat/learning-engine` only, **not merged or deployed**. Migration 0002 is **not** applied to production.

## Summary

The infrastructure is implemented and tested end to end: handoff contract, importer and validator, separate readiness/progress/mastery services, assessment and evidence flow, deterministic recommendations, lesson Before/After panels, the 4-view roadmap, the knowledge-graph explorer, and dashboard integration.

**Production curriculum integration is blocked** because the curriculum handoff (Gemini) has not been delivered. Until it is, the app shows honest unknown states instead of invented data.

## Implemented features

| Requirement | Implementation |
|---|---|
| Handoff contract v1 | `lib/learning/contract.ts` (Zod, all 12 file shapes) |
| Safe, repeatable, source-traceable import | `lib/learning/import.ts`, `lib/learning/load.ts`, `scripts/build-content.ts` (all-or-nothing at build time, provenance per record), `scripts/learning-import.ts` (dry run) |
| Required DAG and six relationship kinds | `lib/learning/graph.ts`. Only reviewed `required_prerequisite` edges are enforced. Content frontmatter prerequisites become non-locking recommendations |
| Readiness ≠ progress ≠ mastery | `lib/learning/state.ts`: readiness `not_assessed/foundation_needed/partially_ready/ready_to_learn`, progress from `lesson_progress`, mastery 0–6 from evidence only |
| Diagnostic bypass and prior evidence | Diagnostic pass (objective items plus required criteria) or declared prior experience. Both explicit and reversible (`readiness_overrides`) |
| Assessment and evidence | `lib/learning/assessment.ts` + `/lessons/[id]/assess/[key]`: exact-match auto-check only where an answer key exists, no hidden or AI grading. Evidence classes `objective` / `linked` / `self_reported` are stored and shown separately. Levels ≥3 need an owner-verified artifact (submission, portfolio, journal or session) |
| Deterministic recommendations with reasons | `lib/learning/recommend.ts`: 8 ordered rules (review → continue → goal → prerequisite → path → continuation → interest → available). Time fit is a tie-break only. Every item has a Thai reason and a link. Never locks |
| Lesson page Before/After Learning | `components/learning/lesson-panels.tsx`: objectives, difficulty (only if known), time, required and recommended prerequisites with reasons and status, readiness, diagnostic link, goal toggle; evidence-based vs self-reported mastery, assessments, typed related lessons, recommended next. The original body and all existing sections are untouched |
| Roadmap / Skill Tree / List / Dependency | `/paths/roadmap` (server-rendered, keyboard-accessible, bounded neighbourhoods, `<details>` progressive disclosure, no new dependencies). Current phase and position, path progress, active-path selector, goals and interests |
| Knowledge map (7 node / 6 edge types) | `/map/knowledge` + `lib/learning/knowledge.ts`: search, node/edge/discipline filters, completed and gap highlights, node detail with required knowledge, applications, connections, disciplines and mastery. Separate from `/map` and from Sanctuary |
| Dashboard | `components/learning/recommended-next-card.tsx` replaces the old Recommended Next card: reasoned recommendations plus foundation gaps. Today's Plan stays first |
| Data | Migration `0002_learning_architecture.sql` (additive), schema in `lib/db/schema.ts`, backup coverage in `lib/backup/format.ts` |

## Changed files

New: `lib/learning/{contract,import,load,graph,state,assessment,recommend,runtime,phases,knowledge}.ts`, `lib/server/learning.ts`, `lib/actions/learning.ts`, `components/learning/{readiness-badge,recommended-next-card,lesson-panels}.tsx`, `app/paths/roadmap/page.tsx`, `app/map/knowledge/page.tsx`, `app/lessons/[lessonId]/assess/[assessmentKey]/page.tsx`, `scripts/learning-import.ts`, `migrations/0002_learning_architecture.sql` (+ meta snapshot), `tests/{learning-import,learning-engine,backup-compat}.test.ts`, `tests/fixtures/learning-fixture.ts`, `e2e/learning.spec.ts`, `docs/learning-architecture/engineering/*`.

Modified: `app/lessons/[lessonId]/page.tsx` (panels inserted; the header "ควรเรียนก่อน" strip moved into the Before panel with reasons), `app/page.tsx` (Recommended Next card), `app/paths/page.tsx` (roadmap link), `app/map/page.tsx` (graph link), `scripts/build-content.ts` (import step + `generated/learning.js`), `lib/db/schema.ts`, `lib/backup/format.ts`, `package.json` (`learning:validate`), `migrations/meta/_journal.json`, `DATABASE.md`.

## Migration and import instructions

See IMPLEMENTATION-PLAN.md §Migration and rollback and INTEGRATION.md §Commands. In short:

1. Back up production.
2. `npm run db:migrate:remote` (after review only).
3. Deploy.
4. When the handoff arrives: run `npm run learning:validate`, then build.

## Test results (actually run, 2026-12-18, in this worktree)

| Check | Command | Result |
|---|---|---|
| Content validation | `npm run content:validate` | pass (435 lessons) |
| Handoff dry run | `npm run learning:validate` | "no manifest — handoff not delivered" (expected) |
| Typecheck | `npx tsc --noEmit` | pass |
| Unit tests | `npm test` | **102/102 pass** (baseline 57 + 45 new: importer 18, engine 25, backup compatibility 2) |
| Production build | `npm run build` | pass |
| E2E | `npx playwright test` on port 5199 (temporary config, own server; main tree's 5173 avoided) | **19/19 pass** (15 existing + 4 new) |
| Migration on existing data | `wrangler d1 migrations apply --local --persist-to <copy of local D1>` | applied; existing row counts unchanged (progress 2, notes 1, profiles 1) |
| Visual check | Screenshots of the lesson, roadmap, dependency and dashboard pages | consistent with the dark-academia theme |
| Lint | — | **not available** (no linter in the project) |
| Remote migration / deploy | — | **not run** (needs approval) |

Checkpoint 3 (Foundation RC, real pilot data): 128/128 unit tests, 24/24 E2E (twice), 0 axe violations in 32 checks at 375px and 1280px, Worker 1772.67 KiB gzip. Details are in FOUNDATION-RC.md §2. Still not verified: a manual screen-reader pass.

## Data coverage and remaining gaps

- Curriculum handoff records imported: **0 / 435**. Enforced prerequisites: **0**. Assessments: **0**. Knowledge nodes: **0**.
- Pending until data exists: the vertical-slice E2E (diagnostic → assessment → mastery → recommendation) on real lessons; the integration-exercise UI and the dashboard's "Skills to Practice" and "Cross-disciplinary Application" sections (the importer already validates `integration-exercises.json` and `gaps.json`); aligning the engine with `recommendation-rules.md`.
- Feedback loop status: Assess (diagnostic) → Prepare (prerequisite recs) → Learn (lesson) → Recall (existing SRS) → Practice (Training Ground, linked evidence) → Apply/Reflect (Journal/Portfolio links) → Evaluate (assessment page) → Adapt (recomputed every request) are wired. **Integrate** needs integration exercises from the handoff.

## Architecture decisions and limitations

- Curriculum semantics are compiled at build time, not stored in D1, matching how content already works. That makes the import transactional and reviewable in git.
- Readiness enforcement is deliberately narrow (reviewed required edges only), and nothing is ever locked.
- No "expert-verified" evidence class exists because there is no reviewer workflow. Objective checks support at most level 2.
- Existing discipline mastery (0–5) and the lesson framework (0–6) coexist. Unifying them is a product decision for the user.
- The phase mapping is provisional (a direct name match from the brief) until `paths.json` phases arrive.
- `recommendNext()` in `lib/server/data.ts` is kept for compatibility with uncommitted dashboard code. Its behaviour now lives as rule 8.
- Known UI nit (pre-existing): the lesson header's publication badge for `published` reads "พร้อมเรียน", which can be confused with readiness "พร้อมเรียน · Ready to Learn". Consider renaming it to "เผยแพร่แล้ว".

## Follow-up tasks

1. Relay the INTEGRATION.md §Proposals to Gemini.
2. Dry-run the pilot as soon as it is committed.
3. Merge-resolve the dashboard card into the new `app/dashboard` once that work is committed.
4. Decide on the mastery-scale unification.
5. Add a nav entry for the roadmap after the main-tree `nav.ts` changes land.
