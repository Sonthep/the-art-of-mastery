/**
 * Six-phase Mastery Roadmap.
 *
 * Phase titles come from the project brief (docs/learning-architecture/briefs/OPUS_SOFTWARE_ARCHITECT.md §4). The
 * discipline → phase assignment below is a *provisional* direct name match from
 * that brief, used only until the curriculum handoff supplies phases per lesson
 * (paths.json steps[].phase). It is guidance, never a lock.
 */
import type { CompiledLearning } from "./contract";

export const PHASES = [
  { phase: 1, title: "Foundation", titleTh: "รากฐาน", purpose: "สร้างความพร้อมของผู้เรียน" },
  { phase: 2, title: "Cognitive Development", titleTh: "พัฒนาความสามารถทางปัญญา", purpose: "พัฒนาความสามารถทางปัญญา" },
  { phase: 3, title: "Practical Application", titleTh: "ประยุกต์ใช้จริง", purpose: "นำความรู้ไปใช้กับสถานการณ์จริง" },
  { phase: 4, title: "Human Understanding", titleTh: "เข้าใจมนุษย์", purpose: "เข้าใจมนุษย์และถ่ายทอดความคิด" },
  { phase: 5, title: "Human Influence", titleTh: "อิทธิพลต่อผู้คน", purpose: "ประยุกต์ความสามารถในบริบททางสังคม" },
  { phase: 6, title: "Integration & Augmentation", titleTh: "บูรณาการและเสริมศักยภาพ", purpose: "บูรณาการศาสตร์ต่าง ๆ เพื่อขยายศักยภาพ" },
] as const;

/** Brief §4, matched by discipline name. Provisional — see module comment. */
export const BRIEF_DISCIPLINE_PHASE: Record<string, number> = {
  wisdom: 1,
  learning: 1,
  "self-mastery": 1,
  thinking: 1,
  "problem-solving": 2,
  creativity: 2,
  strategy: 3,
  execution: 3,
  adaptation: 3,
  "understanding-people": 4,
  expression: 4,
  leadership: 5,
  "intelligence-augmentation": 6,
};

/** Phase for a lesson: from the handoff roadmap when present, else the provisional discipline mapping. */
export function lessonPhase(learning: Pick<CompiledLearning, "paths">, lessonId: string, disciplineId: string): { phase: number | null; source: "handoff" | "brief" | null } {
  for (const p of learning.paths)
    for (const s of p.steps) if (s.lessonId === lessonId && s.phase !== null) return { phase: s.phase, source: "handoff" };
  const b = BRIEF_DISCIPLINE_PHASE[disciplineId];
  return b ? { phase: b, source: "brief" } : { phase: null, source: null };
}
