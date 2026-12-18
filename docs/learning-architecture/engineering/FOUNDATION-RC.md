# Foundation Release Candidate: Phase 1 · Foundations of Mastery

**Branch:** `feat/learning-engine` (worktree `aom-learning-engine`) · **Base:** `0bcd307` · **Date:** 2026-12-18
**Status:** RC is ready for owner review. It is **not merged, not deployed, and no production migration has been run.**

Scope (from the user's "Foundation First" adjustment): ship a fully working Phase 1 learner journey on the existing infrastructure. Pause feature expansion, advanced graph work and full-curriculum integration.

## 1. What is in the RC

| Area | Content |
|---|---|
| Curriculum data | Gemini handoff snapshot, copied unmodified into `docs/learning-architecture/curriculum/` (content hash `ae49e89dd0833495`, identical to the main tree at 01:23). Status is `partial`: 73 of 435 lessons audited. **Foundation scope: Core 14 and Extended 16 lessons, all with reviewed metadata and at least one assessment (28 of 30 have auto-checked items).** It also includes 4 paths, 86 relationships (4 enforced), 50 assessments, 58 knowledge nodes, 35 edges, 7 integration exercises and 12 gaps |
| Lesson content | 7 Core lessons at v1.2 (Tier A, about 16–17k characters each), applied as an exact `git diff` of the main tree's uncommitted edits: what-learning-science-tells-us, the-spacing-effect, knowing-the-limits-of-your-knowledge, arguments-premises-and-conclusions, system-1-and-system-2, what-deliberate-practice-is-and-is-not, stocks-flows-and-feedback-loops |
| Discover | `/paths/foundation` (new): Core, then Extended, in order. Each step shows **why** (the path's reason), progress, readiness, evidence-based mastery, minutes, a diagnostic link and whether exercises exist. The next step is highlighted, and due reviews link to `/review`. `/paths` has a "เริ่มที่นี่ · Phase 1" card, and the dashboard's Recommended Next card links to the Foundation path when it is the active path (the default) |
| Readiness | Lesson page Before panel: readiness, difficulty (`พื้นฐาน/ปานกลาง/ขั้นสูง`), Bloom complexity, required and recommended foundations with reasons, a diagnostic link, and a reversible prior-experience declaration (affects readiness only) |
| Study / recall / practice | Existing lesson reader and recall questions, plus "add to review" (SRS) and the assessment page (`/lessons/<id>/assess/<key>`): auto-checked items, readiness criteria, self-rating and linked evidence |
| Record / track | `learning_evidence` (objective evidence caps at level 2; level 3 and above needs a linked artifact; self-reported evidence is shown separately), `lesson_progress`, and per-path progress |
| Review | Existing `/review` SRS. A due review is recommendation rule 1 |
| Next | Deterministic recommendations with a Thai reason each (review → continue → goal → prerequisite → path → continuation → interest → available) |
| Outside Foundation | Every lesson stays open. Unaudited lessons show `ยังไม่ได้ประเมิน · Not Assessed`, `ยังไม่มีหลักฐาน · No evidence`, and "no reviewed assessment for this lesson". Nothing is synthesized |

## 2. Readiness checklist

Legend: ✅ verified by a command or test that was actually run · ⚠️ verified with caveats · ⬜ not done / needs the owner.

### Learner journey (E2E on real handoff data, `e2e/foundation.spec.ts`)
- ✅ Discover: `/paths` → Foundation card → `/paths/foundation` shows 14 Core steps, each with a "ทำไมต้องเรียน" reason, and a next-step button
- ✅ Assess readiness: a wrong diagnostic does not grant a pass; the correct answer (case- and space-insensitive) gives **Ready to Learn**; mastery is unchanged by the diagnostic
- ✅ Study: the lesson body renders; difficulty and complexity labels are shown
- ✅ Active recall: recall questions are added to the review system
- ✅ Practice and record: an auto-checked assessment records objective evidence → mastery level shown on the lesson (≤ 2)
- ✅ Track progress: mark-complete → the Foundation page shows "เรียนจบแล้ว" and the Core count increases
- ⚠️ Review: `/review` renders after cards are added. New cards are first due after the first SRS interval, so the E2E does not do a due-today review; the existing review flow is covered by the original suite
- ✅ Next recommendation: the dashboard card shows reasoned lesson recommendations and links to the Foundation path
- ✅ Outside scope: an unaudited lesson is open, Not Assessed, with no evidence and no assessment offered
- ✅ Idempotent: the suite passed on repeated runs against the same local DB (the tests reset their own state)

### Existing functionality
- ✅ All 19 pre-existing and earlier E2E tests pass (24/24 total including the Foundation and regression tests)
- ✅ Unit tests: 128/128 (14 files). Typecheck passes. `content:validate` passes (435 lessons). The production build passes
- ✅ **Fixed a pre-existing crash:** the lesson page failed with `D1_ERROR: LIKE or GLOB pattern too complex` once a learner added recall cards to any lesson whose id is longer than 48 bytes (**360 of 435 lessons**). The cards query now uses a range instead of LIKE. Regression test: `e2e/regressions.spec.ts`
- ✅ **Fixed a pre-existing crash:** journal search failed for queries over about 16 Thai characters (same D1 limit). It now uses `instr()`, which also makes `%`/`_` literal. Regression test included

### Mobile and accessibility (axe-core 4.14.1, WCAG 2.0/2.1 A+AA, 375px and 1280px)
- ✅ 0 violations in 32 page×viewport checks: dashboard, Foundation, paths, real lesson, real diagnostic, roadmap (4 views), dependency view, knowledge graph, review, journal search, curriculum
- ✅ No horizontal overflow at 375px (fixed a recommendation-title overflow that real data exposed)
- ✅ Keyboard: every focus stop shows a visible focus ring (Foundation 38 stops, paths 8, assessment 20, lesson 41)
- ✅ Fixed 2 pre-existing issues: scrollable lesson tables are now focusable (`tabindex=0`), and the reading-width button's accessible name now includes its visible text
- ⬜ Manual screen-reader pass (NVDA/VoiceOver) not done

### Data integrity
- ✅ Migration `0002` is additive only. Applied to a copy of real local data: existing rows unchanged. Old backups without the new tables still validate
- ✅ Backups include `learning_goals`, `learning_evidence`, `readiness_overrides`
- ✅ The import is all-or-nothing; the build fails on any handoff error. The current handoff has 0 errors
- ✅ Discipline mastery (0–5) and lesson mastery (0–6) stay separate, with no conversion. Prior experience affects readiness only (static policy test)
- ✅ Every learner query is scoped by `userId`. Linked evidence is owner-checked

### Performance and size
- ✅ Worker bundle with the RC data: **9592.33 KiB / gzip 1772.67 KiB** (limit 3 MiB gzip; baseline 1722.18). Learning core 113 KB raw; bulky data is served as static assets
- ✅ Projected full 435-lesson handoff: about 1.85 MiB gzip
- ✅ Importer: 435 lessons and about 1.7k edges in 8 ms; readiness plus recommendations for 435 lessons in 11 ms

### Release gates for the owner
- ⬜ Review and approve this RC (diff: `git diff 0bcd307..feat/learning-engine`)
- ⬜ Commit or merge Gemini's curriculum folder and the 7 v1.2 lessons in the main tree, so the RC and main tree agree (see §4)
- ✅ Duplicate path name resolved: the YAML path was renamed to "ทัวร์ทุกศาสตร์ · A Tour of the Disciplines" (see §3)
- ⬜ Approve the production migration: `npm run db:migrate:remote` (additive; take a backup first)
- ⬜ Approve the merge to `main` → Workers Builds deploys automatically
- ⬜ Production smoke test after deploy: `/paths/foundation`, one diagnostic, mark complete, `/review`

## 3. Known limitations and open decisions

1. **Duplicate path name: resolved.** The existing YAML path `content/learning-paths/foundations-of-mastery.yaml` (13 steps) was renamed at the owner's request to "ทัวร์ทุกศาสตร์ / A Tour of the Disciplines", and its description now begins "เส้นทางสำรวจ" instead of "เส้นทางเริ่มต้นที่แนะนำ", so only Phase 1 is presented as the recommended start. The `id` (`foundations-of-mastery`) and steps are unchanged, so learners who already chose it as their active path are unaffected.
2. **Stale-revision warning (expected).** Gemini's manifest says `sourceCommit 0bcd307`, but the 7 Core lessons are v1.2 edits made after that. → Gemini should bump `sourceCommit` once those edits are committed.
3. **Two data warnings for Gemini** (they don't block import): `assess.verifying-ai.transfer` accepts `diagnostic_pass:assess.verifying-ai.transfer`, which is not a diagnostic; `assess.ten-methods-wise-reflection.practice` references `assess.yoniso-manasikara.diagnostic` (the actual key is `assess.yoniso.diagnostic`). Neither is in the Foundation scope.
4. **Retaking a diagnostic does not revoke an earlier pass.** A later wrong attempt leaves a previous `diagnostic_pass` in place, and the learner can remove it. This is intentional for now; confirm the policy.
5. **Agent-reviewed, not expert-reviewed.** Shown in the UI. There is no expert-verified evidence class.
6. **Open-ended answers are not scored.** Only exact-match items are auto-checked. Levels 3 and above need a linked artifact.
7. **Paused per scope:** integration-exercise UI, knowledge-graph expansion, and the dashboard's "Skills to Practice" and "Cross-disciplinary" sections. The data is imported and validated but not surfaced beyond `/map/knowledge`. No nav entry was added (`nav.ts` has uncommitted main-tree edits).
8. Wisdom batch-02 assessments (outside Foundation) are real, reviewed data and remain available on those lessons. Nothing was hidden.
9. A manual screen-reader pass has not been done. Workers Builds preview behaviour for non-main branches has not been checked.
10. In dev only, `vite dev` must be restarted after `npm run build` / `content:build` while it is running (a miniflare module-fallback error). This is not a production issue.

## 4. Merge note

The RC carries exact copies of uncommitted main-tree files (Gemini's curriculum folder and 7 lesson bodies). If the owner commits those in the main tree unchanged, the merge is clean. If Gemini edits them further, take Gemini's version and re-run `npm run learning:validate` and `npx playwright test e2e/foundation.spec.ts`. Never resolve conflicts in `docs/learning-architecture/curriculum/**` by hand-editing.
