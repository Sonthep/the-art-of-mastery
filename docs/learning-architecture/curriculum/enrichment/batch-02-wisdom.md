# Lesson Enrichment Proposals — Batch 02 (`wisdom`, Remaining 41 Lessons)

- **Status:** `proposal_pending_human_review` (**DO NOT** auto-apply or overwrite `content/disciplines/wisdom/lessons/*.md`)
- **Coverage:** 41 บทเรียนที่เหลือของศาสตร์ `wisdom` (รวมกับ 2 บทใน `batch-01-pilot` = ครบ 43/43 บทของ `wisdom`)
- **Preservation Rule:** คงหัวข้อเดิมทั้ง 22 หัวข้อ (`§1`–`§22`) และกรอบ Epistemic Discipline (`[!PHILOSOPHY]`, `[!TEACHING]`, `[!THEORY]`, `[!FRAMEWORK]`) ครบ 100% ทุกข้อเสนอเป็นแบบ **additive** เท่านั้น

---

## 1. Cross-Cutting Findings Across All 41 Tier B `wisdom` Lessons

จากการตรวจทุกไฟล์จริงใน `content/disciplines/wisdom/lessons/*.md` (41 บทนอก Pilot) พบช่องว่างเชิงระบบ 4 ข้อที่เหมือนกัน:

1. **Missing Frontmatter Graph Links (`41/41` lessons):**
   - `prerequisites: []`, `relatedLessons: []`, `relatedConcepts: []`, `relatedDisciplines: []` ว่างทั้งหมด (เทียบกับ `yoniso-manasikara-wise-attention` ที่มีครบ)
   - **Additive Proposal (Placement: Frontmatter):** นำความสัมพันธ์ที่ผ่านการตรวจแล้วใน `relationships/batch-02-wisdom.json` และ `knowledge-nodes.json` ไปเติมแบบ non-destructive เมื่อเจ้าของหลักสูตรอนุมัติ
2. **Uniform Study Time Estimate (`41/41` lessons = `estimatedMinutes: 28`):**
   - บทระดับ L4 (7 บท) และบท Capstone ระดับ L6 (`writing-your-personal-philosophy`) ใช้ `estimatedMinutes: 28` เท่าบท L1 ทุกบท
   - **Additive Proposal (Placement: Frontmatter `estimatedMinutes`):** ปรับเวลาศึกษาแนะนำให้สะท้อนภาระทางปัญญาจริง (L3: 30–32 นาที, L4: 35–38 นาที, L6 Capstone: 45 นาที) ตามค่าที่สอบเทียบไว้ใน `lessons/batch-02-wisdom.json`
3. **Generic §16 Cross-Disciplinary Prompt (`41/41` lessons):**
   - §16 ใช้ประโยคคำถามเทมเพลตทั่วไป เช่น *"ถ้าต้องส่งต่องานจากข้อ 15 ให้คนอีกสายงานหนึ่ง..."* โดยไม่ระบุชื่อบทเรียนปลายทางจริงในระบบ
   - **Additive Proposal (Placement: Append bullet list after existing §16 paragraph):** เติมลิงก์บทเรียนที่เชื่อมโยงจริง 2–3 บทจาก `relationships/batch-02-wisdom.json` โดยคงคำถามชวนคิดเดิมไว้ครบ
4. **Compact Tier B Depth (`3,650–5,384` chars):**
   - §2, §5, §6, §11 มีโครงสร้างเปิดประเด็นและข้อสันนิษฐานที่คมอยู่แล้ว แต่สั้นเพียง 1–2 ประโยค ขาดตารางเปรียบเทียบกรอบคิดหรือตัวอย่างโต้แย้ง (counterexamples) โดยเฉพาะบทระดับ L4 และ L6

---

## 2. Targeted Additive Proposals by Module

### Module 1 — `wisdom.foundations` (Philosophy, Knowledge & Wisdom — 6 Lessons)

| Lesson ID | Source Ref | Placement | Additive Proposal & Rationale |
|---|---|---|---|
| `wisdom.philosophy.what-is-philosophy` | `content/disciplines/wisdom/lessons/what-is-philosophy.md` | §5 (append table), §16 (append links) | เพิ่มตารางแยก 3 ประเภทคำถาม (ข้อเท็จจริง / นิยาม / คุณค่า) พร้อมวิธีตรวจของแต่ละประเภท และลิงก์ไป `the-main-branches-of-philosophy`, `thinking.critical-thinking.what-is-critical-thinking` |
| `wisdom.philosophy.the-main-branches-of-philosophy` | `content/disciplines/wisdom/lessons/the-main-branches-of-philosophy.md` | §5 (append note), §16 (append links) | เพิ่มหมายเหตุสั้นถึง Aesthetics และ Political Philosophy ในแผนที่สาขาปรัชญา และลิงก์ไป `what-does-it-mean-to-know`, `why-ethics-matters`, `arguments-premises-and-conclusions` |
| `wisdom.philosophy.doing-philosophy-questions-arguments-and-thought-experiments` | `content/disciplines/wisdom/lessons/doing-philosophy-questions-arguments-and-thought-experiments.md` | §8 (append example), §16 (append links) | เพิ่มตัวอย่างการทดลองทางความคิดเทียบ 2 กรณี (เช่น Veil of Ignorance หรือ Ship of Theseus) เพื่อแสดงวิธีคุมตัวแปร และลิงก์ไป `thinking.logical-thinking.arguments-premises-and-conclusions` |
| `wisdom.knowledge-and-wisdom.data-information-knowledge-wisdom` | `content/disciplines/wisdom/lessons/data-information-knowledge-wisdom.md` | §12 (append limitation), §16 (append links) | เพิ่มข้อวิจารณ์ต่อโมเดลพีระมิด DIKW แบบเส้นตรง (ข้อมูลไม่ได้ไหลขึ้นเป็นปัญญาอัตโนมัติ) และลิงก์ไป `theoretical-wisdom-and-practical-wisdom` |
| `wisdom.knowledge-and-wisdom.theoretical-wisdom-and-practical-wisdom` | `content/disciplines/wisdom/lessons/theoretical-wisdom-and-practical-wisdom.md` | §5 (append table), §16 (append links) | เพิ่มตารางเทียบ `Sophia` vs. `Phronesis` (จุดมุ่งหมาย / ลักษณะหลักการ / ข้อผิดพลาดที่พบบ่อย) และลิงก์ไป `phronesis-aristotles-practical-wisdom` |
| `wisdom.knowledge-and-wisdom.psychological-research-on-wisdom` | `content/disciplines/wisdom/lessons/psychological-research-on-wisdom.md` | Frontmatter (`estimatedMinutes: 35`), §5 (append comparison), §16 | เพิ่มตารางเทียบกรอบวิจัยปัญญา (Berlin Wisdom Paradigm vs. Grossmann Wise Reasoning / State vs. Trait) และระบุความต่างของแบบสอบถามตนเองกับสถานการณ์จำลอง |

### Module 2 — `wisdom.epistemology` (Epistemology & Intellectual Humility — 5 Remaining Lessons)

| Lesson ID | Source Ref | Placement | Additive Proposal & Rationale |
|---|---|---|---|
| `wisdom.epistemology.what-does-it-mean-to-know` | `content/disciplines/wisdom/lessons/what-does-it-mean-to-know.md` | §5 (append terminology), §16 (append links) | เพิ่มคำศัพท์มาตรฐาน `Justified True Belief (JTB)` และชื่อกรณี `Gettier Problem (1963)` คู่กับกรณีนาฬิกาหยุดเดินที่มีอยู่แล้ว เพื่อเชื่อมสู่การค้นคว้าต่อ |
| `wisdom.epistemology.justification-evidence-and-belief` | `content/disciplines/wisdom/lessons/justification-evidence-and-belief.md` | §7 (append calibration scale), §16 (append links) | เพิ่มสเกลเทียบระดับความมั่นใจ (0–100% / ต่ำ–กลาง–สูง) คู่กับคุณภาพหลักฐาน และลิงก์ตรงไป `thinking.critical-thinking.evaluating-claims-and-evidence` และ `adaptation.updating-beliefs.updating-beliefs-with-evidence` |
| `wisdom.epistemology.sources-of-knowledge-perception-reason-testimony` | `content/disciplines/wisdom/lessons/sources-of-knowledge-perception-reason-testimony.md` | §5 (append matrix), §16 (append links) | เพิ่มตาราง 3 แหล่งความรู้ × จุดอ่อนเฉพาะ × วิธีตรวจไขว้ รวมถึงหมายเหตุเรื่อง AI output ในฐานะ testimony แบบใหม่เชื่อมไป `intelligence-augmentation.output-verification.verifying-ai-outputs` |
| `wisdom.epistemology.skepticism-and-its-limits` | `content/disciplines/wisdom/lessons/skepticism-and-its-limits.md` | Frontmatter (`estimatedMinutes: 35`), §5 (append spectrum), §16 | เพิ่มสเปกตรัมจาก Gullibility → Fallibilism/Constructive Skepticism → Radical Skepticism พร้อมเกณฑ์ตัดสินใจตามระดับความเสี่ยงที่ย้อนกลับไม่ได้ |
| `wisdom.intellectual-humility.practicing-intellectual-humility-in-disagreement` | `content/disciplines/wisdom/lessons/practicing-intellectual-humility-in-disagreement.md` | §7 (append protocol), §16 (append links) | เพิ่มคำศัพท์ `Steelmanning` และ `Crux` ในขั้นตอนสนทนา พร้อมลิงก์ไป `knowing-the-limits-of-your-knowledge` และ `understanding-people.active-listening.foundations-of-active-listening` |

### Module 3 — `wisdom.eastern-wisdom` (Buddhist Philosophy, Yoniso Manasikara, Conditionality, Human Suffering — 10 Remaining Lessons)

| Lesson ID | Source Ref | Placement | Additive Proposal & Rationale |
|---|---|---|---|
| `wisdom.buddhist-philosophy.the-four-noble-truths-as-a-problem-solving-structure` | `content/disciplines/wisdom/lessons/the-four-noble-truths-as-a-problem-solving-structure.md` | §5 (append mapping table), §16 | เพิ่มตารางเทียบ 4 ขั้น (ทุกข์–สมุทัย–นิโรธ–มรรค) กับขั้นตอนวินิจฉัยปัญหาสมัยใหม่พร้อมหมายเหตุขอบเขตทางปรัชญา และลิงก์ไป `problem-solving.problem-identification.what-is-a-problem` |
| `wisdom.buddhist-philosophy.the-three-characteristics-impermanence-suffering-non-self` | `content/disciplines/wisdom/lessons/the-three-characteristics-impermanence-suffering-non-self.md` | §11 (append misconception table), §16 | เพิ่มตารางแยกความเข้าใจผิด (เช่น อนิจจัง = ไม่ต้องวางแผน, อนัตตา = ไม่มีความรับผิดชอบ) กับความหมายเชิงเหตุปัจจัย |
| `wisdom.buddhist-philosophy.the-middle-way-in-practical-life` | `content/disciplines/wisdom/lessons/the-middle-way-in-practical-life.md` | §5 (append contrast), §16 | เพิ่มตัวอย่างเทียบ "การหารครึ่งแบบกลไก" กับ "ความพอดีเชิงพลวัตตามเป้าหมาย" และเชื่อมเทียบกับ Golden Mean ใน `phronesis-aristotles-practical-wisdom` |
| `wisdom.yoniso-manasikara.ten-methods-of-wise-reflection` | `content/disciplines/wisdom/lessons/ten-methods-of-wise-reflection.md` | Frontmatter (`prerequisites`), §5 (append full 10-method reference table), §16 | **Priority High:** เพิ่มตารางสรุปวิธีคิดทั้ง 10 วิธีครบชุดพร้อมคอลัมน์ "เหมาะกับปัญหาแบบใด" เพื่อให้ชื่อบทเรียนสอดคล้องกับเนื้อหาใน §5 อย่างครบถ้วน |
| `wisdom.yoniso-manasikara.applying-wise-attention-to-daily-decisions` | `content/disciplines/wisdom/lessons/applying-wise-attention-to-daily-decisions.md` | §7 (append pocket card), §16 | เพิ่มกรอบ Pocket Card คำถาม 3 ข้อ (ข้อเท็จจริง / แรงจูงใจ / ผลระยะยาว) และลิงก์ไป `self-mastery.emotional-regulation.understanding-emotions` |
| `wisdom.conditionality-and-causality.idappaccayata-things-arise-from-conditions` | `content/disciplines/wisdom/lessons/idappaccayata-things-arise-from-conditions.md` | §5 (append diagram), §16 | เพิ่มผังข้อความแสดงชุดเงื่อนไขร่วมที่ปรับได้เทียบกับปัจจัยที่ปรับไม่ได้ และลิงก์ไป `dependent-origination-as-a-model-of-experience`, `self-mastery.habit-formation.how-habits-form` |
| `wisdom.conditionality-and-causality.dependent-origination-as-a-model-of-experience` | `content/disciplines/wisdom/lessons/dependent-origination-as-a-model-of-experience.md` | §5 (append process flow), §16 | เพิ่มแผนภาพลำดับ `ผัสสะ → เวทนา → [จุดรู้ทัน/แทรกแซง] → ตัณหา → อุปาทาน → การกระทำ` เพื่อช่วยให้ผู้เรียนเห็นจุดคั่นชัดขึ้น |
| `wisdom.conditionality-and-causality.conditionality-and-modern-systems-thinking` | `content/disciplines/wisdom/lessons/conditionality-and-modern-systems-thinking.md` | Frontmatter (`estimatedMinutes: 35`), §5 (append comparison table), §16 | เพิ่มตารางเปรียบเทียบจุดร่วม (ความสัมพันธ์อิงอาศัย/ไม่เป็นเส้นตรง) และจุดต่าง (เป้าหมาย จริยะ วิธีวัด) ระหว่างอิทัปปัจจยตากับ Systems Thinking พร้อมลิงก์ไป `thinking.systems-thinking.stocks-flows-and-feedback-loops` |
| `wisdom.human-suffering.pain-and-suffering-an-important-distinction` | `content/disciplines/wisdom/lessons/pain-and-suffering-an-important-distinction.md` | §5 (append terminology), §16 | ระบุชื่ออุปมาลูกศรสองดอก (สัลลัตถสูตร / Sallatha Sutta) และลิงก์ไป `self-mastery.emotional-regulation.cognitive-reappraisal` |
| `wisdom.human-suffering.perspectives-on-suffering-across-traditions` | `content/disciplines/wisdom/lessons/perspectives-on-suffering-across-traditions.md` | §5 (append 3-column table), §16 | เพิ่มตารางเปรียบเทียบ 3 สำนัก (พุทธ / สโตอิก / จิตวิทยาสมัยใหม่) ในมิติ สมมติฐานสาเหตุ / วิธีปฏิบัติ / ข้อจำกัดของกรอบ |

### Module 4 — `wisdom.stoicism` (Stoicism — 4 Lessons)

| Lesson ID | Source Ref | Placement | Additive Proposal & Rationale |
|---|---|---|---|
| `wisdom.stoicism.the-dichotomy-of-control` | `content/disciplines/wisdom/lessons/the-dichotomy-of-control.md` | §5 (append nuance), §16 | เพิ่มหมายเหตุถึง Trichotomy of Control (คุมได้สมบูรณ์ / อิทธิพลได้บางส่วน / คุมไม่ได้) และลิงก์ไป `execution.goal-setting.outcome-performance-and-process-goals` |
| `wisdom.stoicism.the-four-stoic-virtues` | `content/disciplines/wisdom/lessons/the-four-stoic-virtues.md` | §5 (append 4-virtue matrix), §16 | เพิ่มตาราง 4 คุณธรรม × ความเสี่ยงเมื่อใช้แยกเดี่ยว × คำถามตรวจสมดุล และลิงก์ไป `leadership.ethical-leadership.integrity-and-ethical-leadership` |
| `wisdom.stoicism.stoic-practices-premeditation-view-from-above-evening-review` | `content/disciplines/wisdom/lessons/stoic-practices-premeditation-view-from-above-evening-review.md` | §7 (append daily cadence), §16 | เพิ่มตารางเชื่อม 3 แบบฝึกเข้ากับ Daily Planner และ Journal ในแอป พร้อมลิงก์ไป `execution.implementation-intentions.if-then-planning` |
| `wisdom.stoicism.stoicism-and-cognitive-behavioral-therapy` | `content/disciplines/wisdom/lessons/stoicism-and-cognitive-behavioral-therapy.md` | Frontmatter (`estimatedMinutes: 35`), §12 (append safety box), §16 | เพิ่มกล่องขอบเขตความปลอดภัยทางคลินิกให้เด่นชัด (ปรัชญาสโตอิกไม่ทดแทนการวินิจฉัยหรือบำบัดทางคลินิก) พร้อมลิงก์ไป `self-mastery.emotional-regulation.cognitive-reappraisal` |

### Module 5 — `wisdom.ethics` (Ethics, Moral Reasoning, Decision Ethics, Values & Principles — 9 Lessons)

| Lesson ID | Source Ref | Placement | Additive Proposal & Rationale |
|---|---|---|---|
| `wisdom.ethics.why-ethics-matters` | `content/disciplines/wisdom/lessons/why-ethics-matters.md` | §5 (append 2x2 grid), §16 | เพิ่มตาราง 2×2 (ถูกกฎหมาย/ผิดกฎหมาย × เหมาะสม/ไม่เหมาะสมทางจริยธรรม) พร้อมตัวอย่างกรณีจริง |
| `wisdom.ethics.consequentialism-deontology-and-virtue-ethics` | `content/disciplines/wisdom/lessons/consequentialism-deontology-and-virtue-ethics.md` | §5 (append comparison table), §16 | เพิ่มตารางเทียบ 3 กรอบ (คำถามหลัก / จุดแข็ง / จุดบอดเมื่อใช้ลำพัง) และลิงก์ไป `applied-ethics-working-through-real-cases` |
| `wisdom.ethics.applied-ethics-working-through-real-cases` | `content/disciplines/wisdom/lessons/applied-ethics-working-through-real-cases.md` | §7 (append stakeholder checklist), §16 | เพิ่มรายการตรวจผู้มีส่วนได้ส่วนเสียกลุ่มที่มักถูกมองข้าม (ผู้ใช้เปราะบาง ผู้ไม่มีเทคโนโลยี ผลกระทบรุ่นถัดไป) |
| `wisdom.moral-reasoning.moral-intuitions-and-moral-arguments` | `content/disciplines/wisdom/lessons/moral-intuitions-and-moral-arguments.md` | §5 (append term), §16 | เพิ่มคำอธิบายสั้นเรื่อง `Reflective Equilibrium` และลิงก์ไป `thinking.cognitive-biases.system-1-and-system-2` |
| `wisdom.moral-reasoning.resolving-moral-dilemmas` | `content/disciplines/wisdom/lessons/resolving-moral-dilemmas.md` | §7 (append 4-step flow), §16 | เพิ่มขั้นตอนตรวจ "False Binary → Third Option → Minimize Harm → Transparent Repair" และลิงก์ไป `strategy.opportunity-cost.opportunity-cost-and-trade-offs` |
| `wisdom.decision-ethics.ethical-checks-before-important-decisions` | `content/disciplines/wisdom/lessons/ethical-checks-before-important-decisions.md` | §15 (append template), §16 | เพิ่มเทมเพลต Pre-Decision Ethical Check 4 ข้อสำหรับแนบในเอกสารอนุมัติงาน และลิงก์ไป `leadership.ethical-leadership.integrity-and-ethical-leadership` |
| `wisdom.decision-ethics.ethics-under-uncertainty-and-conflicting-duties` | `content/disciplines/wisdom/lessons/ethics-under-uncertainty-and-conflicting-duties.md` | Frontmatter (`estimatedMinutes: 38`), §5 (append reversibility matrix), §16 | เพิ่มตารางชั่งความรุนแรงของความเสียหาย × ความสามารถย้อนกลับ (Reversible vs. Irreversible) และลิงก์ไป `strategy.decision-theory.decisions-under-deep-uncertainty` |
| `wisdom.values-and-principles.discovering-your-core-values` | `content/disciplines/wisdom/lessons/discovering-your-core-values.md` | §5 (append examples), §16 | เพิ่มตัวอย่างแยก Intrinsic vs. Instrumental values 3 คู่ และลิงก์ไป `turning-values-into-operating-principles` |
| `wisdom.values-and-principles.turning-values-into-operating-principles` | `content/disciplines/wisdom/lessons/turning-values-into-operating-principles.md` | Frontmatter (`prerequisites`), §7 (append template), §16 | เพิ่มเทมเพลต 4 ช่อง `Trigger / Action / Scoped Exception / External Reviewer` และลิงก์ไป `execution.implementation-intentions.if-then-planning` |

### Module 6 — `wisdom.practical-wisdom` (Practical Wisdom, Judgment, Meaning of Life — 7 Lessons)

| Lesson ID | Source Ref | Placement | Additive Proposal & Rationale |
|---|---|---|---|
| `wisdom.practical-wisdom.phronesis-aristotles-practical-wisdom` | `content/disciplines/wisdom/lessons/phronesis-aristotles-practical-wisdom.md` | §5 (append contrast), §16 | เพิ่มการเทียบ `Phronesis` (ปัญญาเชิงปฏิบัติ) กับ `Techne` (ทักษะเทคนิค) และ `Deinotes` (ไหวพริบที่ไร้จุดหมายดี) พร้อมลิงก์ไป `expression.kairos.timing-and-the-rhetorical-moment` |
| `wisdom.practical-wisdom.rules-context-and-good-judgment` | `content/disciplines/wisdom/lessons/rules-context-and-good-judgment.md` | §7 (append exception rubric), §16 | เพิ่มเกณฑ์ขอยกเว้นกฎอย่างโปร่งใส 4 ข้อ (เจตนารมณ์กฎ / เหตุจำเป็นเฉพาะกรณี / บันทึกเปิดเผย / ผลต่อบรรทัดฐานรวม) |
| `wisdom.judgment.anatomy-of-a-good-judgment` | `content/disciplines/wisdom/lessons/anatomy-of-a-good-judgment.md` | §5 (append 2x2 matrix), §16 | เพิ่มตาราง 2×2 (กระบวนการดี/แย่ × ผลลัพธ์ดี/แย่) เพื่ออธิบาย Outcome Bias / Resulting ให้เห็นภาพชัด |
| `wisdom.judgment.judgment-under-noise-and-bias` | `content/disciplines/wisdom/lessons/judgment-under-noise-and-bias.md` | Frontmatter (`estimatedMinutes: 38`), §5 (append visual analogy), §16 | เพิ่มภาพจำลองเป้าธนู (Bias vs. Noise) และเช็กลิสต์ Decision Hygiene 4 ข้อ พร้อมลิงก์ตรงไป `thinking.cognitive-biases.system-1-and-system-2` ตาม module ref ของ `wisdom/discipline.yaml` |
| `wisdom.meaning-of-life.philosophical-approaches-to-meaning` | `content/disciplines/wisdom/lessons/philosophical-approaches-to-meaning.md` | §5 (append brief comparative note), §16 | เพิ่มกล่องสรุปย่อเทียบมุมมอง Eudaimonia (Aristotle), Existentialist construction และ Frankl's self-transcendence โดยคงความกระชับ |
| `wisdom.meaning-of-life.meaning-purpose-and-well-being-what-research-suggests` | `content/disciplines/wisdom/lessons/meaning-purpose-and-well-being-what-research-suggests.md` | Frontmatter (`estimatedMinutes: 35`), §5 (append distinction), §16 | เพิ่มตารางแยก Hedonic vs. Eudaimonic well-being และ 3 มิติของความหมาย (Coherence / Purpose / Significance) พร้อมลิงก์ไป `thinking.causal-reasoning.correlation-is-not-causation` |
| `wisdom.meaning-of-life.writing-your-personal-philosophy` | `content/disciplines/wisdom/lessons/writing-your-personal-philosophy.md` | Frontmatter (`estimatedMinutes: 45`, `prerequisites`), §15 (append 1-page blueprint), §16 | **Priority High (L6 Capstone):** เพิ่มโครงร่างเอกสารปรัชญาชีวิต 1 หน้าฉบับตัวอย่างพร้อมคำแนะนำบันทึกเข้า Portfolio และกำหนดรอบทบทวนรายไตรมาส/รายปี |
