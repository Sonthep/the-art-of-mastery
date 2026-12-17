# Lesson Dependency Mapping — Directed Dependency Graph

- **Machine-Readable Artifact:** [relationships/batch-01-pilot.json](relationships/batch-01-pilot.json) (`22` verified edges covering all 6 relationship types across the 20 Pilot lessons)
- **Separation of Graphs:** กราฟนี้คือ **Lesson Prerequisite & Pedagogical Dependency Graph** แยกออกจาก **Concept/Knowledge Graph** (`knowledge-nodes.json`, `knowledge-edges.json`) อย่างชัดเจน

---

## 1. Relationship Semantics & Direction Rules (Contract v1)

| Type | Direction (`source` → `target`) | Meaning & Strict Usage Rule | Pilot Count |
|---|---|---|---:|
| `required_prerequisite` | พื้นฐาน → เป้าหมาย | **ใช้เฉพาะกรณีจำเป็นจริงที่มีหลักฐานในเนื้อหา** — หากไม่มีความรู้นี้จะเข้าใจหรือฝึกบทเป้าหมายได้คลาดเคลื่อน; ต้อง `reviewed` และห้ามเกิด cycle | 2 |
| `recommended_prerequisite` | พื้นฐานแนะนำ → เป้าหมาย | ช่วยให้เรียนได้ลึกและเร็วขึ้น แต่ไม่จำเป็นต้องบังคับเรียนก่อนเสมอไป | 7 |
| `complementary_lesson` | บท A → บท B (deduped direction) | เหมาะกับการศึกษาควบคู่กัน (เช่น Active Recall + Deliberate Practice; Attention + Active Listening) | 2 |
| `advanced_continuation` | บทปัจจุบัน → บทต่อยอด | บทที่นำเครื่องมือจากบทปัจจุบันไปต่อยอดสู่บริบทที่ซับซ้อนหรือเฉพาะทางยิ่งขึ้น | 1 |
| `cross_disciplinary_connection` | บทศาสตร์ A → บทศาสตร์ B | เชื่อมโยงหลักการหรือกรอบคิดระหว่างต่างศาสตร์ที่มีหลักฐานอ้างอิงตรงในเนื้อหา | 7 |
| `practical_application` | บทหลักการ → บทประยุกต์ | แปลงหลักการเชิงทฤษฎีเป็นเครื่องมือหรือแผนลงมือปฏิบัติจริง | 3 |

---

## 2. Anti-Overlinking & Cycle-Prevention Policy

1. **No Similarity-Only Edges:** ห้ามเชื่อมเส้นเพียงเพราะชื่อบทเรียนหรือคำสำคัญคล้ายกัน ทุกเส้นต้องอ้างอิง section จริง (`§1`, `§2`, `§5`, `§15`, `§16`, frontmatter) ใน `evidence[]`
2. **Minimal Required Prerequisites:** หลีกเลี่ยงการสร้าง `required_prerequisite` เกินจำเป็น ในชุด Pilot 20 บท มี `required_prerequisite` เพียง **2 เส้น** ที่ยืนยันได้ชัดเจนจากเนื้อหาและ frontmatter เดิม:
   - `what-is-critical-thinking` → `evaluating-claims-and-evidence`
   - `what-is-critical-thinking` → `verifying-ai-outputs`
3. **Cycle Verification:** ตรวจ Directed Acyclic Graph (DAG) บนเซตของ `required_prerequisite` ทุกครั้งหลังเพิ่ม batch (ชุด Pilot: **0 cycles**, **0 self-loops**, **0 duplicates**, **0 dangling refs**) หากพบ cycle ใน batch อนาคต ต้องทบทวนความหมายทางวิชาการและลดเส้นที่ไม่ใช่ hard requirement เป็น `complementary_lesson` หรือ `cross_disciplinary_connection` แทนการลบแบบสุ่ม
4. **No Hard Deadlock:** แม้เส้น `required_prerequisite` จะใช้แจ้งเตือนสถานะ `foundation_needed` แต่ผู้เรียนยังสามารถผ่าน Diagnostic Assessment หรือเลือกเรียนต่อโดยสมัครใจได้เสมอ

---

## 3. Existing Author-Authored Cross-Disciplinary Topic Refs (Verified from `discipline.yaml`)

นอกเหนือจาก 22 เส้นในชุด Pilot ระบบเดิมมี `ref` ระดับ module ใน `discipline.yaml` จำนวน **12 จุด** ที่จะใช้เป็นหลักฐานตั้งต้นในการขยาย `relationships/batch-02..15.json`:

1. `wisdom.practical-wisdom` ← `thinking.cognitive-biases`
2. `problem-solving.evaluation` ← `thinking.systems-thinking`
3. `execution.measurement` ← `adaptation.continuous-improvement`
4. `understanding-people.psychology` ← `learning.cognitive-psychology`
5. `expression.raw-material` ← `understanding-people.human-nature`
6. `expression.raw-material` ← `creativity.imagination`
7. `expression.raw-material` ← `creativity.concept-development`
8. `leadership.teams` ← `understanding-people.trust`
9. `leadership.influence` ← `strategy.negotiation-strategy`
10. `intelligence-augmentation.questions` ← `problem-solving.problem-formulation`
11. `intelligence-augmentation.workflows` ← `execution.automation`
12. `intelligence-augmentation.workflows` ← `learning.knowledge-management`
