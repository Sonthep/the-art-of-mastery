# Database

Cloudflare D1 (SQLite) accessed through Drizzle ORM. Schema: `lib/db/schema.ts`.
Initial migration: `migrations/0000_init.sql`.

Every user-owned table has a `user_id` column referencing `profiles.id`
(`ON DELETE CASCADE`), and every query in `lib/server` and `lib/actions` filters
by the signed-in user's id. Content (lessons, concepts, references) is **not**
stored in D1; tables refer to content by its stable string id.

## Tables

| Table | Purpose |
|---|---|
| `profiles` | One row per authenticated identity (email from Access) |
| `settings` | Theme, language, timezone, daily target, SRS intervals, rest days, reading prefs, default training template |
| `lesson_progress` | Per-lesson status, scroll %, time spent, completion date |
| `training_sessions` | Timed practice sessions (type, minutes, self-rating, observations) |
| `training_plans` / `training_plan_items` | Daily plans and their ordered items; plans can be saved as recurring templates |
| `exercise_submissions` / `exercise_revisions` | Exercise attempts (draft/submitted) and version snapshots |
| `review_cards` / `review_history` | Spaced-repetition cards and every rating |
| `mastery_assessments` / `mastery_evidence` | Mastery level history (0–5) and supporting evidence |
| `bookmarks`, `highlights`, `notes` | Reader annotations |
| `journal_entries` | 9 journal types |
| `portfolio_items` / `portfolio_versions` | Works and their numbered versions |
| `personal_references` | User-added references |
| `custom_knowledge_nodes` / `custom_knowledge_edges` | User's own map nodes and links |
| `milestones` | Achieved milestones (computed from real data or added manually) |
| `learning_goals` | Goal lessons, focus disciplines, interests and the active learning path (drive recommendations) — migration 0002 |
| `learning_evidence` | Lesson-level assessment attempts (0–6), with evidence class kept separate: objective / linked / self_reported — migration 0002 |
| `readiness_overrides` | Explicit diagnostic pass or declared prior experience per lesson — migration 0002 |

Curriculum structure for the learning engine (relationships, assessments, paths, knowledge graph) is **not** stored in D1: it is compiled at build time from `docs/learning-architecture/curriculum/` — see `docs/learning-architecture/engineering/INTEGRATION.md`.

Dates are stored as ISO strings: `YYYY-MM-DD` for local calendar dates (in the
user's timezone) and full ISO timestamps for instants.

## Migrations

```bash
# after editing lib/db/schema.ts
npm run db:generate          # writes a new SQL file to migrations/
npm run db:migrate:local     # apply to .wrangler/state
npm run db:migrate:remote    # apply to the production D1 database (manual, after review)
```

Never edit an applied migration; add a new one.

## Backup format

`GET /api/export?format=json` returns:

```json
{
  "format": "the-art-of-mastery-backup",
  "version": 1,
  "exportedAt": "2026-12-14T00:00:00.000Z",
  "tables": { "settings": [ ... ], "lessonProgress": [ ... ], "...": [] }
}
```

`format=markdown` returns a human-readable export (notes, journal, portfolio,
assessments) — it is not restorable.

### Restore

Restore (Settings → Backup) is validated by `lib/backup/format.ts` before
anything is deleted:

- format and version must match; only known tables and known columns are accepted
- column types and required fields are checked; ids must be unique
- child rows must point at parents present in the file (plan items → plans, etc.)
- `user_id` is always rewritten to the restoring user — a file cannot write another user's data
- at most 100 000 rows, 25 MB

The user must type `RESTORE` to confirm. The client then calls
`/api/backup/restore` in phases (`validate` → `wipe` → `insert` in chunks of
≤ 200 rows, in parent-before-child order) to stay within Free Plan limits.
Export a fresh backup before restoring: if a restore is interrupted, data may be
incomplete until it is re-run.
