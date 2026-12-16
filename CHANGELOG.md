# Changelog

## Unreleased

- Expanded all 405 Thai practice drafts into 22-section lessons with worked cases, limitations and follow-up practice. All 435 lessons are published in the local catalogue. Existing lesson and exercise IDs are preserved.
- Expanded the reference library from 66 to 217 entries. Source verification is separate from lesson publication.
- Paginated curriculum results and added status filters that hide empty draft and planned categories. Progress totals, planner, journal, training and knowledge links now include readable drafts.

- Added four introductory lessons on philosophy, imagination, cognitive flexibility and AI literacy. All 13 disciplines now have at least two published lessons.
- Recorded Crossref metadata for all 16 DOI entries in [REFERENCE_REVIEW.md](REFERENCE_REVIEW.md).

## 0.4.0 — 2026-12-14

### Added
- 4 lessons, each the second lesson of its discipline: การเปรียบเทียบในใจและ WOOP (execution),
  การตั้งคำถามที่ดีขึ้น (understanding people), เร่งด่วนกับสำคัญ (strategy),
  ขั้นการพัฒนาของทีม (leadership). 26 lessons published.
- 12 references (Oettingen ×3, Huang et al., Loftus & Palmer, Schein, Eisenhower, Covey,
  Zhu/Yang/Hsee, Tuckman, Tuckman & Jensen, Gersick); 6 marked `requires_verification`,
  none marked verified.

## 0.3.1 — 2026-12-14

### Fixed
- Signing in from a browser failed with "Cross-site request rejected". The login page sent
  `Referrer-Policy: no-referrer`, so browsers sent `Origin: null` on the form POST and the
  same-origin check rejected it. The page now uses `same-origin`, and an `Origin: null`
  request falls back to the `Sec-Fetch-Site` check.

### Added
- Browser test for password sign-in (`npm run test:e2e:auth`): redirect, wrong password,
  sign-in, HttpOnly cookie, sign-out. It fails without the fix above.
- Instructions for automatic deploy on push with Workers Builds (DEPLOYMENT.md).

## 0.3.0 — 2026-12-14

### Added
- Password authentication mode (`AUTH_MODE="password"`) for use without Cloudflare Zero Trust:
  PBKDF2 password hash and HMAC-signed session cookie in Worker secrets, sign-in lockout
  (`login_attempts` table, migration 0001), `/login` and `/logout`, sign-out button,
  `npm run auth:set-password`. Cloudflare Access mode is unchanged and still available.
- 12 unit tests for the password mode.

### Deployed
- Cloudflare Workers + D1 (remote migrations 0000, 0001 applied).

## 0.2.0 — 2026-12-14

### Added
- 6 lessons: การวิเคราะห์วาทศิลป์ของสุนทรพจน์ประวัติศาสตร์, เขียนเพื่อการฟัง (completes the
  voice-and-rhetoric path), การเขียนคำถามทบทวนที่ดี, อาการกับตัวปัญหา, การประเมินข้ออ้างและหลักฐาน,
  การผูกนิสัยและการออกแบบสภาพแวดล้อม.
- 9 references (Lincoln, Bitzer, Wills, Ong, Cowan, Woźniak, Fogg, Clear, Thaler & Sunstein), none marked verified.

### Fixed
- Callouts were not rendered in lessons saved with Windows (CRLF) line endings. The content
  compiler now normalises line endings, and the callout parser accepts CRLF (regression test added).

## 0.1.0 — 2026-12-14

First complete build. Not yet deployed.

### Added
- App: dashboard, curriculum explorer, lesson reader, training ground, daily planner,
  spaced repetition, mastery tracker, knowledge library, knowledge map, journal,
  portfolio, references, progress analytics, notes, search, settings.
- Cloudflare Access authentication verified inside the Worker; loopback-only dev bypass.
- D1 schema (22 tables) and initial migration.
- JSON / Markdown export; validated, chunked backup restore.
- Content: 13 disciplines, 61 modules, 250 topics, 435 outlined lessons;
  16 published lessons; 45 references; ~40 library entries; 2 learning paths.
- Tests: 42 Vitest unit tests, 14 Playwright e2e tests.
- Docs: README, ARCHITECTURE, DATABASE, SECURITY, DEPLOYMENT, CURRICULUM,
  CONTENT_GUIDELINES, CONTENT_BACKLOG, ROADMAP.
