/** Shared domain vocabularies. Labels are bilingual (Thai primary, English for research). */

export const LEVELS = [
  { value: 1, key: "foundation", label: "Foundation", labelTh: "พื้นฐาน" },
  { value: 2, key: "principles", label: "Principles", labelTh: "หลักการ" },
  { value: 3, key: "application", label: "Application", labelTh: "ประยุกต์ใช้" },
  { value: 4, key: "advanced", label: "Advanced", labelTh: "ขั้นสูง" },
  { value: 5, key: "mastery", label: "Mastery", labelTh: "เชี่ยวชาญ" },
  { value: 6, key: "integration", label: "Integration", labelTh: "บูรณาการ" },
] as const;
export type LevelValue = (typeof LEVELS)[number]["value"];

export function levelLabel(value: number): string {
  const l = LEVELS.find((x) => x.value === value);
  return l ? `${l.labelTh} · ${l.label}` : `Level ${value}`;
}

export const PUBLICATION_STATUSES = ["planned", "draft", "in_review", "published", "needs_revision", "archived"] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];
export const PUBLICATION_STATUS_LABELS: Record<PublicationStatus, string> = {
  planned: "Planned · วางแผน",
  draft: "Draft · ร่าง",
  in_review: "In Review · ตรวจทาน",
  published: "Published · เผยแพร่",
  needs_revision: "Needs Revision · ต้องแก้ไข",
  archived: "Archived · เก็บถาวร",
};

export const TRAINING_TYPES = [
  { key: "theory", label: "Theory", labelTh: "ทฤษฎี" },
  { key: "analysis", label: "Analysis", labelTh: "วิเคราะห์" },
  { key: "drill", label: "Drill", labelTh: "ฝึกซ้ำ" },
  { key: "practice", label: "Practice", labelTh: "ฝึกปฏิบัติ" },
  { key: "challenge", label: "Challenge", labelTh: "โจทย์ท้าทาย" },
  { key: "case_study", label: "Case Study", labelTh: "กรณีศึกษา" },
  { key: "simulation", label: "Simulation Scenario", labelTh: "สถานการณ์จำลอง" },
  { key: "project", label: "Project", labelTh: "โครงงาน" },
  { key: "reflection", label: "Reflection", labelTh: "สะท้อนคิด" },
  { key: "self_assessment", label: "Self-Assessment", labelTh: "ประเมินตนเอง" },
] as const;
export type TrainingType = (typeof TRAINING_TYPES)[number]["key"];
export const TRAINING_TYPE_KEYS = TRAINING_TYPES.map((t) => t.key) as [TrainingType, ...TrainingType[]];
export function trainingTypeLabel(key: string): string {
  const t = TRAINING_TYPES.find((x) => x.key === key);
  return t ? `${t.labelTh} · ${t.label}` : key;
}

export const DEFAULT_TRAINING_TEMPLATE: { category: TrainingType; minutes: number }[] = [
  { category: "theory", minutes: 15 },
  { category: "analysis", minutes: 10 },
  { category: "practice", minutes: 25 },
  { category: "reflection", minutes: 10 },
];

export const DEFAULT_REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60, 90, 180];

export const REVIEW_RATINGS = ["again", "hard", "good", "easy"] as const;
export type ReviewRating = (typeof REVIEW_RATINGS)[number];

export const MASTERY_LEVELS = [
  { level: 0, label: "Untrained", labelTh: "ยังไม่ได้ฝึก" },
  { level: 1, label: "Novice", labelTh: "มือใหม่" },
  { level: 2, label: "Apprentice", labelTh: "ผู้ฝึกหัด" },
  { level: 3, label: "Practitioner", labelTh: "ผู้ปฏิบัติ" },
  { level: 4, label: "Expert", labelTh: "ผู้เชี่ยวชาญ" },
  { level: 5, label: "Master", labelTh: "ปรมาจารย์" },
] as const;
export function masteryLabel(level: number): string {
  const m = MASTERY_LEVELS.find((x) => x.level === level);
  return m ? `Level ${m.level} — ${m.label} · ${m.labelTh}` : `Level ${level}`;
}

export const JOURNAL_TYPES = [
  { key: "daily_reflection", label: "Daily Reflection", labelTh: "สะท้อนคิดประจำวัน" },
  { key: "learning", label: "Learning Journal", labelTh: "บันทึกการเรียนรู้" },
  { key: "emotional", label: "Emotional Reflection", labelTh: "สะท้อนอารมณ์" },
  { key: "decision", label: "Decision Journal", labelTh: "บันทึกการตัดสินใจ" },
  { key: "creative", label: "Creative Journal", labelTh: "บันทึกสร้างสรรค์" },
  { key: "philosophy", label: "Philosophy Journal", labelTh: "บันทึกปรัชญา" },
  { key: "training", label: "Training Journal", labelTh: "บันทึกการฝึก" },
  { key: "mistake_analysis", label: "Mistake Analysis", labelTh: "วิเคราะห์ความผิดพลาด" },
  { key: "insight", label: "Personal Insight", labelTh: "การตระหนักรู้ส่วนตัว" },
] as const;
export const JOURNAL_TYPE_KEYS = JOURNAL_TYPES.map((t) => t.key) as [string, ...string[]];

export const PORTFOLIO_CATEGORIES = [
  { key: "song", label: "Songs", labelTh: "เพลง" },
  { key: "poem", label: "Poems", labelTh: "บทกวี" },
  { key: "speech", label: "Speeches", labelTh: "สุนทรพจน์" },
  { key: "essay", label: "Essays", labelTh: "เรียงความ" },
  { key: "strategic_plan", label: "Strategic Plans", labelTh: "แผนกลยุทธ์" },
  { key: "problem_report", label: "Problem-solving Reports", labelTh: "รายงานการแก้ปัญหา" },
  { key: "mental_model", label: "Mental Models", labelTh: "โมเดลความคิด" },
  { key: "research_note", label: "Research Notes", labelTh: "บันทึกการค้นคว้า" },
  { key: "framework", label: "Personal Frameworks", labelTh: "กรอบคิดส่วนตัว" },
  { key: "creative_project", label: "Creative Projects", labelTh: "โครงงานสร้างสรรค์" },
] as const;
export const PORTFOLIO_CATEGORY_KEYS = PORTFOLIO_CATEGORIES.map((t) => t.key) as [string, ...string[]];

export const KNOWLEDGE_CATEGORIES = [
  { key: "concept", label: "Concepts", labelTh: "แนวคิด" },
  { key: "principle", label: "Principles", labelTh: "หลักการ" },
  { key: "mental_model", label: "Mental Models", labelTh: "โมเดลความคิด" },
  { key: "philosophy", label: "Philosophies", labelTh: "ปรัชญา" },
  { key: "framework", label: "Frameworks", labelTh: "กรอบแนวคิด" },
  { key: "technique", label: "Techniques", labelTh: "เทคนิค" },
  { key: "theory", label: "Theories", labelTh: "ทฤษฎี" },
  { key: "case_study", label: "Case Studies", labelTh: "กรณีศึกษา" },
  { key: "book", label: "Books", labelTh: "หนังสือ" },
  { key: "research_paper", label: "Research Papers", labelTh: "งานวิจัย" },
  { key: "personal_insight", label: "Personal Insights", labelTh: "ข้อค้นพบส่วนตัว" },
] as const;
export const KNOWLEDGE_CATEGORY_KEYS = KNOWLEDGE_CATEGORIES.map((t) => t.key) as [string, ...string[]];

/** Epistemic status of a claim or concept — keeps evidence, theory, belief and synthesis distinct. */
export const EPISTEMIC_TYPES = [
  { key: "scientific_evidence", label: "Established scientific evidence", labelTh: "หลักฐานทางวิทยาศาสตร์" },
  { key: "academic_theory", label: "Academic theory", labelTh: "ทฤษฎีทางวิชาการ" },
  { key: "philosophical_concept", label: "Philosophical concept", labelTh: "แนวคิดทางปรัชญา" },
  { key: "religious_teaching", label: "Religious teaching", labelTh: "คำสอนทางศาสนา" },
  { key: "historical_interpretation", label: "Historical interpretation", labelTh: "การตีความทางประวัติศาสตร์" },
  { key: "practical_framework", label: "Practical framework", labelTh: "กรอบปฏิบัติ" },
  { key: "author_synthesis", label: "Author interpretation & synthesis", labelTh: "การตีความและสังเคราะห์ของผู้เขียน" },
] as const;
export const EPISTEMIC_TYPE_KEYS = EPISTEMIC_TYPES.map((t) => t.key) as [string, ...string[]];

export const REFERENCE_SOURCE_TYPES = [
  { key: "book", label: "Book" },
  { key: "paper", label: "Academic paper" },
  { key: "article", label: "Article" },
  { key: "primary_source", label: "Primary source" },
  { key: "philosophical_text", label: "Philosophical text" },
  { key: "video", label: "Video" },
  { key: "course", label: "Online course" },
  { key: "documentation", label: "Official documentation" },
] as const;
export const REFERENCE_SOURCE_TYPE_KEYS = REFERENCE_SOURCE_TYPES.map((t) => t.key) as [string, ...string[]];

export const VERIFICATION_STATUSES = ["verified", "unverified", "requires_verification"] as const;
export const VERIFICATION_LABELS: Record<(typeof VERIFICATION_STATUSES)[number], string> = {
  verified: "Verified · ตรวจสอบแล้ว",
  unverified: "Unverified · ยังไม่ตรวจสอบ",
  requires_verification: "Requires verification · ต้องตรวจสอบ",
};
export const READING_STATUSES = ["to_read", "reading", "finished", "reference_only"] as const;
export const READING_STATUS_LABELS: Record<(typeof READING_STATUSES)[number], string> = {
  to_read: "To read · จะอ่าน",
  reading: "Reading · กำลังอ่าน",
  finished: "Finished · อ่านจบ",
  reference_only: "Reference · ใช้อ้างอิง",
};

export const RELATION_TYPES = [
  { key: "related", label: "Related · เกี่ยวข้อง" },
  { key: "prerequisite", label: "Prerequisite · พื้นฐานก่อน" },
  { key: "supports", label: "Supports · สนับสนุน" },
  { key: "contrasts", label: "Contrasts · ขัดแย้ง/ตรงข้าม" },
  { key: "applies", label: "Applies · นำไปใช้" },
  { key: "part_of", label: "Part of · เป็นส่วนหนึ่ง" },
] as const;
export const RELATION_TYPE_KEYS = RELATION_TYPES.map((t) => t.key) as [string, ...string[]];
