/**
 * Runtime access to the compiled learning graph (generated at build time by
 * scripts/build-content.ts from docs/learning-architecture/curriculum).
 */
import learningData from "@/generated/learning.js";
import { isReadable, registry } from "@/lib/content/registry";
import type { LearningCore } from "./split";
import { buildLessonGraph, type GraphLesson, type LessonGraph } from "./graph";

/** Small runtime core; assessments, full lesson metadata and the knowledge graph are static assets (lib/server/learning.ts). */
export const learning: LearningCore = learningData;

let graph: LessonGraph | null = null;

export function getLessonGraph(): LessonGraph {
  if (!graph) {
    const lessons: Record<string, GraphLesson> = {};
    for (const l of Object.values(registry.lessons))
      lessons[l.id] = {
        id: l.id,
        disciplineId: l.disciplineId,
        prerequisites: l.prerequisites,
        relatedLessons: l.relatedLessons,
        level: l.level,
        estimatedMinutes: learning.lessonIndex[l.id]?.estimatedStudyMinutes ?? l.estimatedMinutes,
        order: l.order,
        readable: isReadable(l),
      };
    graph = buildLessonGraph(lessons, learning);
  }
  return graph;
}

/** Assessment keys and kinds for a lesson, from the bundled index (no asset fetch). */
export function lessonAssessmentIndex(lessonId: string): { key: string; kind: string }[] {
  return Object.entries(learning.assessmentIndex)
    .filter(([, v]) => v.lessonId === lessonId)
    .map(([key, v]) => ({ key, kind: v.kind }));
}

/** Active learning paths: curriculum-handoff paths when delivered, else the existing content paths. */
export function availablePaths(): { key: string; title: string; description: string; kind: string; source: "handoff" | "content"; steps: { lessonId: string; phase: number | null; reason: string }[] }[] {
  const fromHandoff = learning.paths.map((p) => ({
    key: p.pathKey,
    title: p.title,
    description: p.description,
    kind: p.kind,
    source: "handoff" as const,
    steps: [...p.steps].sort((a, b) => a.order - b.order).map((s) => ({ lessonId: s.lessonId, phase: s.phase, reason: s.reason })),
  }));
  const fromContent = registry.paths.map((p) => ({
    key: p.id,
    title: p.titleTh,
    description: p.description,
    kind: "content",
    source: "content" as const,
    steps: p.steps.map((s) => ({ lessonId: s.lessonId, phase: null, reason: s.note ?? "" })),
  }));
  const keys = new Set(fromHandoff.map((p) => p.key));
  return [...fromHandoff, ...fromContent.filter((p) => !keys.has(p.key))];
}

export const LEARNING_STATUS_LABEL: Record<LearningCore["status"], string> = {
  unavailable: "ยังไม่ได้รับข้อมูลหลักสูตรเชิงโครงสร้าง (รอ curriculum handoff)",
  pilot: "ข้อมูลหลักสูตรชุดนำร่อง (pilot) — ครอบคลุมบางบทเท่านั้น",
  partial: "ข้อมูลหลักสูตรบางส่วน — ยังตรวจไม่ครบทุกบท",
  complete: "ข้อมูลหลักสูตรครบตามขอบเขตที่ตรวจได้",
};
