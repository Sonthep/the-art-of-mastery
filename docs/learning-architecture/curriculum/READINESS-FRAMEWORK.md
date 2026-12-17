# Learning Readiness Framework — ระบบประเมินความพร้อมก่อนเรียน

- **Contract Enums (Strictly Separated):**
  - **Readiness (`readiness`):** `not_assessed` | `foundation_needed` | `partially_ready` | `ready_to_learn`
  - **Progress (`progress`):** `not_started` | `in_progress` | `completed`
  - **Mastery (`masteryLevel`):** `0`..`6` (หรือ `null`/unassessed เมื่อยังไม่มีหลักฐานประเมินจริง)
- **Non-negotiable Rule:** ห้ามยุบรวม Readiness, Progress และ Mastery เป็นสถานะเดียว แม้ UI จะแสดง badge ร่วมกัน (เช่น "In Progress", "Completed", "Mastered") แต่ข้อมูลเบื้องหลังต้องแยกอิสระเสมอ

---

## 1. Deterministic Readiness Evaluation Logic (No AI)

สำหรับบทเรียนเป้าหมาย `L` ที่มีชุด `required_prerequisite` (`R`) และ `recommended_prerequisite` (`C`):

1. **กรณีที่ไม่มี `required_prerequisite` (`R = ∅`) และไม่มี `recommended_prerequisite` (`C = ∅`):**
   - หากยังไม่เคยทำ diagnostic ของ `L` → `ready_to_learn` (สำหรับ Entry-level Foundation ที่เปิดรับผู้เรียนใหม่โดยตรง) หรือแสดง `not_assessed` ในมิติ prior-knowledge diagnostic หากผู้เรียนต้องการทดสอบเพื่อข้ามบท
2. **กรณีที่มี `required_prerequisite` (`R ≠ ∅`):**
   - ตรวจว่าแต่ละบท `p ∈ R` มีหลักฐานความพร้อมข้อใดข้อหนึ่งหรือไม่:
     - `progress(p) === "completed"` **หรือ**
     - `diagnostic_pass` ของ `p` หรือของ `L` (ผ่านเกณฑ์ objective items ใน `assessments/*.json`) **หรือ**
     - `masteryLevel(p) >= 2` (Understanding ขึ้นไป)
   - ถ้า **ขาดบท `p ∈ R` อย่างน้อย 1 บท** และยังไม่ผ่าน Diagnostic ของ `L`:
     - ถ้าไม่เคยมีหลักฐานความพร้อมใน `R` หรือ `C` เลยและยังไม่ได้ทำ diagnostic → `foundation_needed` (พร้อมแสดงเหตุผลและลิงก์ตรงไปยังบทพื้นฐานที่ขาด + ปุ่มทำ Diagnostic Assessment)
     - ถ้ามีบางส่วนของ `R` ผ่านแล้วแต่ยังไม่ครบ → `partially_ready` (พร้อมระบุเฉพาะบท `p` ที่ยังขาด)
   - ถ้า **ผ่านครบทุกบทใน `R`** (หรือผ่าน Diagnostic ของ `L`):
     - ถ้าผ่าน `C` (recommended) บางส่วนหรือครบ → `ready_to_learn`
     - ถ้ายังไม่ผ่าน `C` เลย → `ready_to_learn` พร้อมคำแนะนำแบบ soft-hint ว่าหากมีเวลาควรดูบทแนะนำคู่กัน
3. **Unreviewed Dependencies Guardrail:** ความสัมพันธ์ที่ `reviewStatus === "needs_review"` **ห้าม** นำมาคำนวณเป็น `foundation_needed` ใน production จนกว่าจะได้รับการตรวจทาน (`reviewed`)

---

## 2. Diagnostic Bypass Policy (Anti-Redundancy Rule)

- **ห้ามบังคับเรียนสิ่งที่เข้าใจอยู่แล้ว:** ทุกบทที่มี `required_prerequisite` หรือเป็นบท gatekeeper ต้องมี Diagnostic Assessment (ตัวอย่างใน [assessments/batch-01-pilot.json](assessments/batch-01-pilot.json): `assess.critical-thinking.diagnostic`, `assess.evaluating-claims.diagnostic`, `assess.verifying-ai.transfer`)
- **เมื่อผู้เรียนผ่าน Diagnostic:**
  - สถานะ Readiness ของบทเป้าหมายเปลี่ยนเป็น `ready_to_learn` ทันที
  - ไม่บังคับเปลี่ยน `progress` ของบทพื้นฐานเป็น `completed` โดยอัตโนมัติ (แยก "มีความรู้เดิมผ่าน Diagnostic" ออกจาก "เรียนจบบทเรียนในระบบ")
- **Voluntary Override:** แม้สถานะเป็น `foundation_needed` ระบบ **ต้องไม่ล็อกบทเรียน** ผู้เรียนสามารถกด "ดำเนินการเรียนต่อโดยรับทราบพื้นฐานที่แนะนำ" ได้เสมอ

---

## 3. Transparency & Limitations (Epistemic Honesty)

หาก UI แสดงตัวบ่งชี้ความพร้อม (เช่น `2/2 required foundations met`, `Diagnostic passed`):
- ต้องแสดงองค์ประกอบที่ใช้คำนวณอย่างโปร่งใส (บทพื้นฐานใดผ่านแล้ว บทใดยังขาด และผ่านด้วยวิธีใด)
- **ข้อจำกัดสำคัญ:** สถานะ Readiness เป็น **เครื่องมือช่วยวางแผนการเรียนเชิงโครงสร้าง** ไม่ใช่แบบทดสอบวัดสติปัญญาหรือความสามารถทางปัญญาที่ผ่านการรับรองมาตรฐานทางวิทยาศาสตร์ (psychometric validation) และไม่แทนที่หลักฐานการปฏิบัติจริงในบริบทงาน
