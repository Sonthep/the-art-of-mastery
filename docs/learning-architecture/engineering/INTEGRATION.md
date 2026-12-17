# Integration Log: Curriculum Handoff → Engine

This file is the engineering side's record of contract mapping, import status, decisions and blockers. Proposals for the curriculum team are marked **→ Gemini**. The user relays them, and nothing is changed silently.

## Status

| Item | State |
|---|---|
| Curriculum handoff (`docs/learning-architecture/curriculum/`) | **Pilot integrated (Foundation RC).** Gemini's `partial` handoff (73/435 audited) was copied unmodified from the main tree (hash `ae49e89dd0833495`). Dry run: **0 errors, 3 warnings** (below) |
| Production curriculum integration | **Foundation scope only** (Core 14 + Extended 16): see FOUNDATION-RC.md. Full-curriculum integration is paused by the user's "Foundation First" decision |
| What users see now | `/paths/foundation` with real readiness, assessments and evidence for the 30 Foundation lessons. Other audited lessons show their reviewed data. Unaudited lessons show `Not Assessed` and no assessments (nothing synthesized) |

## How the contract maps to the real system

Curriculum lives in version-controlled files that are compiled at build time, not in D1. So the "import" is a **build-time compile**, not DB writes:

```
docs/learning-architecture/curriculum/*.json
   └─ scripts/build-content.ts → lib/learning/import.ts (validate, all-or-nothing)
        └─ generated/learning.js  (CompiledLearning, bundled into the Worker)
```

- **Transactional:** if the bundle has any error, `npm run content:build` / `npm run build` **fails**, and nothing partial is emitted. Invalid, duplicate, cyclic or dangling data cannot become active.
- **Repeatable and idempotent:** the same files always produce byte-identical output (tested).
- **Partial import:** only files listed in `manifest.batches` are imported. Lessons outside the batches are simply absent from the graph and fall back to content data. Nothing is ever deleted, because lesson bodies and progress live elsewhere.
- **Provenance:** every record carries `{ file, sourceCommit }`. Evidence rows store `content_revision` (the handoff `sourceCommit`).
- **Rollback:** revert the handoff commit, or remove the batch from `manifest.batches`, then rebuild. User evidence rows remain and simply refer to an assessment key that no longer renders.
- **User state** (goals, evidence, readiness overrides) is stored in D1 in three new additive tables (migration `0002_learning_architecture.sql`).

Contract key → engine use:

| Contract | Used by |
|---|---|
| `relationships[].type = required_prerequisite` + `reviewStatus = reviewed` | **Only** these constrain readiness (`edge.enforced`). Cycles among them are rejected |
| `required_prerequisite` + `needs_review` | Imported as guidance (shown as "รอตรวจทาน"), **never enforced** (a warning is logged) |
| `recommended_prerequisite`, `complementary_lesson`, `cross_disciplinary_connection`, `practical_application`, `advanced_continuation` | Lesson page panels, dependency view, continuation recommendations. Never lock |
| lesson frontmatter `prerequisites[]` (existing content) | Shown as `recommended_prerequisite` with origin `content`. A handoff edge for the same pair supersedes it |
| `lessons[].learningObjectives / difficulty / estimatedStudyMinutes / practicalApplications` | Before/After panels. When missing: frontmatter objectives and estimatedMinutes; difficulty shows "ยังไม่ได้ประเมิน" (no fake value) |
| `assessments[]` | `/lessons/[id]/assess/[key]`. Items with `answerKey` are auto-checked (normalised exact match). Others are open-ended and never graded |
| `assessments[].readinessCriteria (required)` | A diagnostic passes only when all required criteria are confirmed and all objective items are correct. That writes a `diagnostic_pass` readiness override |
| `paths[]` (`kind`, `steps[].phase`, `order`, `reason`) | Roadmap list view and the active path for recommendations. A `foundation_core` path is the default when present. Content paths remain available |
| `knowledge-nodes/edges` | `/map/knowledge` (search, filter by node/edge type and discipline, highlight completed/gaps, node detail) |
| `inventory[].status = audited` | Lessons audited with no enforced prerequisites become `ready_to_learn`. Unaudited ones stay `not_assessed` |
| `integration-exercises.json`, `gaps.json` | Validated and compiled. **UI not built yet** (see FINAL-REPORT §Remaining) |
| `recommendation-rules.md` | Not delivered. The engine uses the documented engineering default order in `lib/learning/recommend.ts` until reconciled |

## Validation the importer enforces (all tested)

Schema/enum per row (with field path) · manifest count reconciliation (audited+pending+unavailable = discovered, and equal to inventory) · `complete` status refused while pending or uninventoried lessons exist · unknown lesson/discipline/node references · inventory/batch discipline mismatch · duplicate lesson records, assessment keys, item keys, criterion keys, path keys, node keys, edge keys, exercise keys, gap keys · duplicate relationships, including reversed symmetric pairs · self-loops · cycles among enforced required edges · path order duplicates or a lesson placed before its required prerequisite · assessments without items or without criteria · diagnostics without readiness criteria · integration exercises without criteria · listed-but-missing batch files (error) · unlisted batch files (warning, not imported) · stale `sourceCommit` (warning) · orphan assessments (warning).

## Commands

```bash
npm run learning:validate                         # dry run of docs/learning-architecture/curriculum (read-only)
npm run learning:validate -- --dir <folder>       # dry run of another checkout, e.g. Gemini's branch
npm run content:build                             # real import → generated/learning.js (fails on any error)
npm run db:migrate:local                          # applies 0002 to local D1
npm run db:migrate:remote                         # PRODUCTION; run only after review and approval (not run by the agent)
```

## Decisions

1. **The readiness gate is narrow on purpose.** Only reviewed `required_prerequisite` edges count. Unknown data gives `not_assessed`, never "foundation needed". Nothing in the UI is ever locked; readiness only adds advice and buttons.
2. **Evidence classes:** `objective` (auto-checked), `linked` (self-assessed plus an owner-verified artifact id), `self_reported`. There is **no "expert-verified" class**, because the app has no reviewer workflow. Objective checks are capped at level 2 (Understanding), since exact-match answers can't show application. Levels ≥3 need a linked artifact, otherwise they stay self-reported and are displayed separately.
3. **Foundation satisfied** = completed **or** non-self-reported evidence ≥ level 2 **or** a readiness override (`diagnostic_pass` / `prior_experience`). Prior experience is an explicit, reversible learner declaration, labeled as self-assessment.
4. **Existing 0–5 discipline mastery is untouched.** The lesson-level 0–6 framework is separate (`learning_evidence`). Merging the two scales needs a product decision (→ user).
5. **Phases:** the discipline→phase mapping is a direct name match from the brief (§4), labeled provisional in the UI. `paths.json` `steps[].phase` overrides it per lesson when delivered.
6. **No new dependencies.** The dependency and skill-tree views are server-rendered lists with bounded neighbourhoods (depth 1) and `<details>` progressive disclosure. They are keyboard-accessible and work without JS, which keeps them legible at 435 lessons.

## Pilot validation log (2026-12-18)

| # | Finding | Side | Resolution |
|---|---|---|---|
| 1 | `difficulty`/`cognitiveComplexity` sent as strings (`"intermediate"`, `"understand_apply"`); the importer required integers 1–6 | Engine (the contract leaves the type open; Gemini documented the vocabulary in LESSON-ENRICHMENT.md §3) | The importer accepts exactly `beginner/intermediate/advanced` and Bloom level or level pairs; anything else is rejected. Tests added |
| 2 | `manifest.batches` lists `paths.json`, `knowledge-*.json`, `integration-exercises.json`, `gaps.json`; the importer rejected them | Engine (the contract: "batches ระบุทุก file ที่จะส่งเข้า importer") | Known top-level files are accepted; unknown files are still rejected |
| 3 | `stale-revision`: the manifest says `0bcd307` while 7 Core lessons were edited afterwards (v1.2) | **→ Gemini** | Bump `sourceCommit` after those edits are committed. Staleness is now based on whether `content/` changed, not on commit ids |
| 4 | `assess.verifying-ai.transfer` accepts `diagnostic_pass:assess.verifying-ai.transfer` (not a diagnostic) | **→ Gemini** | New importer warning `unresolved-evidence-ref` |
| 5 | `assess.ten-methods-wise-reflection.practice` accepts `diagnostic_pass:assess.yoniso-manasikara.diagnostic`; the real key is `assess.yoniso.diagnostic` | **→ Gemini** | Same warning |
| 6 | `acceptableEvidence` uses structured tokens (`completed:`, `in_progress:`, `diagnostic_pass:`) that the contract does not define | **→ Gemini / contract v2** | Validated as references (warning only). Readiness still uses the engine's rules, not these tokens |

## Proposals → Gemini (relay via the user)

- **IDs:** use the full registry lesson id (`discipline.topic.slug`, e.g. `thinking.critical-thinking.what-is-critical-thinking`) in every `lessonId`. Inventory should list all 435. The engine reports uninventoried lessons as a coverage warning.
- **Discipline ids:** use registry ids (`self-mastery`, `understanding-people`, `intelligence-augmentation`, …), not display names.
- **`difficulty` / `cognitiveComplexity`:** the engine expects an integer 1–6 or `null`. If you use another scale, say so in HANDOFF.md and the adapter will map it.
- **Objective items:** set `answerKey` only when an exact, short answer exists. Matching is NFC, trim, lowercase, whitespace-collapsed, with no fuzzy/semantic grading. Put everything else as `answerKey: null`.
- **Rubric `masteryLevel`:** objective items can only support levels ≤2. Put application-or-higher criteria (≥3) on practice/transfer assessments that expect an artifact.
- **Batch file names:** `lessons/<batch>.json`, `relationships/<batch>.json`, `assessments/<batch>.json`. Each must be listed in `manifest.batches` to be imported.
- **`recommendation-rules.md`:** please review the engine's default rule order (`lib/learning/recommend.ts` header) and state any differences. The engine will be aligned rather than inventing weights.

## Merge note for the user

`app/page.tsx` in this branch replaces the "เรียนต่อ · Recommended Next" `<Card>` with `<RecommendedNextCard … />` (one line plus an import). The uncommitted main-tree work moves the dashboard to `app/dashboard/` and `components/dashboard/dashboard-view.tsx`. After that work is committed, put the same one-line component in the new dashboard's Recommended Next slot. It is self-contained and loads its own data.
