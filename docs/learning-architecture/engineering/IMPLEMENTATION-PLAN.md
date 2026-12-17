# Implementation Plan

Base `0bcd307` · branch `feat/learning-engine` · stages follow the work order (O0–O6).

| Stage | Scope | Status |
|---|---|---|
| O0 Audit | Stack, schema, features, baseline checks | ✅ CODEBASE-AUDIT.md |
| O1 Data and ingestion | Contract schemas (`lib/learning/contract.ts`), importer/validator (`import.ts`), node loader (`load.ts`), build integration, dry-run CLI, migration 0002, backup coverage | ✅ (tested with fixtures) |
| O2 Readiness, dependency, mastery | DAG and traversal (`graph.ts`), readiness, progress and mastery as separate dimensions (`state.ts`), assessment scoring and evidence decisions (`assessment.ts`), server actions (`lib/actions/learning.ts`) | ✅ |
| O3 Lesson experience and roadmap | Before/After Learning panels on the lesson page, assessment page, `/paths/roadmap` with Roadmap / Skill Tree / List / Dependency views | ✅ |
| O4 Recommendation engine | Rule-based ranking with reasons (`recommend.ts`), foundation gaps, ready-to-learn list, recomputed per request | ✅ (default rule order until `recommendation-rules.md` arrives) |
| O5 Knowledge map and dashboard | `/map/knowledge` data-backed graph explorer, dashboard Recommended Next card, evidence links to Training, Journal and Portfolio | ✅ core · ⏳ integration-exercise UI, Skills-to-Practice and Cross-disciplinary dashboard sections (need handoff data) |
| O6 Pilot integration | Dry-run the Gemini pilot, resolve mismatches, vertical slice, batches | ⛔ blocked: no handoff delivered |

## Data model (additive)

New tables (migration `0002_learning_architecture.sql`, CREATE TABLE/INDEX only):

- `learning_goals(user_id, goal_type ∈ lesson|discipline|interest|path, target_id)`, unique per (user, type, target)
- `learning_evidence(user_id, lesson_id, discipline_id, assessment_key, kind, evidence_class ∈ objective|linked|self_reported, level 0–6|null, passed, responses JSON, explanation, linked_type, linked_id, content_revision, created_at)`
- `readiness_overrides(user_id, lesson_id, kind ∈ diagnostic_pass|prior_experience, note)`, unique per (user, lesson)

Reused without change: `lesson_progress` (progress), `review_cards` (due reviews), `settings.daily_target_minutes` (time), `exercise_submissions` / `portfolio_items` / `journal_entries` / `training_sessions` (linked evidence), `mastery_*` (discipline-level mastery).

## Migration and rollback

- **Forward:** `npm run db:migrate:local`, then after review `npm run db:migrate:remote`. The migration only creates three tables and their indexes, and touches no existing table. It was verified on a copy of the local D1 that has data (row counts unchanged).
- **Backup first (production):** export a backup from Settings, or run `wrangler d1 export DB --remote --output backup.sql`.
- **Rollback:** the app code tolerates empty tables. To fully remove: `DROP TABLE learning_evidence; DROP TABLE learning_goals; DROP TABLE readiness_overrides;` and delete the `0002` row from `d1_migrations`. This loses only learning-architecture user data (goals, attempts, overrides).
- **Backups:** the three tables were added to `BACKUP_TABLES`. Older backups without them still validate (tables are optional). Restoring replaces the account's rows in all tables, as before.
