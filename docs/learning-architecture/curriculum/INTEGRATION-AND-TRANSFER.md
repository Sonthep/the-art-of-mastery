# Integration, Transfer of Learning & 10-Step Learning Feedback Loop

- **Machine-Readable Artifact:** [integration-exercises.json](integration-exercises.json) (`7` cross-disciplinary integration exercises & real-world projects)
- **Existing System Mapping:** เชื่อมต่อตรงกับ **Training Ground** (`training_sessions`, `exercise_submissions`), **Review** (`review_cards`, `review_history`), **Daily Planner** (`training_plans`, `training_plan_items`), **Journal** (`journal_entries`) และ **Portfolio** (`portfolio_items`, `portfolio_versions`) โดยไม่สร้างกิจกรรมซ้ำซ้อน

---

## 1. Cross-Disciplinary Integration Matrix (All 6 Brief Pairs + Phase 6 Augmentation)

| Cross-Disciplinary Pair | Exercise Key (`integration-exercises.json`) | Primary App Destinations | Target Mastery Level |
|---|---|---|---|
| **Learning + Self-Mastery** | `int.learning-self-mastery.sustainable-retrieval-system` | Review + Training Ground + Journal (`training`) | Lv. 4–5 |
| **Wisdom + Critical Thinking** | `int.wisdom-critical-thinking.examined-claim-audit` | Journal (`decision` / `philosophy`) + Portfolio (`essay`) | Lv. 4–5 |
| **Systems Thinking + Strategy** | `int.systems-strategy.bottleneck-and-tradeoff-plan` | Portfolio (`strategic_plan`) + Mastery Evidence | Lv. 4–5 |
| **Psychology + Rhetoric** | `int.psychology-rhetoric.audience-first-persuasion` | Journal + Portfolio (`speech` / `essay` v1→v2) | Lv. 4–5 |
| **Creativity + Problem Solving** | `int.creativity-problem-solving.diverge-before-converge` | Portfolio (`problem_report`) + Training Ground | Lv. 4–5 |
| **Self-Mastery + Execution** | `int.self-mastery-execution.emotion-proof-if-then-system` | Daily Planner + Journal (`emotional` / `daily_reflection`) | Lv. 4–5 |
| **Intelligence Augmentation + Critical Thinking + Wisdom** | `int.ai-verification-workflow.risk-tiered-research-brief` | Portfolio (`research_note`) + References | Lv. 5–6 |

---

## 2. Assessment Criteria for Cross-Disciplinary Transfer

ทุก Integration Exercise ต้องผ่านเกณฑ์ 4 มิติ (ไม่ใช่แค่สรุปทฤษฎี):
1. **Multi-Discipline Fidelity:** ใช้หลักการจากทุกศาสตร์ที่กำหนดอย่างถูกต้องโดยไม่บิดเบือนนิยามเดิม
2. **Real-Context Artifact:** เกิดชิ้นงานหรือบันทึกการลงมือทำจริง (ไม่ใช้ตัวอย่างสมมติลอย ๆ หากเป็นงานระดับ Lv.4–5)
3. **Trade-off & Limitation Awareness:** ระบุเงื่อนไขข้อจำกัด จุดที่ยังขาดข้อมูล หรือสิ่งที่ปรับแก้หลังทดลองจริง
4. **Honest Evidence Labeling:** ชิ้นงานที่ผู้เรียนประเมินตนเองติดสถานะ `self_assessed`; จะยกระดับเป็น `verified` ได้ต่อเมื่อผ่านการตรวจเทียบตามเกณฑ์ที่ตรวจสอบได้หรือมี external feedback บันทึกไว้

---

## 3. The 10-Step Continuous Learning Feedback Loop

ออกแบบวงจรการเรียนรู้ตลอดชีวิตโดยเชื่อมต่อเข้ากับโมดูลเดิมของแอปโดยตรง:

| Step | Stage | Action & Real Data Artifact | Connected App Module |
|---:|---|---|---|
| **1** | **Assess** | ตรวจความพร้อม (`readiness`) และทำ Diagnostic Assessment ก่อนเริ่ม | Lesson Before Learning / `assessments/*.json` |
| **2** | **Prepare** | เติมบทพื้นฐานที่ขาด (`foundation_needed`) หากยังไม่ผ่าน Diagnostic | `relationships/*.json` + Recommendation Engine |
| **3** | **Learn** | ศึกษาเนื้อหา 22 หัวข้อ พร้อมไฮไลต์และโน้ตส่วนตัว | Lesson Reader (`/lessons/[id]`, `notes`, `highlights`) |
| **4** | **Recall** | ดึงความรู้จากความจำแบบเว้นระยะ (1, 3, 7, 14, 30, 60, 90, 180 วัน) | Review (`/review`, `review_cards`, `review_history`) |
| **5** | **Practice** | ฝึกแบบเจาะจุดอ่อนใน Training Ground และบันทึกเวลาฝึกจริง | Training Ground (`/training`, `training_sessions`, `exercise_submissions`) |
| **6** | **Apply** | นำความรู้ไปใช้ในสถานการณ์จริงและสร้างชิ้นงานที่มีเวอร์ชัน | Portfolio (`/portfolio`, `portfolio_items`, `portfolio_versions`) |
| **7** | **Reflect** | สะท้อนผล ปฏิกิริยาอารมณ์ และความผิดพลาดที่เกิดขึ้นจริง | Journal (`/journal`, `journal_entries`) |
| **8** | **Evaluate** | ประเมินระดับความเชี่ยวชาญ (0–6) โดยแนบหลักฐานปฏิบัติจริง | Mastery Progress (`/progress/mastery`, `mastery_assessments`, `mastery_evidence`) |
| **9** | **Integrate** | ทำ Integration Exercise เชื่อมโยง ≥2 ศาสตร์และสำรวจ Knowledge Graph | Knowledge Map (`/map`) + `integration-exercises.json` |
| **10** | **Adapt** | นำผลประเมิน จุดอ่อน การ์ดที่ลืมซ้ำ และเวลาที่มีมาปรับแผนวัน/สัปดาห์ถัดไป | Daily Planner (`/planner`) + Deterministic Recommendations |

> **Anti-Duplication Rule:** ไม่สร้างระบบแฟลชการ์ด บันทึก หรือตัวจับเวลาซ้ำซ้อน — ทุกขั้นในวงจร 10 ขั้น reuse ตารางและหน้าจอที่มีอยู่แล้วในแอปทั้งหมด
