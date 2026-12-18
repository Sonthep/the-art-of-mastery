# The Art of Mastery — Gemini 4 Neon Work Order

**Role: Learning Architect / Curriculum Engineer / Instructional Designer**  
**Mode: Execute in existing repository; produce versioned curriculum artifacts, not only advice.**

## Mission

รับผิดชอบความถูกต้อง ความลึก ลำดับ และความสัมพันธ์ขององค์ความรู้ทั้งหมด รวมถึงการออกแบบประสบการณ์เรียนรู้ในระดับ pedagogical specification. ตรวจสอบบทเรียนจริงก่อนออกแบบ ห้ามเขียน production application code หรือ migration; ส่งข้อมูลให้ Opus นำไปใช้งานจริงตาม shared contract. ใช้ภาษาไทยที่ชัดเจนและคงชื่อศัพท์เทคนิคภาษาอังกฤษตามระบบเดิม. จำนวน 13 ศาสตร์ / 435 บทเรียนเป็นเพียงตัวเลขตั้งต้นจาก brief ไม่ใช่จำนวนที่ตรวจยืนยันแล้ว.

## Execution checklist

### G0 — Inventory & source audit
- ตรวจ source of truth ของ curriculum ทั้ง code/data files และฐานข้อมูลที่เข้าถึงได้ (read-only) รวมถึง content blocks, current paths, assessments, graph, review/training/journal/portfolio data structures ที่เกี่ยวข้อง. บันทึก actual scope และ IDs; ระบุ duplicate IDs, gaps, unavailable sources, ข้อมูลเดิมที่ห้ามแก้.
- สร้าง `inventory.json`, `manifest.json`, `CURRICULUM-AUDIT.md` และ `HANDOFF.md` ก่อนทำ mapping; ตรวจจำนวนรายศาสตร์และบทเรียนที่เข้าถึงได้. Audit ทุกบทจากเนื้อหาจริงตามหัวข้อ 2 ด้านล่าง ไม่วิเคราะห์จาก title อย่างเดียว.

### G1 — Pilot, foundation, roadmap and dependency graph
- เลือก pilot ขนาดเล็กประมาณ 10–20 บท (ขนาดเป็นข้อเสนอ ปรับตาม curriculum จริง) ครอบคลุมหลายศาสตร์และมีตัวอย่าง dependency/diagnostic/transfer ที่มีหลักฐาน. ส่ง pilot JSON + rationale + validation result ให้ Opus ก่อนขยายทั้งหลักสูตร.
- ออกแบบ Core/Extended Foundation จากบทเดิมและ 6-phase Mastery Roadmap; ลำดับข้ามศาสตร์ อธิบายเหตุผลรายบท. เสนอ gaps แทนการสร้างบทเรียนใหม่โดยอัตโนมัติ. สร้าง `FOUNDATION-PATH.md`, `MASTERY-ROADMAP.md`, `DEPENDENCY-MAPPING.md` และ machine-readable paths/relationships.
- ห้ามสร้าง graph edge เพียงเพราะชื่อ/แนวคิดคล้ายกัน; required เฉพาะกรณีจำเป็นจริง. ตรวจ cycle และแก้โดยทบทวนความหมาย/หลักฐาน ไม่ลบเส้นสุ่มเพื่อให้ test ผ่าน.

### G2 — Learning experience & evaluation
- ออกแบบ Before/During/After Learning ตามเนื้อหาจริงรายบท โดยรักษา body เดิมทั้งหมด; เสนอ enrichment ที่มีคุณค่า เช่น examples, misconceptions, thought experiments, active recall, scenario-based assessments และ practical exercises. เก็บ proposals แยกจาก published content; ใช้ `LESSON-ENRICHMENT.md` เป็น index และแยก Markdown ต่อ batch/lesson ใน `enrichment/` ตามความจำเป็น โดยระบุ lessonId, sourceRef, placement และ rationale.
- ออกแบบ diagnostic, readiness criteria, mastery rubrics (ระดับ 0–6), expected evidence และเกณฑ์ผ่านตามชนิดทักษะ. แยก objective auto-check ที่ตรวจได้จริงจาก open-ended/manual/self-assessment; ไม่อ้างว่าระบบวัดสติปัญญาหรือความเชี่ยวชาญทางวิทยาศาสตร์. ใช้ `READINESS-FRAMEWORK.md`, `MASTERY-ASSESSMENT.md` และ assessment JSON.
- กำหนด rule semantics และเหตุผลแนะนำบทเรียน (ไม่เขียน engine) รวม goals, required foundations, assessment, review, weaknesses, time and interest. ออกแบบ deterministic priority / tie-break ที่อธิบายได้ และกรณี unknown; ส่ง `recommendation-rules.md` พร้อมตัวอย่างทั้ง positive/negative.

### G3 — Knowledge graph, cross-disciplinary practice and full coverage
- สร้าง knowledge nodes/edges จากแนวคิดจริง รวม 7 node types / 6 edge types ตาม brief; แยก concept graph ออกจาก lesson prerequisite graph. สร้าง integration exercises และ real-world projects ที่เชื่อม Training Ground, Journal, Portfolio; ส่ง `INTEGRATION-AND-TRANSFER.md` พร้อม assessment criteria และ feedback loop 10 ขั้น.
- ขยายทีละ batch ประมาณ 20–40 บทตามความซับซ้อน ตรวจ actual coverage และ cross-batch refs/cycles ทุกครั้ง. เมื่อพบ gaps หรือข้อมูลไม่พอ ให้ flag ไม่สร้างข้อเท็จจริงปลอม. ใช้ Markdown สำหรับ reasoning และ JSON สำหรับข้อมูลที่เครื่องอ่านได้. ไม่จำกัดปริมาณหลักสูตรเพียงเพราะมีหลายร้อยบท.

### G4 — Validation & final handoff
- ตรวจ JSON parse, schema/enum, unique IDs/keys, valid refs, required cycles, paths, assessment criteria, evidence provenance และ coverage reconciliation. หากมีเครื่องมือ validate จาก Opus ให้รันแบบ read-only และรายงาน actual command/results.
- สรุปใน `HANDOFF.md`: scope, counts per discipline, audited/pending/unavailable, all data files, known limitations, gaps, rubric/readiness framework, source revision, validation failures and actions, next batch. ใช้สถานะ pilot/partial/complete ตามจริง. ระบุสิ่งที่ต้อง human review และสิ่งที่ importer ต้องไม่นำเข้า.
- Commit เฉพาะ curriculum-owned files ใน branch แยกตามที่ผู้ใช้กำหนด. หยุดก่อน merge/production publish และแจ้ง path/commit ให้ผู้ใช้ส่งต่อให้ Opus. หากยังมีงานค้างให้ checkpoint ที่ทำต่อได้ทันที.

## Explicit acceptance criteria

- ทุกบทที่ค้นพบอยู่ใน inventory; ทุก audited lesson มี provenance และ analysis fields ตามจริง; missing/unavailable/pending ไม่ถูกซ่อน.
- Foundation Core/Extended, six phases, justified dependencies, diagnostics, lesson enrichment, rubrics, graph, integration tasks, recommendation semantics และ gaps พร้อมใช้ตามขอบเขตที่ตรวจสอบแล้ว.
- No unreviewed required prerequisites, required cycle, invalid reference หรือ duplicate keys ใน handoff ที่ประกาศ import-ready. ไม่มี production changes หรือการลบ/เขียนทับหลักสูตรเดิม.
- Outputs ต้องเป็นไฟล์จริงใน repo ไม่ใช่ตอบแค่แผนในแชต. ไม่อ้างว่าดำเนินการครบจนกว่าจะมี evidence.


---

## Shared working agreement — ใช้ร่วมกันทั้งสอง Agent

- ทำงานบน repository เดิมของ The Art of Mastery เท่านั้น ตรวจสอบ README, agent instructions, git status, current branch, actual stack, schema, lesson sources และคำสั่งทดสอบก่อนเริ่ม ไม่สมมติว่าใช้ framework/database ใดจากชื่อโปรเจกต์
- เจ้าของโปรเจกต์ต้องเก็บไฟล์ prompt ทั้งสองไว้ใน repo และให้ทั้งสอง Agent เริ่มจาก commit เดียวกัน (บันทึก base commit SHA); แนะนำ Git worktree/branch แยก `feat/learning-curriculum` และ `feat/learning-engine` ไม่ checkout หรือแก้ working tree ของอีก Agent; ไม่ทับงานที่ยังไม่ commit และไม่ push/deploy/merge production เอง
- Gemini มี write scope เฉพาะ `docs/learning-architecture/curriculum/**` (รวม JSON handoff); Opus มี write scope สำหรับ production code, schema, migration, tests และ `docs/learning-architecture/engineering/**` เท่านั้น. อ่านงานของอีกฝ่ายได้เมื่อส่งต่อแล้ว แต่ห้ามแก้ไฟล์ของอีกฝ่ายโดยพลการ. ไฟล์ prompt เป็น read-only สำหรับทั้งสอง
- ใช้ `docs/learning-architecture/curriculum/HANDOFF.md` เป็นสารบัญและสถานะการส่งมอบ และ `docs/learning-architecture/engineering/INTEGRATION.md` เป็นบันทึกการรับข้อมูล, compatibility, import, decisions และ blockers. เมื่อ schema/semantic contract จำเป็นต้องเปลี่ยน ให้ผู้รับบันทึกข้อเสนอในไฟล์ของตนและให้ผู้ใช้ส่งต่อ ไม่เปลี่ยนเงียบ ๆ
- Stage 0 ทำพร้อมกันได้: Gemini ตรวจหลักสูตร / Opus ตรวจ codebase และ schema. Stage 1: Gemini ส่ง pilot และ contract-compatible data; Opus พัฒนา infrastructure ด้วย fixtures ที่แยกชัดเจนว่าเป็น test-only. Stage 2: หลัง pilot ผ่าน validation และผู้ใช้ merge/นำ handoff ที่ commit แล้วเข้ามาใน branch Opus จึง import ข้อมูลจริงเป็น batch. Stage 3: integrate, validate, report และส่งให้ผู้ใช้ review ก่อน merge. ห้ามใช้ fixture เป็น production curriculum
- Preserve existing curriculum, existing features, user history, stable IDs และ visual identity. No runtime AI integration, no fabricated data, no forced linear path, no automatic mastery based on reading completion, no unnecessary rebuild, no breaking migration.
- แยกข้อเท็จจริงจาก source, ข้อเสนอ, สมมติฐาน และสิ่งที่ยังตรวจสอบไม่ได้. หากอ่าน database/lesson ไม่ได้ ให้บันทึก unavailable และเหตุผล ไม่คาดเดาจำนวนหรือความสัมพันธ์. ห้ามพยายามเข้าถึง secret หรือ production โดยไม่มีสิทธิ์
- ทุก batch ต้องมี checkpoint ที่ตรวจสอบได้. ไม่ประกาศว่าตรวจครบหรือทดสอบผ่านหากยังไม่ได้ทำจริง. หาก context จำกัด ให้เก็บ coverage และรายการค้างในไฟล์สถานะ แล้วทำต่อจาก checkpoint แทนการลดคุณภาพหรือสร้าง metadata จากชื่อบทเรียน

## Shared data handoff contract (v1 — logical interchange, not DB schema)

ใช้ JSON UTF-8 ใน `docs/learning-architecture/curriculum/` เพื่อให้ Opus import ได้โดยไม่ต้อง parse Markdown. รูปแบบด้านล่างเป็น contract ที่เสนอสำหรับงานนี้ ไม่ใช่ข้อเท็จจริงเกี่ยวกับ schema ปัจจุบัน; Opus ต้องทำ adapter ให้ตรงกับฐานข้อมูลจริง และทั้งสองต้องใช้ key/enum ตรงกัน. ทุกไฟล์เป็น JSON object หรือ array ตามที่ระบุ; ID ทั้งหมดเป็น string ที่อ้างอิง stable ID จริงใน repo/database (ถ้าไม่มี ID ให้ใช้ canonical source key ที่ trace กลับได้และบันทึก mapping ห้ามสร้าง DB ID จากการคาดเดา). Nullable field ใช้ null เมื่อไม่ทราบ ไม่ใช้ค่าปลอม. ห้ามใส่ user data หรือ secrets ลง handoff.

| File | Required shape / purpose |
|---|---|
| `manifest.json` | Object: `schemaVersion` (1), `sourceCommit`, `sourceScope`, `totalDiscovered`, `totalAudited`, `totalUnavailable`, `totalPending`, `status` (`pilot`, `partial`, `complete`), `batches` (array of relative paths); counts ต้องนับจาก source inventory และ reconcile ได้ |
| `inventory.json` | Array: `lessonId`, `disciplineId`, `title`, `sourceRef`, `status` (`audited`, `pending`, `unavailable`), `reason` (nullable); ทุก lesson ที่ค้นพบต้องปรากฏหนึ่งครั้ง |
| `lessons/<batch>.json` | Array: `lessonId`, `disciplineId`, `title`, `sourceRef`, `learningObjectives[]`, `coreConcepts[]`, `knowledgeRequirements[]`, `requiredSkills[]`, `difficulty` (nullable), `cognitiveComplexity` (nullable), `estimatedStudyMinutes` (nullable), `practicalApplications[]`, `relatedDisciplineIds[]`, `learningOutcomes[]`, `assessmentMethods[]`, `gaps[]`, `evidence[]`, `reviewStatus` (`reviewed`, `needs_review`); metadata ไม่แทนที่ body เดิม |
| `relationships/<batch>.json` | Array: `sourceLessonId`, `targetLessonId`, `type`, `reason`, `evidence[]`, `reviewStatus`; types: `required_prerequisite`, `recommended_prerequisite`, `complementary_lesson`, `advanced_continuation`, `cross_disciplinary_connection`, `practical_application` |
| `paths.json` | Array: `pathKey`, `title`, `description`, `kind` (`foundation_core`, `foundation_extended`, `roadmap`, `cross_disciplinary`), `steps[]` with `lessonId`, `phase` (1–6 or null), `order`, `reason`; order เป็น guidance ไม่ใช่ hard lock |
| `assessments/<batch>.json` | Array: `assessmentKey`, `lessonId`, `kind` (`diagnostic`, `recall`, `understanding`, `practice`, `transfer`, `reflection`), `instructions`, `items[]`, `rubric[]`, `readinessCriteria[]`, `evidenceType`, `reviewStatus`; each item: `itemKey`, `prompt`, `expectedEvidence`, `answerKey` (nullable); rubric entries: `criterionKey`, `description`, `masteryLevel` (0–6), `passCondition`; readiness entries: `criterionKey`, `description`, `required`, `acceptableEvidence[]` |
| `knowledge-nodes.json` | Array: `nodeKey`, `type` (`discipline`, `domain`, `concept`, `lesson`, `skill`, `principle`, `practice`), `label`, `description`, `lessonIds[]`, `evidence[]`, `reviewStatus` |
| `knowledge-edges.json` | Array: `sourceNodeKey`, `targetNodeKey`, `type` (`requires`, `supports`, `extends`, `complements`, `applies_to`, `integrates_with`), `reason`, `evidence[]`, `reviewStatus` |
| `integration-exercises.json` | Array: `exerciseKey`, `title`, `lessonIds[]`, `disciplineIds[]`, `scenario`, `instructions`, `expectedEvidence`, `assessmentCriteria[]`, `reviewStatus` |
| `gaps.json` | Array: `gapKey`, `description`, `affectedLessonIds[]`, `reason`, `priority` (`high`, `medium`, `low`), `proposedAction`, `evidence[]`; proposals only, not new published lessons |
| `recommendation-rules.md` | Rule priorities, eligibility, diagnostics, goal alignment, review, time fit, explanation templates, fallback and examples; no invented weights or scientific claims |
| `HANDOFF.md` | Base SHA, source inventory, coverage, batch paths, validation results, pilot acceptance, known gaps, unresolved issues, decisions and next batch |

Contract semantics:
- `sourceRef` อ้างอิง path + lesson identifier หรือ DB reference ที่ตรวจสอบได้. `evidence[]` ใช้ข้อความอ้างอิง source section/path แบบเจาะจงพร้อมเหตุผล ไม่ต้องคัดลอกเนื้อหาทั้งบท; claims ที่ขาดหลักฐานให้ `needs_review` และไม่ publish โดยอัตโนมัติ.
- `required_prerequisite` / `recommended_prerequisite`: source = บทพื้นฐาน, target = บทเป้าหมาย; `advanced_continuation`: source = บทปัจจุบัน, target = บทต่อยอด; `practical_application`: source = บทหลักการ, target = บทประยุกต์; complementary/cross-disciplinary ให้ direction ที่มีเหตุผลและ dedupe คู่กลับด้านเมื่อมีความหมายเดียวกัน. Knowledge-map `requires` ใช้ source = สิ่งที่ต้องการ, target = สิ่งที่ถูกต้องการ (แยกจาก prerequisite graph ชัดเจน).
- Required graph ต้อง acyclic; reject self-loops, duplicate edges, dangling refs; ตรวจ consistency ของ paths, node/edge refs, assessment keys, rubric levels และ source revision. ความสัมพันธ์ที่ยังไม่ยืนยันห้ามใช้เป็น production readiness requirement. ไม่ถือว่า node/lesson ที่ไม่มี edge เป็น error อัตโนมัติ หากไม่มีหลักฐานว่าควรเชื่อม.
- `readiness` = `not_assessed`, `foundation_needed`, `partially_ready`, `ready_to_learn`; `progress` = `not_started`, `in_progress`, `completed`; `masteryLevel` = 0–6 (unknown/unassessed แยกจากหลักฐานจริง). UI สามารถแสดง In Progress / Completed / Mastered ร่วมกันตาม requirement เดิมได้ แต่ไม่เก็บเป็น readiness enum เดียว. Self-reported evidence และ verified evidence ต้องแยกกัน; แบบประเมิน open-ended ที่ไม่มีผู้ตรวจให้เป็น self-assessed/pending ไม่อ้างว่า verified.
- `reviewStatus=reviewed` หมายถึง Agent ตรวจเทียบ source แล้ว ไม่ได้แปลว่า expert/human verified. ระบุ provenance และ limitations. ผู้ใช้สามารถเรียนต่อโดยสมัครใจหรือผ่าน diagnostic ได้โดยไม่บังคับเรียนพื้นฐานทั้งหมด.
- `manifest` counts ต้องเท่ากับ inventory: audited + pending + unavailable = discovered. `complete` หมายถึงตรวจครบ scope ที่เข้าถึงได้โดยไม่มี pending และเปิดเผย unavailable; ห้ามใช้คำว่า curriculum ครบจริงเมื่อยังมี source ที่อ่านไม่ได้. `batches` ระบุทุก file ที่จะส่งเข้า importer; partial import ต้องไม่ลบ production records ที่ไม่ได้อยู่ใน batch.


---

# Original requirements — role-relevant reference

ส่วนนี้คัดจาก brief ต้นฉบับโดยรักษาเนื้อหาและหมายเลขหัวข้อเดิมไว้เพื่อป้องกัน requirement ตกหล่น. หากมีหัวข้อร่วมกัน ให้ปฏิบัติตาม ownership/write scope ใน work order ด้านบน: Gemini ส่ง pedagogical data/spec; Opus implement software. คำสั่ง implement ในต้นฉบับให้ทำเฉพาะส่วนที่รับผิดชอบ.

## 1. Project Objective

พัฒนา The Art of Mastery จากระบบรวบรวมองค์ความรู้และบทเรียน ให้เป็น Lifelong Learning Operating System ที่มีโครงสร้างการเรียนรู้แบบเชื่อมโยงทั้งระบบ

ปัจจุบันระบบมีประมาณ 13 ศาสตร์ และ 435 บทเรียน ให้ตรวจสอบจำนวนและเนื้อหาจริงจาก Codebase และ Database ก่อนดำเนินการ

เป้าหมายไม่ใช่เพียงจัดลำดับบทเรียน แต่เป็นการออกแบบระบบที่ช่วยให้ผู้เรียนพัฒนาความพร้อมทางปัญญา ความสามารถในการเรียนรู้ การกำกับตนเอง และการประยุกต์ใช้ความรู้ตามลำดับที่เหมาะสม

Core Philosophy:

**Learn how to learn. Learn how to think. Learn how to act. Learn how to integrate.**

ระบบต้องสามารถใช้งานได้โดยไม่ต้องพึ่ง AI Integration ในขั้นตอนนี้

---

## 2. Curriculum Audit

ก่อนเริ่มแก้ไขระบบ ให้วิเคราะห์เนื้อหาบทเรียนที่มีอยู่ทั้งหมดอย่างละเอียด

สำหรับแต่ละบทเรียน ให้ตรวจสอบ:

- Learning Objectives
- Core Concepts
- Knowledge Requirements
- Required Skills
- Difficulty Level
- Cognitive Complexity
- Practical Applications
- Related Disciplines
- Required Prerequisites
- Recommended Prerequisites
- Potential Learning Outcomes
- Assessment Methods

อย่าจัดลำดับจากชื่อบทเรียนเพียงอย่างเดียว ต้องวิเคราะห์เนื้อหาและความสัมพันธ์ทางความรู้จริง

ตรวจสอบปัญหาที่อาจมีอยู่ เช่น:

- บทเรียนที่ใช้แนวคิดซึ่งยังไม่ได้อธิบาย
- บทเรียนที่ต้องอาศัยทักษะพื้นฐานจากศาสตร์อื่น
- เนื้อหาที่ซ้ำซ้อน
- ช่องว่างทางความรู้
- ลำดับการเรียนที่ไม่เหมาะสม
- Prerequisite ที่อ้างอิงกันเป็นวงจร
- บทเรียนขั้นสูงที่ขาดพื้นฐานรองรับ

ห้ามลบ ลดทอน หรือเขียนทับเนื้อหาเดิมโดยไม่จำเป็น

หากพบว่าขาดบทเรียนพื้นฐาน ให้เสนอเป็น Curriculum Gap และระบุเหตุผลก่อนเพิ่มเนื้อหา

---

## 3. Foundation Learning Path

สร้างเส้นทางการเรียนหลักชื่อ:

**Foundations of Mastery — รากฐานแห่งความเชี่ยวชาญ**

เป็นเส้นทางสำหรับเตรียมความพร้อมให้ผู้เรียนสามารถศึกษาศาสตร์อื่นได้อย่างมีประสิทธิภาพ

ประกอบด้วย 4 กลุ่มความสามารถหลัก:

### A. Foundations of Wisdom

- ธรรมชาติของปรัชญาและการแสวงหาปัญญา
- โยนิโสมนสิการ
- การพิจารณาเหตุและปัจจัย
- การแยกข้อเท็จจริง ความคิดเห็น และสมมติฐาน
- การตั้งคำถาม
- Intellectual Humility
- Epistemic Awareness

### B. Foundations of Learning

- Learning How to Learn
- Metacognition
- Active Recall
- Spaced Repetition
- Cognitive Load Management
- Deliberate Practice
- Feedback
- Transfer of Learning

### C. Foundations of Self-Mastery

- Self-Awareness
- Attention Management
- Emotional Regulation
- Habit Formation
- Self-Discipline
- Motivation
- Goal Setting

### D. Foundations of Thinking

- Critical Thinking
- Logical Reasoning
- Cognitive Biases
- First Principles Thinking
- Mental Models
- Systems Thinking

หัวข้อเหล่านี้เป็น Conceptual Framework ไม่ใช่คำสั่งให้สร้างบทเรียนใหม่ทั้งหมด

ให้ค้นหาและเชื่อมโยงบทเรียนจริงที่มีอยู่ในระบบก่อน หากมีชื่อแตกต่างกันแต่เนื้อหาครอบคลุมแนวคิดเดียวกัน ให้ใช้บทเรียนเดิม

จัดลำดับข้ามศาสตร์ตามความสัมพันธ์ของความรู้ ไม่จำเป็นต้องเรียนศาสตร์หนึ่งจนจบก่อนเริ่มศาสตร์อื่น

กำหนด Core Foundation ที่กระชับพอสำหรับเริ่มต้น และแยก Extended Foundation สำหรับศึกษาต่อยอด เพื่อไม่ให้ผู้เรียนต้องใช้เวลานานเกินไปก่อนนำความรู้ไปปฏิบัติ

---

## 4. Mastery Roadmap

ออกแบบเส้นทางการเรียนรู้ระดับภาพรวมเป็น 6 Phases โดยตรวจสอบให้สอดคล้องกับศาสตร์จริงทั้งหมดในระบบ

### Phase 1 — Foundation

สร้างความพร้อมของผู้เรียน

- Wisdom
- Learning
- Self-Mastery
- Thinking

### Phase 2 — Cognitive Development

พัฒนาความสามารถทางปัญญา

- Problem Solving
- Creativity
- Reasoning
- Complex Thinking

### Phase 3 — Practical Application

นำความรู้ไปใช้กับสถานการณ์จริง

- Strategy
- Execution
- Decision Making
- Adaptation

### Phase 4 — Human Understanding

เข้าใจมนุษย์และถ่ายทอดความคิด

- Human Psychology
- Understanding People
- Communication
- Rhetoric
- Expression

### Phase 5 — Human Influence

ประยุกต์ความสามารถในบริบททางสังคม

- Leadership
- Collaboration
- Negotiation
- Ethical Influence

### Phase 6 — Integration & Augmentation

บูรณาการศาสตร์ต่าง ๆ เพื่อขยายศักยภาพ

- Cross-disciplinary Integration
- Intelligence Augmentation
- Knowledge Synthesis
- Lifelong Learning

Phase เป็น Guided Roadmap ไม่ใช่ข้อจำกัดแบบตายตัว

อนุญาตให้เรียนหลายศาสตร์พร้อมกัน และกลับมาศึกษาพื้นฐานเพิ่มเติมได้ตามความจำเป็น

---

## 5. Prerequisite System

สร้างระบบความสัมพันธ์ระหว่างบทเรียนแบบ Directed Dependency Graph

รองรับความสัมพันธ์หลายประเภท:

### Required Prerequisite

ความรู้หรือทักษะที่จำเป็นต่อการทำความเข้าใจบทเรียนเป้าหมายอย่างแท้จริง

### Recommended Prerequisite

ความรู้ที่ช่วยให้เรียนได้ง่ายขึ้น แต่ไม่จำเป็นต้องเรียนก่อนเสมอไป

### Complementary Lesson

บทเรียนที่เหมาะกับการศึกษาควบคู่กัน

### Advanced Continuation

บทเรียนที่ต่อยอดจากแนวคิดหรือทักษะปัจจุบัน

### Cross-disciplinary Connection

บทเรียนจากศาสตร์อื่นที่สามารถนำมาประยุกต์ใช้ร่วมกันได้

### Practical Application

บทเรียนหรือกิจกรรมที่นำความรู้ไปใช้ในชีวิตจริง

ทุกความสัมพันธ์ควรมีคำอธิบายว่าเชื่อมโยงกันเพราะอะไร

ตัวอย่าง:

- Metacognition → Learning Strategy
- Logical Reasoning → Critical Thinking
- Critical Thinking → Decision Making
- Systems Thinking → Complex Problem Solving
- Self-Awareness → Emotional Regulation
- Active Recall → Knowledge Retention
- Rhetoric → Persuasive Communication

ตัวอย่างเหล่านี้เป็นความสัมพันธ์เชิงแนวคิด ต้องตรวจสอบเนื้อหาจริงก่อนกำหนดเป็น Required Prerequisite

หลีกเลี่ยงการสร้าง Prerequisite มากเกินความจำเป็น

ตรวจสอบ Circular Dependencies สำหรับความสัมพันธ์ประเภท Required Prerequisite และป้องกัน Deadlock ใน Learning Path

---

## 6. Learning Readiness System

เพิ่มระบบประเมินความพร้อมก่อนเริ่มแต่ละบทเรียน

สถานะความพร้อม:

- Not Assessed — ยังไม่ได้ประเมิน
- Foundation Needed — ควรศึกษาพื้นฐานเพิ่มเติม
- Partially Ready — มีความพร้อมบางส่วน
- Ready to Learn — พร้อมเรียน
- In Progress — กำลังศึกษา
- Completed — เรียนจบ
- Mastered — ผ่านเกณฑ์ความเชี่ยวชาญของบทเรียน

แยก Learning Readiness ออกจาก Lesson Progress และ Mastery Level อย่างชัดเจน

Readiness อ้างอิงจาก:

- Required Knowledge
- Prerequisite Assessments
- Existing Skills
- Diagnostic Assessment
- Relevant Prior Experience
- Evidence of Practice

ผู้เรียนที่มีความรู้อยู่แล้วสามารถทำ Diagnostic Assessment เพื่อข้ามบทเรียนพื้นฐานได้

ห้ามบังคับเรียนเนื้อหาที่เข้าใจอยู่แล้วเพียงเพื่อให้ครบลำดับ

หากใช้คะแนน Readiness ให้ระบุวิธีคำนวณ องค์ประกอบ และข้อจำกัดอย่างโปร่งใส

คะแนนดังกล่าวเป็นเครื่องมือช่วยตัดสินใจ ไม่ใช่การวัดความสามารถทางปัญญาที่ผ่านการรับรองทางวิทยาศาสตร์

---

## 7. Lesson Page Enhancement

ปรับปรุงหน้าบทเรียนทั้งหมดให้รองรับโครงสร้างดังนี้:

### Before Learning

แสดง:

- Why This Lesson Matters
- Learning Objectives
- Difficulty
- Estimated Study Time
- Required Prerequisites
- Recommended Prerequisites
- Learning Readiness
- Prior Knowledge Assessment

หากผู้เรียนยังไม่พร้อม ให้แนะนำบทเรียนพื้นฐานที่เกี่ยวข้อง พร้อมอธิบายเหตุผลและลิงก์ไปยังบทเรียนนั้น

ไม่ควรล็อกบทเรียนโดยไม่จำเป็น ให้ผู้เรียนเลือกดำเนินการต่อได้เมื่อเข้าใจข้อจำกัด

### During Learning

รักษาเนื้อหาเชิงลึกเดิมทั้งหมด

เพิ่มเติมหรือจัดระเบียบ:

- Core Concepts
- Explanations
- Examples
- Case Studies
- Thought Experiments
- Common Misconceptions
- Reflective Questions
- Connections to Previous Knowledge

### After Learning

แสดง:

- Knowledge Summary
- Active Recall Questions
- Understanding Assessment
- Practical Exercises
- Real-world Application
- Reflection
- Related Lessons
- Recommended Next Lesson

ให้บทเรียนมีลักษณะเป็นกระบวนการเรียนรู้ ไม่ใช่บทความที่อ่านจบแล้วไม่มีการนำไปใช้

---

## 8. Mastery Assessment Framework

แยกความก้าวหน้าของการอ่านบทเรียนออกจากความเชี่ยวชาญจริง

ออกแบบระดับความสามารถดังนี้:

### Level 0 — Unfamiliar

ยังไม่รู้จักหรือยังไม่มีหลักฐานความเข้าใจ

### Level 1 — Recognition

สามารถระบุและจดจำแนวคิดได้

### Level 2 — Understanding

สามารถอธิบายหลักการด้วยภาษาของตนเอง

### Level 3 — Application

สามารถนำหลักการไปใช้ในสถานการณ์ที่เหมาะสม

### Level 4 — Analysis

สามารถวิเคราะห์ เปรียบเทียบ และตรวจสอบข้อจำกัดของหลักการ

### Level 5 — Integration

สามารถเชื่อมโยงความรู้กับศาสตร์อื่นและประยุกต์ใช้ในสถานการณ์ใหม่

### Level 6 — Mastery

สามารถประยุกต์ใช้ได้อย่างมีความเข้าใจ มีความสม่ำเสมอ และมีหลักฐานสนับสนุนตามเกณฑ์ของทักษะนั้น

กำหนด Assessment Rubric ให้เหมาะกับลักษณะของแต่ละบทเรียน

ไม่จำเป็นต้องใช้แบบประเมินเดียวกันกับทุกศาสตร์

ตัวอย่างการประเมิน:

- Knowledge Recall
- Explain in Own Words
- Scenario-based Assessment
- Problem Solving
- Practical Demonstration
- Reflection
- Portfolio Evidence
- Transfer Tasks

ห้ามเพิ่ม Mastery Level โดยอัตโนมัติจากจำนวนบทเรียนที่อ่านจบหรือระยะเวลาที่ใช้เรียนเพียงอย่างเดียว

แยก Self-assessment ออกจาก Verified Evidence หรือผลประเมินที่ตรวจสอบได้

ไม่จำเป็นต้อง Master ทุกบทก่อนเรียนต่อ ให้ใช้ Readiness Criteria ที่เหมาะสมกับบทเรียนถัดไป

---

## 9. Personalized Learning Path

สร้างระบบแนะนำลำดับการเรียนแบบ Deterministic โดยไม่ใช้ AI

พิจารณาจาก:

- Learning Goals
- Current Knowledge
- Completed Lessons
- Assessment Results
- Required Prerequisites
- Learning Readiness
- Available Study Time
- Review Schedule
- Learning Weaknesses
- Personal Interests

ระบบต้องสามารถตอบคำถาม:

- What should I learn next?
- Why should I learn this next?
- What am I missing?
- What should I review?
- What knowledge can I apply today?
- Which skills should I practice?

ทุก Recommendation ต้องมีเหตุผลที่ผู้เรียนเข้าใจได้

ตัวอย่าง:

"แนะนำให้ศึกษา Logical Reasoning ก่อน เนื่องจากบทเรียน Critical Thinking ที่คุณต้องการศึกษาอาศัยความเข้าใจเรื่องโครงสร้างของเหตุผล"

รองรับการปรับลำดับใหม่เมื่อผู้เรียน:

- ผ่านการประเมินพื้นฐาน
- เรียนบทเรียนจบ
- พบจุดอ่อนจากการฝึก
- เปลี่ยนเป้าหมาย
- มีเวลาศึกษาที่แตกต่างจากเดิม

ผู้เรียนสามารถเลือกเรียนตามความสนใจได้เสมอ โดยระบบทำหน้าที่แนะนำ ไม่ใช่ควบคุมทั้งหมด

---

## 11. Knowledge Map Enhancement

ปรับปรุง Knowledge Map จากแผนภาพเชิงแนวคิดให้สามารถแสดงความสัมพันธ์ขององค์ความรู้จริงในระบบ

Node Types:

- Discipline
- Domain
- Concept
- Lesson
- Skill
- Principle
- Practice

Edge Types:

- Requires
- Supports
- Extends
- Complements
- Applies To
- Integrates With

รองรับ:

- Search
- Filter by Discipline
- Filter by Relationship Type
- Highlight Prerequisites
- Highlight Learning Path
- Highlight Completed Lessons
- Highlight Knowledge Gaps
- Explore Connected Concepts

เมื่อเลือก Node ให้แสดง:

- Concept Description
- Related Lessons
- Required Knowledge
- Practical Applications
- Connected Disciplines
- Current Mastery Status

แยกภาพรวมเชิงปรัชญาบนหน้า Sanctuary ออกจาก Interactive Knowledge Graph ที่ใช้ข้อมูลจริง

---

## 13. Integration & Transfer of Learning

เพิ่มระบบเชื่อมโยงความรู้กับการใช้งานจริง

ตัวอย่าง Cross-disciplinary Learning:

### Learning + Self-Mastery

ใช้ความรู้เรื่องความจำร่วมกับการจัดการสมาธิและนิสัย

### Wisdom + Critical Thinking

ใช้โยนิโสมนสิการร่วมกับการตรวจสอบเหตุผลและหลักฐาน

### Systems Thinking + Strategy

วิเคราะห์ปัญหาเชิงระบบก่อนเลือกกลยุทธ์

### Psychology + Rhetoric

ทำความเข้าใจผู้ฟังก่อนออกแบบวิธีการสื่อสาร

### Creativity + Problem Solving

สร้างทางเลือกหลายรูปแบบก่อนประเมินวิธีแก้ปัญหา

### Self-Mastery + Execution

เปลี่ยนเป้าหมายและความตั้งใจให้เป็นพฤติกรรมที่ปฏิบัติได้

สร้าง Integration Exercises และ Real-world Projects ที่ประเมินความสามารถในการประยุกต์ความรู้ข้ามศาสตร์

เชื่อมโยงผลลัพธ์เข้ากับ Training Ground, Journal และ Portfolio ที่มีอยู่แล้ว

---

## 14. Learning Feedback Loop

ออกแบบกระบวนการเรียนรู้ให้เป็นวงจรต่อเนื่อง:

1. Assess — ประเมินความรู้และความพร้อม
2. Prepare — ศึกษาพื้นฐานที่จำเป็น
3. Learn — ศึกษาองค์ความรู้
4. Recall — ทบทวนจากความจำ
5. Practice — ฝึกปฏิบัติ
6. Apply — นำไปใช้จริง
7. Reflect — สะท้อนผลการเรียนรู้
8. Evaluate — ประเมินความสามารถ
9. Integrate — เชื่อมโยงองค์ความรู้
10. Adapt — ปรับแผนการเรียนครั้งถัดไป

ใช้ข้อมูลผลการประเมินและประวัติการฝึกจริง เพื่อปรับ Learning Path

เชื่อมต่อระบบ Review และ Daily Planner เดิม

ไม่เพิ่มแบบฝึกหัดหรือกิจกรรมซ้ำซ้อนหากระบบเดิมรองรับอยู่แล้ว

---

## 17. Non-negotiable Requirements

- Preserve existing curriculum content.
- Preserve existing application functionality.
- Preserve user learning history.
- Do not use fabricated learning statistics.
- Do not fabricate prerequisite relationships.
- Do not introduce AI integration.
- Do not force unnecessary linear progression.
- Do not equate lesson completion with mastery.
- Do not oversimplify intellectual development into a single score.
- Do not rebuild the application unnecessarily.
- Do not introduce breaking database changes.
- Maintain the existing visual identity.

---

## 18. Final Deliverables

เมื่อดำเนินการแล้ว ให้จัดทำรายงานประกอบ:

1. Curriculum Audit Report
2. Foundation Learning Path
3. Mastery Roadmap
4. Lesson Dependency Mapping
5. Learning Readiness Framework
6. Mastery Assessment Framework
7. Database Changes
8. Implemented UI Components
9. Changed Files
10. Test Results
11. Remaining Curriculum Gaps
12. Architectural Decisions and Limitations

เป้าหมายสูงสุดคือสร้างระบบที่ช่วยให้ผู้เรียนรู้ว่าควรศึกษาอะไร เพราะเหตุใดจึงต้องศึกษา ต้องเตรียมความพร้อมอย่างไร และจะนำความรู้ไปพัฒนาความสามารถจริงได้อย่างไร

**The Art of Mastery should not merely teach knowledge. It should develop the capacity to acquire, evaluate, apply, and integrate knowledge throughout life.**

Implement this architecture within the existing application rather than producing recommendations alone.
