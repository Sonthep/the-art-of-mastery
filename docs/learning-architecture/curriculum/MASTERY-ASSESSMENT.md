# Mastery Assessment Framework — กรอบการประเมินความเชี่ยวชาญ (Levels 0–6)

- **Machine-Readable Artifact:** [assessments/batch-01-pilot.json](assessments/batch-01-pilot.json) (`21` assessments across all 20 Pilot lessons covering all 6 assessment kinds)
- **Core Separation Principle:**
  - การอ่านบทเรียนจบ (`progress = completed`) หรือจำนวนนาทีที่เรียน **ห้าม** เพิ่ม `masteryLevel` โดยอัตโนมัติ
  - ต้องแยก **Objective Auto-Check**, **Self-Assessed Evidence** และ **Verified Evidence** ออกจากกันอย่างชัดเจนในฐานข้อมูลและ UI

---

## 1. Seven-Level Mastery Scale (Levels 0–6)

| Level | Label | Thai Label | Observable Behavioral Criterion | Minimum Evidence Required |
|---:|---|---|---|---|
| **0** | **Unfamiliar** | ยังไม่คุ้นเคย | ยังไม่รู้จักหรือยังไม่มีหลักฐานความเข้าใจในทักษะ/แนวคิด | ยังไม่มีหลักฐาน หรือเพิ่งเปิดดูครั้งแรก |
| **1** | **Recognition** | ระบุและจดจำได้ | สามารถระบุ นิยาม และจดจำองค์ประกอบหลักของแนวคิดได้ | ผ่าน Objective Recall / Diagnostic items (`answerKey` ตรวจได้) หรือ Review history |
| **2** | **Understanding** | อธิบายด้วยภาษาตนเอง | สามารถอธิบายกลไก เหตุผล และยกตัวอย่างความเข้าใจผิดด้วยภาษาของตนเอง | Objective items + คำอธิบายด้วยภาษาตนเองตาม rubric (self-assessed หรือ reviewed) |
| **3** | **Application** | ประยุกต์ใช้ในสถานการณ์เหมาะสม | สามารถนำหลักการไปปฏิบัติในโจทย์หรือบริบทจริงอย่างถูกต้อง | Exercise Submission / Training Session Log พร้อมหลักฐานปฏิบัติ (สอดคล้องกับกฎเดิมที่ Lv.3+ ต้องมี practical evidence) |
| **4** | **Analysis** | วิเคราะห์และตรวจข้อจำกัด | สามารถเปรียบเทียบกรอบคิด ตรวจสอบสมมติฐาน ชี้ข้อจำกัด และเสนอคำอธิบายทางเลือก | Case Analysis / Reaction Audit / Claim Audit / Peer or Rubric Self-evaluation พร้อมหลักฐานเฉพาะกรณี |
| **5** | **Integration** | บูรณาการข้ามศาสตร์ | สามารถเชื่อมโยงหลักการจาก ≥2 ศาสตร์มาใช้แก้ปัญหาในสถานการณ์ใหม่ได้ | ผ่าน Integration Exercise (`integration-exercises.json`) + ชิ้นงานใน Portfolio หรือ Journal |
| **6** | **Mastery** | เชี่ยวชาญอย่างสม่ำเสมอ | สามารถประยุกต์ใช้ได้อย่างแม่นยำ สม่ำเสมอในหลายบริบท รู้ขอบเขต และถ่ายทอด/ปรับใช้ได้อย่างมีวิจารณญาณ | ชุดหลักฐานสะสมหลายบริบท (Portfolio + Longitudinal Training/Journal + External/Peer Feedback หรือ Verified Rubric Review) |

---

## 2. Schema Compatibility Note for Opus (Existing 0–5 vs. New 0–6)

ในฐานข้อมูลปัจจุบัน (`lib/db/schema.ts` ตาราง `masteryAssessments.level` และ `lib/domain/constants.ts`):
- ระบบเดิมเก็บ `level` เป็นจำนวนเต็ม `0..5` (Untrained..Master) และมีกฎว่า `level >= 3` ต้องแนบ `practicalPerformance` หรือ `realWorldApplications`
- **ข้อเสนอการรองรับแบบ Non-breaking:**
  1. ห้ามลบหรือบังคับ remap ประวัติเดิมของผู้ใช้แบบทำลายข้อมูล
  2. เก็บ `scaleVersion` (เช่น `v1_0_5` สำหรับแถวเดิม, `v2_0_6` สำหรับแถวใหม่) หรือขยาย range เป็น `0..6` พร้อมแสดงคำอธิบายระดับที่ตรงกับ version ของแถวนั้น
  3. คงกฎว่า `level >= 3` ต้องมีหลักฐานการปฏิบัติจริงเสมอ และเพิ่มฟิลด์ `verificationState` (`auto_checked` | `self_assessed` | `pending_review` | `verified`)

---

## 3. Evidence Verification Boundaries (Epistemic Honesty)

| Evidence Type | What System Can Deterministically Check | What System MUST NOT Claim |
|---|---|---|
| **Objective Auto-Check** (`answerKey !== null`) | ตรวจคำตอบแบบเลือกตอบ / จำแนกประเภท / คำนวณสต็อก–กระแส ที่กำหนดเฉลยชัดเจนได้ทันที | ไม่อ้างว่าตอบถูก 1–2 ข้อเท่ากับ Mastery ระดับ 3–6 หรือเป็นการวัด IQ/ความสามารถทางปัญญามาตรฐาน |
| **Self-Assessed Open-Ended** (`answerKey === null`) | เก็บคำตอบ รูบริกที่ผู้เรียนติ๊กตรวจสอบตนเอง และลิงก์ไปยัง Training/Journal/Portfolio | **ห้ามแสดงว่าเป็น `verified`** — ต้องติดป้าย `self_assessed` / `pending_external_review` เสมอ |
| **Activity / Longitudinal Log** | นับจำนวนเซสชันจริง การ์ด Review จริง และชิ้นงาน Portfolio จริงโดยไม่ปลอมตัวเลข | ไม่อ้างว่าเวลาฝึกมากเท่ากับความเชี่ยวชาญ หากไม่มีหลักฐานคุณภาพตาม rubric |

---

## 4. Assessment Matrix by Skill Family

| Skill Family | Disciplines | Preferred Assessment Methods |
|---|---|---|
| **Conceptual & Epistemic** | `wisdom`, `thinking` | Claim Dissection, Steelman, Counterexample, Reaction Audit, Scenario-based Diagnostic |
| **Learning & Metacognitive** | `learning` | Blank Page Recall, Delayed Retention & Novel-Problem Test, Spaced Review Log |
| **Behavioral & Self-Regulation** | `self-mastery`, `execution` | Context-Response Habit Design, Emotion Granularity Log, 7-day Planner Adherence + Adjustment |
| **Analytical & Strategic** | `problem-solving`, `strategy`, `adaptation` | Gap Problem Statement, Stock-Flow Modeling, Opportunity Cost / Not-to-do Audit, After-Action Review |
| **Creative & Expressive** | `creativity`, `expression` | Divergent/Convergent Portfolio v1→v2, Rhetorical Analysis, Audience-informed Revision |
| **Interpersonal & Leadership** | `understanding-people`, `leadership` | Active Listening Paraphrase Log, External Feedback Check (จำเป็นสำหรับ Lv.4–6) |
| **Augmented Reasoning** | `intelligence-augmentation` | Independent Citation Check, Risk-Tiered Verification Matrix (Portfolio Research Note) |
