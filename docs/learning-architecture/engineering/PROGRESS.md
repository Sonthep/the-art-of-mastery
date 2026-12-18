# Progress Checkpoints

## Checkpoint 1: 2026-12-18 · branch `feat/learning-engine` (base `0bcd307`)

**Done:** O0 audit · O1 contract, importer, build integration, dry-run, migration 0002, backup coverage · O2 graph, readiness, mastery, assessment scoring, actions · O3 lesson panels, assessment page, roadmap (4 views) · O4 recommendation engine · O5 dashboard card, `/map/knowledge`.

**Verified:** see FINAL-REPORT.md §Test results (all commands were actually run).

**Curriculum coverage imported:** 0 / 435. No handoff has been delivered, so production curriculum integration is blocked.

**Resume from here:**
1. When Gemini commits a pilot to `docs/learning-architecture/curriculum/` on their branch, run `npm run learning:validate -- --dir <path to their curriculum folder>` from this worktree.
2. Log the errors and contract mismatches in INTEGRATION.md and relay them through the user. Do not edit curriculum files.
3. After the user merges the validated pilot into this branch, run `npm run content:build`. It imports or fails. Then run the vertical-slice e2e: foundation → diagnostic → lesson → assessment → evidence → recommendation → dashboard and graph.
4. Build the UI for integration exercises and for the dashboard's Skills-to-Practice and Cross-disciplinary sections from the real data.
5. Check the Worker bundle size after a full import (3 MiB limit).

## Checkpoint 2: 2026-12-18 · independent validation (commit `5932720`)

Done while waiting for the pilot: mobile at 375px plus axe WCAG A/AA; keyboard focus; importer edge cases and scale; backup and migration on a copy of real data; request timing; Worker size baseline and projection; runtime split (core plus `/_content/learning/` assets). All results are in FOUNDATION-RC.md §2.

## Checkpoint 3: 2026-12-18 · Foundation Release Candidate (scope: "Foundation First")

**Pilot received** (uncommitted, in the main tree). Validated read-only from a snapshot. The first dry run rejected it because of **importer** mismatches, not data errors: the contract leaves the difficulty type open (Gemini uses `beginner|intermediate|advanced` plus Bloom pairs), and `manifest.batches` must list top-level files. After fixing the importer: **0 errors**.

**Integrated:** the unmodified handoff snapshot and the 7 Core v1.2 lesson bodies → `/paths/foundation`, the Foundation entry points, and a real-data E2E journey. Also fixed 2 pre-existing D1 LIKE crashes (lesson page with recall cards; journal search) and 2 pre-existing a11y issues.

**Verified:** 128 unit tests, 24/24 E2E (twice), 0 axe violations in 32 checks, build at 1772.67 KiB gzip. See FOUNDATION-RC.md.

**Resume from here:** the owner reviews the RC checklist (FOUNDATION-RC.md §2, "Release gates"). Don't expand beyond Foundation until the RC is approved.

## Checkpoint 4: 2026-12-18 · cross-disciplinary integration exercises

The Foundation RC and the redesigned dashboard are live on `main`. This step builds the integration-exercise UI on the 7 reviewed exercises in `integration-exercises.json`. No migration is needed.

**Built:**
- `/integration` lists the exercises with their disciplines, how many of their lessons the learner has prepared (completed, or evidence of level 2 or more), and the evidence status.
- `/integration/[exerciseKey]` shows the scenario, the numbered steps (split from `instructions` without rewording), the expected evidence, links to the existing modules (Portfolio, Journal, Training, Review, Planner), the lessons with progress and mastery, and a form to record evidence. An unknown key returns 404.
- The lesson "After Learning" panel lists the exercises that use the lesson. The nav gains "แบบฝึกบูรณาการ" under Learn.

**Evidence policy** (`lib/learning/integration.ts`, pure and unit-tested): a level from 3 to 6 is recorded only when every assessment criterion is confirmed. With an attached artifact (portfolio item, journal entry or completed training session, ownership checked on the server) the evidence class is `linked`. Without one it is `self_reported` and shown apart. A submission writes one `learning_evidence` row per exercise lesson that exists in the app (kind `integration`, assessment key = exercise key). The rows share `created_at`, which identifies the submission, so it can be deleted as a unit. The per-discipline 0–5 mastery scale is not touched.

**Verified:** 140 unit tests; full E2E 29/29, including a real-data journey (journal entry, then partial criteria giving no level, then all criteria plus the artifact giving level 5 on every lesson, then delete restoring the previous state); axe WCAG A/AA shows 0 violations and there is no overflow at 375px or 1280px on the list, detail and lesson pages; build at 1790.05 KiB gzip.

## Checkpoint 5: 2026-12-19 · dashboard "Skills to Practice"

A new dashboard section, placed between Today's Plan and Mastery Progress, suggests what to practise next from assessment results and learning goals. No migration is needed.

**Rules** (`lib/learning/practice.ts`, pure, deterministic and unit-tested; one suggestion per lesson):
1. **Retry.** The latest attempt at a non-diagnostic assessment did not pass, and no later attempt at it passed. The item links back to that assessment. A failed diagnostic is a readiness signal, which Recommended Next already covers, so it is not repeated here.
2. **Apply.** The learner has studied a lesson (completed it, or passed a recall or understanding check) but its verified lesson mastery is still below 3. The item links to the lesson's practice assessment, or else its transfer, then its reflection assessment, or else its Training Ground exercise. A lesson with none of these is skipped rather than given an invented activity. If the learner self-reported level 3 or more, the reason asks for an artifact to back it up.

Within each rule, items are ordered by goal lessons first, then lessons in goal disciplines, then the most recent activity, then curriculum order. Every item shows its activity and the reason for it. Nothing is locked. The per-discipline 0–5 scale is not touched.

**Verified:** 150 unit tests (10 new); full E2E 30/30, including a real-data journey: complete a lesson, it asks for practice; fail an auto-checked attempt, it asks for a retry; clean-up restores the state. axe WCAG A/AA shows 0 violations and there is no overflow at 375px or 1280px on `/dashboard` with three items shown; build at 1791.93 KiB gzip.

## Checkpoint 6: 2026-12-19 · dashboard "Cross-disciplinary Application"

The last paused dashboard section. It sits after Recommended Next and shows up to 3 ways to combine what the learner has studied across disciplines. No migration is needed.

**Rules** (`lib/learning/cross.ts`, pure, deterministic and unit-tested). Both sources are reviewed curriculum data; nothing is invented.
1. **Integration exercises** (at most 2): exercises where at least one lesson is prepared (completed, or verified evidence of level 2 or more) and no attached-artifact evidence exists yet. A self-reported submission is listed first, with a request for an artifact. Then fully prepared exercises, then those with the fewest lessons left (named in the reason), then goal relevance, then handoff order.
2. **Cross-discipline links**: reviewed `cross_disciplinary_connection` relationships (symmetric) and `practical_application` relationships (directed), from a studied lesson to a not-yet-completed lesson in another discipline. The reason shown is the curriculum's own reason for the link. Order: goal relevance, the most recent activity on the studied lesson, then curriculum order. One item per target lesson.

Self-reported levels do not count as studied. Nothing is locked.

**Verified:** 157 unit tests (7 new); full E2E 31/31, including a real-data journey: complete one lesson of an exercise, the exercise appears at 1/N with the missing lessons named, a reviewed cross-discipline link from that lesson appears, and clean-up removes both. axe WCAG A/AA shows 0 violations and there is no overflow at 375px or 1280px on `/dashboard`; build at 1792.84 KiB gzip.
