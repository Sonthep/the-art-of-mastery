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
