# Roadmap & Checklist

"Done" means implemented **and** exercised by a test or a recorded manual check.

## Completed

### Platform
- [x] vinext + Cloudflare Workers + D1 + Drizzle, local D1 dev — dev server and production build verified
- [x] Cloudflare Access JWT verification in the Worker, fail-closed, loopback-only dev bypass — unit tests + probes of the built worker
- [x] Same-origin check for mutations, security headers, `no-store` — e2e test
- [x] Content compiler with validation (ids, prerequisites, cycles, required sections) — unit tests

### Features
- [x] Dashboard (real stats, streak, due reviews, recommendations) — e2e
- [x] Curriculum Explorer with filters; discipline pages — route smoke test
- [x] Lesson Reader: TOC, callouts, font/width/focus mode, highlights, bookmarks, notes, progress & time tracking, completion, add recall cards — e2e (notes, callouts)
- [x] Training Ground: 10 training types, timed sessions, exercise submissions with revisions, self-evaluation against rubrics — e2e (session)
- [x] Daily Planner: default 60-min template (15/10/25/10), recurring templates, rest days, reorder, complete — e2e
- [x] Spaced Repetition: deterministic ladder, Again/Hard/Good/Easy, hotkeys, card management — unit + e2e
- [x] Mastery Tracker 0–5 separate from progress; levels ≥ 3 require evidence — e2e
- [x] Knowledge Library (concepts, mental models, case studies) + personal nodes/edges
- [x] Knowledge Map (progressive expansion, toggles) — e2e renders nodes
- [x] Journal (9 types, sanitized Markdown) — e2e
- [x] Portfolio with versions — e2e
- [x] References (curated with verification status + personal)
- [x] Progress Analytics (objective vs subjective, charts with table view)
- [x] Settings, JSON/Markdown export, validated restore with typed confirmation — e2e round trip
- [x] Global search (Ctrl/Cmd+K), collapsible sidebar (Ctrl/Cmd+B), mobile nav, light/dark — e2e (palette)

### Content
- [x] 13 disciplines with 435 readable lessons, including 405 practice drafts
- [x] 30 published lessons (≥ 2 per discipline; both learning paths fully published)
- [x] 66 references with honest verification status, ~40 library entries, 2 learning paths

## Remaining

- [x] Cloudflare deployment confirmed by browser redirect and login page response (2026-12-14).
- [ ] Verify references (none marked `verified` yet)
- [ ] Expand and verify the 405 short practice drafts (CONTENT_BACKLOG.md)
- [ ] e2e coverage for highlights, exercise submissions, plan templates, personal references/edges
- [ ] Accessibility audit with a screen reader; keyboard pass on the knowledge map
- [ ] Review `npm audit` (5 moderate advisories in dev/build dependencies at the time of writing)
- [ ] Optional: offline-friendly PWA shell
