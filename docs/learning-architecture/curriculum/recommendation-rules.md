# Deterministic Recommendation Rules — กฎแนะนำลำดับการเรียนแบบอธิบายได้ (No AI)

เอกสารนี้กำหนด **Rule Semantics** สำหรับ Opus นำไป implement เป็น deterministic engine (ห้ามใช้ AI/ML black-box, ห้ามใช้น้ำหนักตัวเลขสมมติที่อ้างว่าผ่านการพิสูจน์ทางวิทยาศาสตร์) ทุกคำแนะนำต้องอธิบายเหตุผลเป็นภาษาไทยที่ผู้เรียนเข้าใจได้ทันที และผู้เรียนมีสิทธิ์เลือกเรียนตามความสนใจได้เสมอ

---

## 1. Inputs (Real User & Curriculum Signals Only)

| Signal | Source | Notes |
|---|---|---|
| `goals` | User-selected goal disciplines/paths (nullable) | หากยังไม่ตั้งค่า ให้ใช้ Core Foundation + breadth-first fallback |
| `interests` | User-selected interest disciplines / bookmarked lessons | ใช้จัดอันดับความสอดคล้องเมื่อเงื่อนไขความพร้อมเท่ากัน |
| `progressMap` | `lesson_progress` (`not_started`, `in_progress`, `completed`, `lastReadAt`) | จาก D1 จริง |
| `readinessMap` | Computed from `relationships/*.json` + `diagnostic` attempts | ใช้เฉพาะเส้นที่ `reviewStatus === "reviewed"` |
| `dueReviewCount` & `lapsedCards` | `review_cards` (`dueDate <= today`, `lapses >= 2`) | ดึงบทที่ผู้เรียนลืมซ้ำขึ้นมาเป็นสัญญาณทบทวน/จุดอ่อน |
| `weaknesses` | `mastery_assessments` (`level <= 2` หรือมี `weaknesses` บันทึก) + exercise self-score ≤ 2 | ไม่สร้างจุดอ่อนสมมติเมื่อยังไม่มีข้อมูล |
| `availableMinutes` | `settings.dailyTargetMinutes` หรือเวลาว่างที่ผู้เรียนเลือก (เช่น 15 / 30 / 60 นาที) | ใช้กรอง/จัดลำดับให้เหมาะกับเวลาจริง |
| `activePaths` | `paths.json` (`foundation_core`, `roadmap`, user-pinned path) | เป็น guidance ไม่ใช่ hard lock |

---

## 2. Deterministic Priority Cascade (6 Learner Questions)

ระบบตอบคำถามหลัก 6 ข้อของผู้เรียนด้วยลำดับกฎที่ตรวจสอบย้อนกลับได้:

### Q1. "What should I review?" (ควรทบทวนอะไรตอนนี้)
- **Rule R1 (Due SRS Priority):** หาก `dueReviewCount > 0` → แนะนำเซสชัน Review ก่อนเรียนบทใหม่ โดยเฉพาะการ์ดที่มี `lapses >= 2` หรือเกินกำหนดมานานที่สุด
- **Rule R2 (Lapse-to-Lesson Link):** หากบทเรียน `L` มีการ์ดที่ `lapses >= 2` อย่างน้อย 2 ใบ → แนะนำให้กลับไปทบทวน §2/§5/§11 ของบท `L`

### Q2. "What should I learn next?" & "Why should I learn this next?"
เรียงตามลำดับความสำคัญ (Priority Tier 1 → 6):

1. **Tier 1 — Continue In-Progress Lesson (`in_progress`):** บทเรียนที่เปิดค้างอยู่แล้ว (`progress === "in_progress"`) เรียงตาม `lastReadAt DESC` เพื่อให้ปิดวงจรการเรียนไม่ค้างหลายบทพร้อมกัน
2. **Tier 2 — Unblock Goal-Aligned Required Prerequisite:** หากผู้เรียนตั้งเป้าหมายหรือคลิกสนใจบท `T` แต่ `readiness(T) === "foundation_needed"` → แนะนำ `required_prerequisite` ที่ยังขาดของ `T` พร้อมปุ่มทางเลือก "ทำ Diagnostic เพื่อข้าม"
3. **Tier 3 — Core Foundation Completion (for New/Early Learners):** หากผู้เรียนยังมีบทใน `foundations-of-mastery-core` ที่ยังไม่ผ่าน (ทั้ง `completed` และ `diagnostic_pass`) และยังไม่ได้เลือกข้าม Foundation → แนะนำบทถัดไปตาม `order` ใน `foundations-of-mastery-core` ที่ `readiness === "ready_to_learn"`
4. **Tier 4 — Goal / Active Path Next Step:** บทถัดไปในเส้นทางหรือศาสตร์เป้าหมายของผู้เรียนที่ `readiness === "ready_to_learn"` และยังไม่จบ
5. **Tier 5 — Weakness Remediation:** บทเรียนหรือบททบทวนพื้นฐานที่เชื่อมกับศาสตร์/ทักษะที่มีหลักฐานจุดอ่อนจริง (`masteryLevel <= 2` พร้อมบันทึก weakness หรือ exercise score ≤ 2)
6. **Tier 6 — Interest & Breadth-First Discovery (Fallback):** บทที่ `readiness === "ready_to_learn"` ในศาสตร์ที่ผู้เรียนสนใจหรือบุ๊กมาร์กไว้; หากยังไม่ระบุความสนใจ ให้เลือกแบบ breadth-first ข้ามศาสตร์ตามลำดับหลักสูตรเดิม (สอดคล้องกับ `recommendNext()` ปัจจุบัน)

### Deterministic Tie-Break Order (เมื่อผู้สมัครหลายบทอยู่ใน Tier เดียวกัน)
1. **Time Fit:** บทที่ `estimatedStudyMinutes <= availableMinutes` มาก่อนบทที่ยาวกว่าเวลาที่มี (หากไม่ระบุเวลาว่าง ให้ข้ามเกณฑ์นี้)
2. **Interest Alignment:** บทที่อยู่ใน `interests` หรือถูกบุ๊กมาร์กไว้มาก่อน
3. **Unlocked Downstream Impact:** บทที่เป็น `required_prerequisite` หรือ `recommended_prerequisite` ให้บทเป้าหมายมากจำนวนกว่ามาก่อน
4. **Curriculum Canonical Order:** `lesson.order ASC` (และ `lessonId ASC` เป็น tie-breaker สุดท้าย — รับประกัน determinism 100%)

### Q3. "What am I missing?"
- ตรวจสอบเป้าหมาย `T` หรือ Phase ปัจจุบัน: แสดงรายการ (a) `required_prerequisite` ที่ขาด, (b) `recommended_prerequisite` ที่ยังไม่ได้ศึกษา และ (c) บทที่เรียนจบแล้ว (`completed`) แต่ยังไม่มีหลักฐานฝึกปฏิบัติ (`exercise_submissions === 0` และ `masteryLevel === null`)

### Q4. "What knowledge can I apply today?"
- เลือกบทที่ `progress === "completed"` ในช่วง 14 วันที่ผ่านมาแต่ยังไม่เคยส่ง Exercise หรือทำ Integration Exercise (`integration-exercises.json`) ที่ทุกบทใน `lessonIds[]` อยู่ในสถานะ `completed` หรือ `in_progress`

### Q5. "Which skills should I practice?"
- เลือกทักษะที่มี (a) `masteryLevel` ต่ำกว่าเป้าหมายและยังขาดหลักฐานปฏิบัติ (`mastery_evidence`), หรือ (b) ไม่ได้ฝึกใน `training_sessions` เกิน 14 วัน

---

## 3. Explanation Templates (Human-Readable Thai)

- **Required Prereq Unblock:** `"แนะนำให้ศึกษา {sourceTitle} ก่อน เนื่องจากบทเรียน {targetTitle} ที่คุณต้องการศึกษาอาศัย {reason} (หรือทำแบบประเมินความพร้อมเพื่อข้ามได้ทันที)"`
- **Continue Learning:** `"คุณศึกษา {lessonTitle} ค้างไว้ที่ {progressPercent}% — เรียนต่อให้จบเพื่อสร้างการ์ดทบทวนและนำไปฝึกปฏิบัติ"`
- **Core Foundation:** `"บทที่ {order}/14 ของรากฐานแห่งความเชี่ยวชาญ — {stepReason}"`
- **Time-Fit Match:** `"ใช้เวลาประมาณ {estimatedMinutes} นาที พอดีกับเวลาที่คุณตั้งไว้ ({availableMinutes} นาที)"`
- **Review First:** `"มีการ์ดถึงกำหนดทบทวน {dueCount} ใบ — ทบทวน 10–15 นาทีก่อนเรียนบทใหม่เพื่อรักษาความจำระยะยาว"`
- **Unknown / Cold-Start Fallback:** `"เริ่มต้นจากบทพื้นฐานที่พร้อมเรียนได้ทันทีโดยไม่ต้องมีพื้นฐานล่วงหน้า — คุณสามารถเลือกเป้าหมายหรือเปลี่ยนศาสตร์ได้ทุกเมื่อ"`

---

## 4. Worked Examples (Positive & Negative)

### Positive Example 1 — Prerequisite Unblocking with Diagnostic Option
- **State:** ผู้เรียนตั้งเป้าอยากเรียน `verifying-ai-outputs`, ยังไม่เคยเรียน `what-is-critical-thinking` และยังไม่ทำ diagnostic, มีเวลา 60 นาที
- **Rule Triggered:** Tier 2 (Unblock Required Prerequisite)
- **Output:** แนะนำ `thinking.critical-thinking.what-is-critical-thinking` (48 นาที ≤ 60 นาที)
- **Explanation:** `"แนะนำให้ศึกษา การคิดเชิงวิพากษ์คืออะไร ก่อน เนื่องจากบทเรียน การตรวจสอบผลลัพธ์จาก AI ที่คุณต้องการศึกษาอาศัยทักษะแยกข้ออ้าง–หลักฐาน–สมมติฐานและคำถามพื้นฐาน 6 ข้อ (หรือทำแบบประเมินความพร้อมเพื่อข้ามได้ทันที)"`

### Positive Example 2 — Diagnostic Bypass Updates Queue Immediately
- **State:** ผู้เรียนคนเดิมกดทำ `assess.critical-thinking.diagnostic` และตอบถูกทั้ง 2 ข้อ objective (`ct-diag-1`, `ct-diag-2`)
- **Rule Triggered:** `readiness(verifying-ai-outputs)` เปลี่ยนเป็น `ready_to_learn` → Tier 4 (Goal Next Step)
- **Output:** แนะนำ `intelligence-augmentation.output-verification.verifying-ai-outputs` ทันที โดยไม่บังคับให้กลับไปเรียน `what-is-critical-thinking`

### Positive Example 3 — Time-Fit Tie-Break
- **State:** ผู้เรียนมือใหม่ยังไม่ได้ตั้งเป้าหมาย มีเวลาว่างวันนี้เพียง 30 นาที; ผู้สมัครใน Tier 3 มี `what-learning-science-tells-us` (28 นาที) และ `active-recall-and-the-testing-effect` (43 นาที)
- **Rule Triggered:** Tier 3 + Tie-break #1 (Time Fit: 28m ≤ 30m)
- **Output:** แนะนำ `what-learning-science-tells-us` พร้อมเหตุผลเวลาที่พอดี

### Negative Example 1 — Unreviewed Edge MUST NOT Block
- **State:** สมมติมี edge `A → B` ที่ `type = "required_prerequisite"` แต่ `reviewStatus = "needs_review"`
- **Expected Behavior:** Engine **ต้องไม่** จัด `B` เป็น `foundation_needed` และ **ต้องไม่** แทรก `A` เข้า Tier 2

### Negative Example 2 — Reading Completion MUST NOT Trigger "Mastered"
- **State:** ผู้เรียนกด `completed` ครบทั้ง 14 บทของ Core Foundation แต่ยังไม่เคยส่ง Exercise, Training Session หรือ Mastery Assessment
- **Expected Behavior:** ระบบต้องไม่รายงานว่า "Mastered" และใน Q4/Q5 ต้องแนะนำให้ทำ Practical Exercise หรือ Integration Exercise (`int.learning-self-mastery.sustainable-retrieval-system`) เพื่อสร้างหลักฐานจริง

### Negative Example 3 — Cold Start / Unknown Profile
- **State:** ผู้ใช้ใหม่ยังไม่มี goals, interests, assessments, review cards และ `availableMinutes` เป็น null
- **Expected Behavior:** ไม่ error และไม่สุ่ม — ตกเข้า Tier 3 แนะนำ `learning.learning-science.what-learning-science-tells-us` (Core Foundation #1) พร้อมตัวเลือกสลับศาสตร์อิสระ
