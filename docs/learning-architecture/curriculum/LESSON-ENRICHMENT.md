# Lesson Enrichment Specification & Index (Before / During / After Learning)

- **Core Rule:** รักษาเนื้อหาเดิมทั้ง 22 หัวข้อของทุกบทเรียนใน `content/disciplines/*/lessons/*.md` **ครบ 100% ห้ามลบหรือเขียนทับโดยพลการ** ข้อเสนอการเสริมเนื้อหาทั้งหมดแยกเก็บเป็น proposal ใน `enrichment/` เพื่อให้เจ้าของหลักสูตรตรวจและอนุมัติก่อนนำไปเผยแพร่จริง

---

## 1. Three-Phase Lesson Experience Architecture

ระบบเดิมมี 22 หัวข้อครบทุกบทแล้ว จึงไม่ต้องรื้อเนื้อหาเดิม แต่จัดโครงสร้างการแสดงผลและข้อมูลเสริมเป็น 3 ระยะ:

### Phase A — Before Learning (ก่อนเริ่มเรียน)
ดึงจาก metadata เดิม + handoff JSON (`lessons/*.json`, `relationships/*.json`, `assessments/*.json`) เพื่อแสดงก่อนเริ่มเนื้อหา §1:
1. **Why This Lesson Matters:** สรุปบริบทความสำคัญ (ดึงจาก `description` + §1 overview)
2. **Learning Objectives:** จาก frontmatter `learningObjectives[]`
3. **Difficulty & Cognitive Complexity:** จาก `lessons/*.json` (`beginner | intermediate | advanced` + Bloom-aligned complexity)
4. **Estimated Study Time:** จาก `estimatedMinutes`
5. **Required & Recommended Prerequisites:** จาก `relationships/*.json` พร้อม `reason` อธิบายเหตุผลเชื่อมโยงและลิงก์ตรง
6. **Learning Readiness Status:** คำนวณตาม [READINESS-FRAMEWORK.md](READINESS-FRAMEWORK.md) (`not_assessed` / `foundation_needed` / `partially_ready` / `ready_to_learn`)
7. **Prior Knowledge Assessment (Diagnostic):** ปุ่มทำ Diagnostic Assessment เพื่อประเมินความพร้อมหรือข้ามบทที่เข้าใจแล้ว โดย **ไม่ล็อกบทเรียน**

### Phase B — During Learning (ระหว่างเรียน)
รักษาเนื้อหาเดิม §1–§16 ครบถ้วน และจัดระเบียบ/เสริมเฉพาะจุดที่ audit พบช่องว่าง:
- **Core Concepts & Explanations:** §1–§7
- **Evidence, Examples & Case Studies:** §8–§10
- **Common Misconceptions & Limitations:** §11–§12
- **Thought Experiments & Reflective Questions:** เพิ่มเฉพาะในบท Tier B ที่ §5/§11 ยังสั้น (ดูข้อเสนอรายบทใน `enrichment/batch-01-pilot.md`)
- **Connections to Previous Knowledge:** §16 + การ์ดเชื่อมโยงจาก `relationships/*.json` และ `knowledge-edges.json`

### Phase C — After Learning (หลังเรียนจบ)
เชื่อมเนื้อหา §13–§22 เข้ากับระบบปฏิบัติจริงในแอปโดยไม่สร้างกิจกรรมซ้ำซ้อน:
1. **Knowledge Summary:** §20 Key Takeaways
2. **Active Recall Questions:** §18 + ปุ่มเพิ่มเข้า Spaced Repetition Review เดิม
3. **Understanding Assessment:** แบบประเมินใน `assessments/*.json` (แยก objective auto-check vs. self-assessed)
4. **Practical Exercises & Real-world Application:** §13–§15 + ปุ่มส่งเข้า Training Ground / Exercise Submissions เดิม
5. **Reflection:** §19 + ปุ่มสร้าง Journal Entry ที่ผูก `lessonId` อัตโนมัติ
6. **Related Lessons & Recommended Next Lesson:** ดึงจาก `relationships/*.json` (`complementary_lesson`, `advanced_continuation`, `practical_application`) และกฎใน [recommendation-rules.md](recommendation-rules.md)

---

## 2. Enrichment Batch Index

| Batch File | Covered Lessons | Focus of Proposals | Review Status |
|---|---:|---|---|
| [enrichment/batch-01-pilot.md](enrichment/batch-01-pilot.md) | 20 | 7 บท Tier B Core Foundation (**ดำเนินการยกระดับเป็น `v1.2` Tier A ครบแล้ว**) + 13 บท Tier A Flagship (Before/After overlays) | `core_7_applied_v1.2` |
| [enrichment/batch-02-wisdom.md](enrichment/batch-02-wisdom.md) | 41 | ครบ 41 บทที่เหลือของศาสตร์ `wisdom` (รวม Pilot = 43/43): เสนอปรับ `estimatedMinutes` ของ L4/L6, ตารางโยนิโสมนสิการ 10 วิธี, กล่องขอบเขตคลินิก CBT, โครงร่าง L6 Capstone และลิงก์ §16 | `proposal_pending_human_review` |
| [enrichment/batch-03-foundation-extended.md](enrichment/batch-03-foundation-extended.md) | 30 | สรุปการยกระดับ 7 บท Core Foundation (`v1.2` สำเร็จ 14/14 Tier A) + สถานะ 8 บท Tier A และข้อเสนอเสริม 5 บท Tier B `thinking` ของ Extended Foundation | `core_done_ext_proposal` |
| `enrichment/batch-04..15.md` | 362 | **PAUSED** ตามคำสั่ง Scope Adjustment (Foundation First) — คงคิวไว้หลัง Phase 1 Foundation พร้อมใช้งานจริง | `paused_foundation_first` |
