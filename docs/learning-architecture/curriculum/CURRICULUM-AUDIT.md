# Curriculum Audit Report — The Art of Mastery (G0 + Pilot Audit)

- **Base Commit SHA:** `0bcd307632ec5a8364614b63e61b21944be74c43`
- **Audit Scope:** Read-only inspection of `content/disciplines/**`, `content/library/concepts.yaml`, `content/references/references.yaml`, `content/paths/*.yaml`, `generated/registry.js`, and `lib/db/schema.ts`
- **Audit Status:** `pilot` — 100% source inventory verified (`435/435` discovered, `0` unavailable); deep full-body pedagogical audit completed for `batch-01-pilot` (`20/435` lessons across 10 disciplines), `415/435` lessons queued for Stage 2 batch expansion (`batch-02`..`batch-15`).

---

## 1. Verified Source-of-Truth Inventory (Facts from Repository)

| Entity | Verified Count | Source of Truth | Notes / Discrepancies Found |
|---|---:|---|---|
| Disciplines | **13** | `content/disciplines/*/discipline.yaml` | ครบทั้ง 13 ศาสตร์ (หมายเลข 1–13) |
| Modules | **61** | `discipline.yaml` | มี `ref` ข้ามศาสตร์ฝังอยู่ **12 จุด** (Author-authored cross-disciplinary topic refs) |
| Topics | **250** | `discipline.yaml` | ไม่มี duplicate ID |
| Lessons | **435** | `content/disciplines/<disc>/lessons/<slug>.md` | **435/435** มีไฟล์จริงบนดิสก์, `publicationStatus: published`, `hasBody: true`, ครบ **22 หัวข้อมาตรฐานทุกบท** |
| Exercises | **944** | Lesson frontmatter `exercises[]` | `README.md` ระบุ 461 (ล้าสมัย — จำนวนจริงคือ 944) |
| Recall Cards | **2,569** | Lesson frontmatter `recall[]` | `README.md` ระบุ 1,626 (ล้าสมัย — จำนวนจริงคือ 2,569) |
| Library Concepts | **40** | `content/library/concepts.yaml` | หลายรายการมี `relatedLessons: 0` |
| References | **217** | `content/references/references.yaml` | **0 verified**, 191 `unverified`, 26 `requires_verification` |
| Learning Paths | **2** | `content/paths/*.yaml` | `foundations-of-mastery` (13 steps), `voice-and-rhetoric` (7 steps) |

### Per-Discipline Quantitative Breakdown

| # | Discipline ID | Modules | Lessons | Exercises | Recall Cards | Avg Chars/Lesson | Existing Prereqs | Existing Related | Existing Concepts |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | `wisdom` | 6 | 43 | 87 | 172 | 5,006 | **0** | **1** | 1 |
| 2 | `thinking` | 5 | 40 | 82 | 163 | 5,398 | 1 | 40 | 2 |
| 3 | `learning` | 5 | 38 | 95 | 211 | 9,479 | 1 | 38 | 2 |
| 4 | `problem-solving` | 5 | 30 | 62 | 151 | 4,762 | 1 | 30 | 2 |
| 5 | `creativity` | 4 | 26 | 80 | 205 | 18,026 | **0** | 26 | 3 |
| 6 | `self-mastery` | 4 | 32 | 64 | 219 | 15,784 | 1 | 32 | 2 |
| 7 | `adaptation` | 3 | 21 | 64 | 167 | 30,798 | 1 | 21 | 1 |
| 8 | `strategy` | 4 | 28 | 56 | 190 | 20,528 | 1 | 28 | 2 |
| 9 | `execution` | 4 | 23 | 45 | 152 | 12,723 | 1 | 23 | 2 |
| 10 | `understanding-people` | 4 | 29 | 58 | 198 | 16,326 | 1 | 29 | 2 |
| 11 | `expression` | 8 | 74 | 150 | 488 | 16,923 | 5 | 74 | 6 |
| 12 | `leadership` | 4 | 23 | 46 | 156 | 16,486 | 1 | 23 | 2 |
| 13 | `intelligence-augmentation` | 5 | 28 | 55 | 196 | 25,154 | 1 | 27 | 1 |
| | **Total** | **61** | **435** | **944** | **2,569** | — | **15 lessons (16 edges)** | **392 lessons** | **28 lessons** |

---

## 2. Structural & Pedagogical Findings (Real Evidence)

### 2.1 Graph & Metadata Sparsity
1. **Severe Prerequisite Sparsity (`gap.prereq-sparsity-curriculum-wide`):** 420/435 บทเรียน (96.6%) ไม่มี `prerequisites` ใน frontmatter มีเพียง 16 เส้นทั่วทั้งหลักสูตร และมี cross-disciplinary prerequisite เพียง **2 เส้น** (`what-is-critical-thinking` → `updating-beliefs-with-evidence` และ `verifying-ai-outputs`) ขณะที่เนื้อหาใน §1 และ §16 มีการอ้างอิงข้ามบทเรียนจริงอยู่ถึง **2,267 ลิงก์ภายใน** (ใน 366 บทเรียน) และมี `ref` ระดับ module ใน `discipline.yaml` อีก 12 จุด
2. **Existing Graph Health:** ตรวจไม่พบ circular dependency (`0` cycles) และไม่พบ dangling reference (`0`) ใน 16 เส้นเดิมและ 1,419 `relatedLessons` เดิม
3. **`wisdom` Frontmatter Isolation (`gap.wisdom-missing-related-lessons`):** 42 จาก 43 บทเรียนในศาสตร์ `wisdom` มี `relatedLessons: []` และ `relatedConcepts: []` (มีเฉพาะ `yoniso-manasikara-wise-attention` ที่มีข้อมูลครบ)
4. **Concept Sparsity (`gap.concept-linking-sparsity`):** 407/435 บทเรียน (93.6%) ไม่มี `relatedConcepts` และหลายแนวคิดใน `content/library/concepts.yaml` (เช่น `model-feedback-loops`, `model-compounding`, `model-pareto`, `model-occams-razor`) มี `relatedLessons: 0`

### 2.2 Content Depth Disparity (Tier A vs. Tier B)
จากการอ่านเนื้อหาจริงของบทเรียนในชุด Pilot พบความแตกต่างชัดเจนของความลึกเนื้อหา 2 กลุ่ม:
- **Tier A — Flagship Lessons (~8,200–37,000 อักขระ):** เช่น `active-recall-and-the-testing-effect`, `yoniso-manasikara-wise-attention`, `what-is-critical-thinking`, `evaluating-claims-and-evidence`, `internal-and-external-self-awareness`, `attention-as-a-scarce-resource`, `understanding-emotions` มีตารางแนวคิด กล่อง epistemic callouts ครบ (`[!THEORY]`, `[!FRAMEWORK]`, `[!EVIDENCE]`, `[!TEACHING]`), ความเข้าใจผิด 4–5 ข้อ และ §16 เชื่อมข้ามศาสตร์ละเอียด
- **Tier B — Compact Template Lessons (~3,142–5,300 อักขระ):** พบมากใน `wisdom` (เฉลี่ย 5,006), `thinking` (เฉลี่ย 5,398), `problem-solving` (เฉลี่ย 4,762) และบางบทใน `learning` (เช่น `what-learning-science-tells-us`, `the-spacing-effect`, `what-deliberate-practice-is-and-is-not`) แม้จะมีครบ 22 หัวข้อและกรณีฝึกสั้นที่ดี แต่ §2/§5/§6/§11 สั้นมาก (1–2 ประโยค) ควรเสนอเป็น additive enrichment โดยไม่แก้เนื้อหาเดิมโดยพลการ

### 2.3 Level Distribution & Upper-Level Capstone Imbalance
- Level 1: 94 บท | Level 2: 158 บท | Level 3: 130 บท | Level 4: 42 บท | **Level 5: 5 บท** | **Level 6: 6 บท**
- 7–8 ศาสตร์ยังไม่มีบท Level 5–6 (เช่น `thinking`, `learning`, `adaptation`, `strategy`, `understanding-people`) เสนอให้ปิดช่องว่างการบูรณาการด้วย `integration-exercises.json` ก่อนเสนอสร้างบทเรียนใหม่

### 2.4 Reference Verification & Epistemic Integrity
- ทุกบทเรียนมี `epistemicTypes` ครบถ้วน และมีการใช้กล่อง `[!TEACHING]`, `[!PHILOSOPHY]`, `[!THEORY]`, `[!EVIDENCE]`, `[!SYNTHESIS]` อย่างมีวินัย
- อย่างไรก็ตาม แหล่งอ้างอิงทั้ง **217 รายการ** มี `verified: 0` (191 `unverified`, 26 `requires_verification`) จึงต้องคงสถานะ unverified ไว้จนกว่าจะมี human citation verification จริง

---

## 3. Existing Database & Code Structures (Read-Only Compatibility Audit)

ตรวจสอบ `lib/db/schema.ts` (20 tables) พบข้อจำกัดสำคัญที่ต้องส่งต่อให้ Opus ออกแบบ adapter:
1. **`lessonProgress.status`** รองรับเฉพาะ `in_progress | completed` — ยังไม่มีสถานะ **Readiness** (`not_assessed | foundation_needed | partially_ready | ready_to_learn`)
2. **`masteryAssessments.level`** รองรับ `0..5` (Untrained..Master) — Framework ใหม่กำหนด **0–6** (Unfamiliar..Mastery) ต้องปรับแบบ non-breaking เพื่อรักษาประวัติเดิมของผู้ใช้
3. **ไม่มีตาราง Diagnostic Attempts / Typed Lesson Relationships / Curriculum Metadata Overlay** — ปัจจุบัน `prerequisites` และ `relatedLessons` อยู่ใน static compiled registry แบบ untyped string array
4. **ตารางเดิมที่ห้ามแก้ไขหรือทำลาย:** `profiles`, `settings`, `lessonProgress`, `trainingSessions`, `trainingPlans`, `trainingPlanItems`, `exerciseSubmissions`, `exerciseRevisions`, `reviewCards`, `reviewHistory`, `masteryAssessments`, `masteryEvidence`, `bookmarks`, `highlights`, `notes`, `journalEntries`, `portfolioItems`, `portfolioVersions`, `personalReferences`, `customKnowledgeNodes`, `customKnowledgeEdges`, `milestones`, `loginAttempts`

---

## 4. Deep Audit Summary — `batch-01-pilot` (20 Lessons)

รายละเอียดรายบทครบทุกฟิลด์ (Learning Objectives, Core Concepts, Knowledge Requirements, Required Skills, Difficulty, Cognitive Complexity, Practical Applications, Related Disciplines, Learning Outcomes, Assessment Methods, Gaps, Section Evidence) อยู่ใน [lessons/batch-01-pilot.json](lessons/batch-01-pilot.json)

ประเด็นเฉพาะที่พบจากการอ่านเนื้อหาจริงในชุด Pilot:
- `learning.spaced-repetition.the-spacing-effect` (L1) ใน §16 ลิงก์ตรงไปยังบท L4 (`counterfactuals-and-causal-inference`) โดยไม่มีบทระดับกลางคั่น → บันทึกเป็น `gap.spacing-effect-sec16-level-jump`
- `intelligence-augmentation.output-verification.verifying-ai-outputs` ติดป้าย `level: 1` แต่ต้องใช้ Critical Thinking + SIFT + Risk Matrix → กำหนด `difficulty: "intermediate"`, `cognitiveComplexity: "analyze_evaluate"` พร้อม `required_prerequisite` และ Diagnostic bypass
- `self-mastery.attention-management.attention-as-a-scarce-resource` อ้างอิง `opportunity cost` และ `frederick-2009-opportunity-cost-neglect` เดียวกับ `strategy.opportunity-cost.opportunity-cost-and-trade-offs` แต่ยังไม่ได้เชื่อมกันใน frontmatter → เชื่อมเป็น `cross_disciplinary_connection` ใน `relationships/batch-01-pilot.json`
