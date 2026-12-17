# Curriculum Architecture Handoff — Gemini 4 Neon → Claude Opus

- **Contract Version:** `v1` (Logical Interchange JSON + Pedagogical Markdown Specifications)
- **Handoff Status:** **`partial` — Phase 1: Foundations of Mastery STUDY-READY** (Scope Adjustment: Foundation First — **Core Foundation 14/14 = 100% Tier A Flagship + Audited + Assessed**, **Extended Foundation 16/16 = 100% Audited + Assessed**; General Audit ของ 362 บทที่เหลือถูกหยุดชั่วคราวตามคำสั่ง)
- **Base Commit SHA:** `0bcd307632ec5a8364614b63e61b21944be74c43`
- **Author Role:** Learning Architect / Curriculum Engineer / Instructional Designer (ปรับปรุงเฉพาะ `docs/learning-architecture/curriculum/**` และเนื้อหา Core Foundation `v1.2` ทั้ง 7 บทตามคำสั่งผู้ใช้ โดยไม่แตะ production app code, DB schema หรือ migrations)

---

## 1. Source Inventory & Phase 1 Foundation Coverage Reconciliation

| Metric | Count | Reconciliation |
|---|---:|---|
| **Phase 1: Core Foundation** | **14 / 14 (100%)** | **14/14 Audited · 14/14 Assessed · 14/14 Tier A Flagship (`>=8k` body chars)** — พร้อมเรียนทันที |
| **Phase 1: Extended Foundation** | **16 / 16 (100%)** | **16/16 Audited · 16/16 Assessed** · 8/16 Tier A Flagship + 8/16 Tier B Compact (มีข้อเสนอเสริมครบ) |
| **Total Discovered Lessons** | **435** | 13 disciplines · 61 modules · 250 topics · 435 published `.md` files (100% present on disk) |
| **Total Audited (`batch-01` + `02` + `03`)** | **73** | `batch-01-pilot` (20) + `batch-02-wisdom` (41) + `batch-03-foundation-extended` (12) |
| **Total Pending (Paused)** | **362** | หยุดขยาย general audit ชั่วคราวตาม Scope Adjustment — คงสถานะ `pending` ครบใน `inventory.json` |
| **Total Unavailable** | **0** | All 435 lesson markdown files accessible and readable |
| **Reconciliation Check** | **PASS** | `73 + 362 + 0 = 435` (matches `manifest.json` exactly) |

### Coverage per Discipline

| # | Discipline ID | Total | Audited | Pending | Unavailable | Status |
|---:|---|---:|---:|---:|---:|---|
| 1 | `wisdom` | 43 | **43** | 0 | 0 | **100% Complete** (Core 2 + Ext 3 + All Wisdom) |
| 2 | `thinking` | 40 | **10** | 30 | 0 | **Foundation 100%** (Core 4 + Ext 6) · Rest Paused |
| 3 | `learning` | 38 | **7** | 31 | 0 | **Foundation 100%** (Core 4 + Ext 3) · Rest Paused |
| 4 | `self-mastery` | 32 | **7** | 25 | 0 | **Foundation 100%** (Core 4 + Ext 3) · Rest Paused |
| 5 | `execution` | 23 | **2** | 21 | 0 | **Foundation 100%** (Ext Goal-Setting + If-Then) · Rest Paused |
| 6 | `problem-solving` | 30 | 1 | 29 | 0 | Pilot Anchor · Paused |
| 7 | `creativity` | 26 | 0 | 26 | 0 | Paused |
| 8 | `adaptation` | 21 | 0 | 21 | 0 | Paused |
| 9 | `strategy` | 28 | 1 | 27 | 0 | Pilot Anchor · Paused |
| 10 | `understanding-people` | 29 | 1 | 28 | 0 | Pilot Anchor · Paused |
| 11 | `expression` | 74 | 0 | 74 | 0 | Paused |
| 12 | `leadership` | 23 | 0 | 23 | 0 | Paused |
| 13 | `intelligence-augmentation` | 28 | 1 | 27 | 0 | Pilot Anchor · Paused |
| | **Total** | **435** | **73** | **362** | **0** | **Phase 1 Foundation 30/30 = 100%** |

---

## 2. Complete Handoff File Index (`docs/learning-architecture/curriculum/`)

### Machine-Readable JSON Files (Import-Ready Contract v1 — 16 JSON Files)
| Relative Path | Records | Importer Action |
|---|---:|---|
| `manifest.json` | 1 object | Read first — verifies `schemaVersion: 1`, `status: "partial"`, counts & batch list |
| `inventory.json` | 435 lessons | Reference inventory — `73 audited`, `362 pending`, `0 unavailable` |
| `lessons/batch-01-pilot.json` | 20 lessons | **Import** (14 Core Foundation + 6 cross-disciplinary transfer anchors; synced with v1.2 Core upgrades) |
| `lessons/batch-02-wisdom.json` | 41 lessons | **Import** (completes `wisdom` 43/43 = 100%, includes 3 Extended Foundation Wisdom lessons) |
| `lessons/batch-03-foundation-extended.json` | 12 lessons | **Import** (completes Extended Foundation 16/16 = 100% across Thinking, Learning, Self-Mastery, Execution) |
| `relationships/batch-01-pilot.json` | 22 edges | **Import** (6/6 types; `2 required_prerequisite` acyclic & `reviewed`) |
| `relationships/batch-02-wisdom.json` | 42 edges | **Import** (6/6 types; `2 required_prerequisite` acyclic & `reviewed`) |
| `relationships/batch-03-foundation-extended.json` | 22 edges | **Import** (links all 16 Extended Foundation lessons to Core Foundation & across 4 Pillars) |
| `paths.json` | 4 paths (74 steps) | **Import** (`foundations-of-mastery-core` 14 steps, `foundations-of-mastery-extended` 16 steps, `roadmap`, `cross_disciplinary`) |
| `assessments/batch-01-pilot.json` | 21 assessments | **Import** (covers 14/14 Core Foundation + 6 Pilot anchors) |
| `assessments/batch-02-wisdom.json` | 15 assessments | **Import** (covers all 6 `wisdom` modules incl. Ext #1 Philosophy & L6 Capstone) |
| `assessments/batch-03-foundation-extended.json` | 14 assessments | **Import** (completes **30/30 Foundation assessment coverage** — 100% Core + 100% Extended) |
| `knowledge-nodes.json` | 58 nodes | **Import** (all 7 node types covered; includes all Core & Extended Foundation concepts/skills/practices) |
| `knowledge-edges.json` | 35 edges | **Import** (all 6 edge types covered; separate from lesson prerequisite graph) |
| `integration-exercises.json` | 7 exercises | **Import** (maps to Training Ground, Journal, Portfolio) |
| `gaps.json` | 12 gaps | **DO NOT IMPORT AS LESSONS** — proposals & audit register for human review / UI gap notices only |

### Upgraded Core Foundation Lesson Markdown Files (`contentVersion: "1.2"` — Run `npm run content:build`)
บทเรียนแกนหลัก 7 บทที่ยกระดับจาก Tier B เป็น **Tier A Flagship** แล้ว (ผ่าน `npx tsx scripts/build-content.ts --check` **0 errors**):
1. `content/disciplines/learning/lessons/what-learning-science-tells-us.md` (Core #1)
2. `content/disciplines/learning/lessons/the-spacing-effect.md` (Core #5)
3. `content/disciplines/wisdom/lessons/knowing-the-limits-of-your-knowledge.md` (Core #7)
4. `content/disciplines/thinking/lessons/arguments-premises-and-conclusions.md` (Core #8)
5. `content/disciplines/thinking/lessons/system-1-and-system-2.md` (Core #10)
6. `content/disciplines/learning/lessons/what-deliberate-practice-is-and-is-not.md` (Core #13)
7. `content/disciplines/thinking/lessons/stocks-flows-and-feedback-loops.md` (Core #14)

### Pedagogical Specifications & Documentation (Markdown)
- `CURRICULUM-AUDIT.md` — รายงาน G0 Audit ฉบับเต็ม
- `FOUNDATION-PATH.md` — โครงสร้างและสถานะความพร้อมเรียนของ `Foundations of Mastery` (Core 14 + Extended 16)
- `MASTERY-ROADMAP.md` — แผนที่ 6 Phases ครอบคลุมครบ 13 ศาสตร์
- `DEPENDENCY-MAPPING.md` — กฎความสัมพันธ์ 6 ประเภท การป้องกัน cycle และ 12 module refs เดิม
- `READINESS-FRAMEWORK.md` — แยก `readiness` / `progress` / `masteryLevel` + Diagnostic bypass policy
- `MASTERY-ASSESSMENT.md` — ระดับ 0–6, rubric ตามชนิดทักษะ, ข้อเสนอรองรับฐานข้อมูล 0–5 เดิม และขอบเขต auto-check vs. self-assessed
- `LESSON-ENRICHMENT.md` + `enrichment/batch-01-pilot.md`, `enrichment/batch-02-wisdom.md`, `enrichment/batch-03-foundation-extended.md`
- `recommendation-rules.md` — กฎแนะนำลำดับการเรียนแบบ Deterministic ครบ 6 คำถาม
- `INTEGRATION-AND-TRANSFER.md` — แบบฝึกบูรณาการข้ามศาสตร์ 7 ชุด + วงจร Learning Feedback Loop 10 ขั้น

---

## 3. Automated Validation Results (Contract v1 + Content Compiler)

### A. Contract v1 Cross-Batch Validation (`validate-handoff.mjs`)
```text
=== CONTRACT V1 CROSS-BATCH VALIDATION REPORT ===
PASS: JSON parse: all 16 files parsed cleanly (3 lesson batches, 3 relationship batches, 3 assessment batches)
PASS: Inventory & manifest reconciliation: 435 discovered = 73 audited + 362 pending + 0 unavailable (status=partial)
PASS: Lessons (cross-batch): 73 unique audited lessons verified with provenance & valid discipline refs
PASS: Relationships (cross-batch): 86 edges (4 required_prerequisite), 6/6 types covered, 0 self-loops, 0 duplicates, 0 global required cycles
PASS: Paths: 4 paths, 74 total verified steps across all 4 kinds
PASS: Assessments (cross-batch): 50 assessments covering 6/6 kinds, masteryLevel 0..6 valid
PASS: Knowledge Graph: 58 nodes (7/7 types), 35 edges (6/6 types), 0 dangling/self-loop/duplicates
PASS: Integration Exercises: 7 cross-disciplinary exercises verified
PASS: Gaps: 12 evidence-backed proposals verified
ALL CHECKS PASSED (0 errors)
```

### B. Content Compiler Check (`npx tsx scripts/build-content.ts --check`, Read-Only)
```text
[content] 13 disciplines · 61 modules · 250 topics · 435 lessons (published 435, draft 0, planned 0) · 40 library entries · 217 references · 2 paths
[content] validation passed
```

---

## 4. Integration Checklist for Claude Opus

1. **Compile Updated Content:** รัน `npm run content:build` เพื่อสร้าง `generated/registry.js` และ `public/_content/lessons/*.json` ใหม่จากเนื้อหา Core Foundation `v1.2` ทั้ง 7 บทที่อัปเกรดแล้ว
2. **Import Contract v1 Handoff:** นำเข้าทุก batch ที่ระบุใน `manifest.json` (`batch-01-pilot`, `batch-02-wisdom`, `batch-03-foundation-extended`, `paths.json`, `knowledge-nodes.json`, `knowledge-edges.json`, `integration-exercises.json`) แบบ upsert โดยไม่ลบข้อมูลเดิม
3. **Preserve Guardrails:**
   - **DO NOT** import `gaps.json` หรือ `enrichment/*.md` เป็นบทเรียนเผยแพร่
   - **DO NOT** treat open-ended items (`answerKey: null`) เป็น `verified` (ระบุเป็น `self_assessed` / `pending_review`)
   - **DO NOT** ล็อกเส้นทาง (ผู้เรียนเริ่มเรียนหรือใช้ Diagnostic Bypass ได้เสมอ)
   - **DO NOT** ทำลายประวัติ `mastery_assessments.level` (0–5) เดิมเมื่อรองรับสเกล 0–6

---

## 5. Checkpoint & Next Priority (Foundation First)

- **Done & Study-Ready:** Phase 1 Core Foundation (**14/14** Tier A + Audited + Assessed) และ Phase 1 Extended Foundation (**16/16** Audited + Assessed)
- **Optional Next Quality Step (if desired before resuming general audit):** ยกระดับเนื้อหาจริงของ **8 บท Tier B ใน Extended Foundation** (`3 wisdom` + `5 thinking` ตามรายการใน `enrichment/batch-03-foundation-extended.md`) ให้เป็น Tier A `v1.2` เพื่อให้ครบ **30/30 Tier A Flagship**
- **Paused Queue:** General audit อีก 362 บทเรียนใน `batch-04..15` พักไว้ชั่วคราวตามคำสั่งผู้ใช้จนกว่า Phase 1 Foundation จะ integrate และใช้งานจริงสมบูรณ์
