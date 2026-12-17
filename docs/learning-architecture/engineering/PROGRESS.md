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
