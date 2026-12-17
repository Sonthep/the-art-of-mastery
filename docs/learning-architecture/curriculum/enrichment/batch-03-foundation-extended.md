# Lesson Enrichment Status & Proposals — Phase 1 Foundation (`batch-03-foundation-extended`)

- **Scope:** Phase 1: Foundations of Mastery (30 บทเรียน = 14 Core + 16 Extended)
- **Date:** `2026-12-18`

---

## Part 1 — COMPLETED Content Upgrades (Core Foundation 7/7 Tier B → Tier A `v1.2`)

ตามคำสั่ง Scope Adjustment (Foundation First) ได้ยกระดับเนื้อหาจริงของบทเรียน Core Foundation ระดับ Tier B ทั้ง 7 บทเป็นระดับ Flagship (`contentVersion: "1.2"`) พร้อมรักษาโครงสร้าง 22 หัวข้อ เดิมทุก ID กรณีฝึกประจำโมดูล และผ่าน `npx tsx scripts/build-content.ts --check` (0 errors) ทำให้ **Core Foundation ทั้ง 14/14 บทเป็น Tier A พร้อมเรียนจริงทันที**:

| Core # | Lesson ID | File Path | Key Upgrades Applied (`v1.2`) |
|---:|---|---|---|
| #1 | `learning.learning-science.what-learning-science-tells-us` | `content/disciplines/learning/lessons/what-learning-science-tells-us.md` | ตาราง Performance vs. Learning, ตารางวินิจฉัย Retention vs. Transfer Gap, 3 ตัวอย่างจริง, 3 ความเข้าใจผิด, 6 บัตรทบทวน, `relatedLessons`/`relatedConcepts`, 3 references (`roediger-karpicke-2006`, `brown-roediger-mcdaniel-2014-make-it-stick`, `dunlosky-2013-effective-techniques`) |
| #5 | `learning.spaced-repetition.the-spacing-effect` | `content/disciplines/learning/lessons/the-spacing-effect.md` | ตาราง Massed vs. Spaced Practice, กลไก Study-Phase Retrieval / Contextual Variability / Consolidation, 6 บัตรทบทวน, แก้ลิงก์ §16 ให้เริ่มจากระดับ L1 ก่อนชี้ L4 (`counterfactuals-and-causal-inference`) |
| #7 | `wisdom.intellectual-humility.knowing-the-limits-of-your-knowledge` | `content/disciplines/wisdom/lessons/knowing-the-limits-of-your-knowledge.md` | ตาราง Known Knowns / Known Unknowns / Unknown Unknowns, ตารางเทียบ Overconfidence vs. Intellectual Humility vs. Diffidence, 6 บัตรทบทวน, `relatedLessons`/`relatedConcepts` ครบ 5 ลิงก์, 3 references |
| #8 | `thinking.logical-thinking.arguments-premises-and-conclusions` | `content/disciplines/thinking/lessons/arguments-premises-and-conclusions.md` | ตารางคำชี้บอกข้ออ้าง/ข้อสรุป, ตารางแยก Argument vs. Explanation, สองแกนตรวจความจริง vs. ความเชื่อมโยง, 6 บัตรทบทวน, 3 references (`reason-logic`, `dewey-1910-how-we-think`, `study-art-arg`) |
| #10 | `thinking.cognitive-biases.system-1-and-system-2` | `content/disciplines/thinking/lessons/system-1-and-system-2.md` | ตาราง System 1 vs. System 2, กล่อง `[!NOTE]` ย้ำ functional metaphor ไม่ใช่กายวิภาคสมอง, WYSIATI & Lazy Controller, 6 บัตรทบทวน, 2 references (`reason-bias`, `kahneman-2011-thinking-fast-slow`) |
| #13 | `learning.deliberate-practice.what-deliberate-practice-is-and-is-not` | `content/disciplines/learning/lessons/what-deliberate-practice-is-and-is-not.md` | ตาราง Naive vs. Purposeful vs. Deliberate Practice, 4 องค์ประกอบ, ความเข้าใจผิดกฎ 10,000 ชั่วโมง, 6 บัตรทบทวน, `relatedLessons`/`relatedConcepts` |
| #14 | `thinking.systems-thinking.stocks-flows-and-feedback-loops` | `content/disciplines/thinking/lessons/stocks-flows-and-feedback-loops.md` | ตาราง Stocks/Flows/Feedback, อธิบาย Reinforcing vs. Balancing Loops + Delay, 3 ตัวอย่างจริง (ถังน้ำ หนี้นอน Review), 6 บัตรทบทวน, 2 references |

> **สำคัญสำหรับ Claude Opus / ผู้ดูแลระบบ:** เมื่อพร้อม integrate กรุณารัน `npm run content:build` เพื่อคอมไพล์เนื้อหา v1.2 ทั้ง 7 ไฟล์นี้ลง `generated/` และ `public/_content/lessons/`

---

## Part 2 — Extended Foundation Content Audit & Targeted Proposals (16 Lessons)

### A. Already Tier A Flagship Study-Ready (8 / 16 Lessons — No Body Rewrite Needed)
1. `learning.cognitive-load.cognitive-load-theory` (11,830 body chars)
2. `learning.feedback-loops.fast-specific-actionable-feedback` (11,856 body chars)
3. `learning.knowledge-transfer.near-and-far-transfer` (11,525 body chars)
4. `thinking.critical-thinking.evaluating-claims-and-evidence` (12,106 body chars)
5. `self-mastery.discipline.discipline-as-systems-not-willpower` (16,000 body chars)
6. `self-mastery.motivation.intrinsic-and-extrinsic-motivation` (16,024 body chars)
7. `self-mastery.emotional-regulation.cognitive-reappraisal` (17,348 body chars)
8. `execution.goal-setting.goal-setting-theory` (12,198 body chars)

*(ข้อเสนอเฉพาะ metadata: เติม `relatedConcepts` และ `prerequisites` แบบแนะนำผ่าน overlay `relationships/batch-03-foundation-extended.json`)*

### B. Remaining Tier B Compact Lessons in Extended Foundation (8 / 16 Lessons — Ready for Next Optional Upgrade)
- **3 บทใน `wisdom`:** ดูข้อเสนอรายบทใน [enrichment/batch-02-wisdom.md](batch-02-wisdom.md) (`what-is-philosophy`, `justification-evidence-and-belief`, `idappaccayata-things-arise-from-conditions`)
- **5 บทใน `thinking`:**

| Ext # | Lesson ID | Source Ref | Placement | Additive Proposal & Rationale |
|---:|---|---|---|---|
| #4 | `thinking.metacognition.thinking-about-thinking` | `content/disciplines/thinking/lessons/thinking-about-thinking.md` | §2/§5, §11, Frontmatter | เพิ่มตารางแยก Metacognitive Knowledge / Monitoring / Regulation, เชื่อม Illusion of Competence และเติม `relatedConcepts: [metacognition, calibration]` |
| #9 | `thinking.logical-thinking.deduction-induction-and-abduction` | `content/disciplines/thinking/lessons/deduction-induction-and-abduction.md` | §2/§5, §9, Frontmatter | เพิ่มตารางเปรียบเทียบโครงสร้าง ระดับความแน่นอน และตัวอย่างคู่ขนานของ นิรนัย / อุปนัย / อับดักชัน |
| #10 | `thinking.cognitive-biases.confirmation-bias` | `content/disciplines/thinking/lessons/confirmation-bias.md` | §5, §9, Frontmatter | เพิ่ม 3 ช่องทางของอคติ (Selective Search / Interpretation / Recall), ตัวอย่าง Wason 2-4-6 และเติม `relatedConcepts: [confirmation-bias, cognitive-bias]` |
| #11 | `thinking.first-principles.reasoning-from-first-principles` | `content/disciplines/thinking/lessons/reasoning-from-first-principles.md` | §2/§5, §11 | เพิ่มตารางเทียบ Reasoning by Analogy vs. First Principles และกรณีตัวอย่างความเสี่ยงของการรื้อทิ้งความรู้สะสม |
| #12 | `thinking.mental-models.what-are-mental-models` | `content/disciplines/thinking/lessons/what-are-mental-models.md` | §5, §9, Frontmatter | เพิ่มหลัก "Map is not the Territory" ตัวอย่างโมเดลคู่เทียบ และเติม `relatedConcepts: [model-map-territory, systems-thinking]` |
