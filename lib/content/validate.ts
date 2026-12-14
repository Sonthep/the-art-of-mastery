/**
 * Pure validation over a compiled registry. Used by the build script and tests.
 */
import type { Registry } from "./schema";

export interface ValidationIssue {
  level: "error" | "warning";
  code:
    | "duplicate-id"
    | "broken-lesson-ref"
    | "missing-prerequisite"
    | "circular-prerequisite"
    | "invalid-metadata"
    | "missing-references"
    | "invalid-publication-status"
    | "broken-reference"
    | "broken-concept-ref"
    | "broken-topic-ref"
    | "broken-discipline-ref"
    | "missing-sections";
  message: string;
  file?: string;
}

/** Core section headings every published lesson must contain (matched by English keyword). */
export const REQUIRED_PUBLISHED_SECTIONS = [
  "Overview",
  "Definition",
  "Learning Objectives",
  "Core Principles",
  "Examples",
  "Common Misconceptions",
  "Limitations",
  "Practical Exercises",
  "Active Recall",
  "Reflection",
  "Key Takeaways",
  "References",
];

export function findPrerequisiteCycles(lessons: Registry["lessons"]): string[][] {
  const cycles: string[][] = [];
  const state = new Map<string, 0 | 1 | 2>(); // 0 unvisited, 1 visiting, 2 done
  const stack: string[] = [];

  const visit = (id: string) => {
    state.set(id, 1);
    stack.push(id);
    for (const pre of lessons[id]?.prerequisites ?? []) {
      if (!lessons[pre]) continue;
      const s = state.get(pre) ?? 0;
      if (s === 1) {
        const start = stack.indexOf(pre);
        cycles.push([...stack.slice(start), pre]);
      } else if (s === 0) {
        visit(pre);
      }
    }
    stack.pop();
    state.set(id, 2);
  };

  for (const id of Object.keys(lessons)) {
    if ((state.get(id) ?? 0) === 0) visit(id);
  }
  return cycles;
}

export function validateRegistry(
  registry: Registry,
  extras: { headingsByLesson?: Record<string, string[]> } = {},
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const { lessons, topics, modules } = registry;
  const disciplineIds = new Set(registry.disciplines.map((d) => d.id));
  const conceptIds = new Set(registry.concepts.map((c) => c.id));
  const referenceIds = new Set(registry.references.map((r) => r.id));

  // Duplicate IDs across concept/reference/path collections (lessons/topics are keyed maps, checked at compile time).
  const seen = (arr: { id: string }[], label: string) => {
    const s = new Set<string>();
    for (const x of arr) {
      if (s.has(x.id)) issues.push({ level: "error", code: "duplicate-id", message: `Duplicate ${label} id "${x.id}"` });
      s.add(x.id);
    }
  };
  seen(registry.concepts, "concept");
  seen(registry.references, "reference");
  seen(registry.paths, "learning path");
  seen(registry.disciplines, "discipline");

  for (const lesson of Object.values(lessons)) {
    if (!disciplineIds.has(lesson.disciplineId))
      issues.push({ level: "error", code: "broken-discipline-ref", message: `${lesson.id}: unknown discipline ${lesson.disciplineId}` });
    if (!modules[lesson.moduleId])
      issues.push({ level: "error", code: "invalid-metadata", message: `${lesson.id}: unknown module ${lesson.moduleId}` });
    if (!topics[lesson.topicId])
      issues.push({ level: "error", code: "invalid-metadata", message: `${lesson.id}: unknown topic ${lesson.topicId}` });
    else if (topics[lesson.topicId]!.moduleId !== lesson.moduleId)
      issues.push({ level: "error", code: "invalid-metadata", message: `${lesson.id}: topic ${lesson.topicId} is not in module ${lesson.moduleId}` });

    for (const pre of lesson.prerequisites) {
      if (!lessons[pre]) issues.push({ level: "error", code: "missing-prerequisite", message: `${lesson.id}: prerequisite "${pre}" does not exist` });
      if (pre === lesson.id) issues.push({ level: "error", code: "circular-prerequisite", message: `${lesson.id}: lists itself as prerequisite` });
    }
    for (const rel of lesson.relatedLessons) {
      if (!lessons[rel]) issues.push({ level: "error", code: "broken-lesson-ref", message: `${lesson.id}: related lesson "${rel}" does not exist` });
    }
    for (const d of lesson.relatedDisciplines) {
      if (!disciplineIds.has(d)) issues.push({ level: "error", code: "broken-discipline-ref", message: `${lesson.id}: related discipline "${d}" does not exist` });
    }
    for (const c of lesson.relatedConcepts) {
      if (!conceptIds.has(c)) issues.push({ level: "error", code: "broken-concept-ref", message: `${lesson.id}: concept "${c}" does not exist` });
    }
    for (const r of lesson.references) {
      if (!referenceIds.has(r)) issues.push({ level: "error", code: "broken-reference", message: `${lesson.id}: reference "${r}" does not exist` });
    }

    if (lesson.publicationStatus === "published") {
      if (!lesson.hasBody)
        issues.push({ level: "error", code: "invalid-publication-status", message: `${lesson.id}: published lesson has no body` });
      if (lesson.references.length === 0)
        issues.push({ level: "error", code: "missing-references", message: `${lesson.id}: published lesson must cite at least one reference` });
      if (lesson.exercises.length === 0)
        issues.push({ level: "error", code: "invalid-metadata", message: `${lesson.id}: published lesson must include at least one exercise` });
      const headings = extras.headingsByLesson?.[lesson.id];
      if (headings) {
        const joined = headings.join("\n").toLowerCase();
        const missing = REQUIRED_PUBLISHED_SECTIONS.filter((s) => !joined.includes(s.toLowerCase()));
        if (missing.length)
          issues.push({ level: "error", code: "missing-sections", message: `${lesson.id}: published lesson is missing sections: ${missing.join(", ")}` });
      }
    } else if (lesson.publicationStatus !== "planned" && !lesson.hasBody) {
      issues.push({ level: "error", code: "invalid-publication-status", message: `${lesson.id}: status "${lesson.publicationStatus}" requires a lesson file` });
    }
  }

  // Published lessons must not depend on prerequisites that cannot be read.
  for (const lesson of Object.values(lessons)) {
    if (lesson.publicationStatus !== "published") continue;
    for (const pre of lesson.prerequisites) {
      const p = lessons[pre];
      if (p && p.publicationStatus !== "published")
        issues.push({ level: "warning", code: "missing-prerequisite", message: `${lesson.id}: prerequisite "${pre}" is not yet published (${p.publicationStatus})` });
    }
  }

  for (const cycle of findPrerequisiteCycles(lessons)) {
    issues.push({ level: "error", code: "circular-prerequisite", message: `Circular prerequisites: ${cycle.join(" → ")}` });
  }

  for (const mod of Object.values(modules)) {
    for (const item of mod.items) {
      if (item.kind === "ref" && !topics[item.topicId])
        issues.push({ level: "error", code: "broken-topic-ref", message: `${mod.id}: cross-reference to unknown topic "${item.topicId}"` });
    }
  }

  for (const concept of registry.concepts) {
    for (const d of concept.disciplines)
      if (!disciplineIds.has(d)) issues.push({ level: "error", code: "broken-discipline-ref", message: `concept ${concept.id}: unknown discipline "${d}"` });
    for (const c of concept.relatedConcepts)
      if (!conceptIds.has(c)) issues.push({ level: "error", code: "broken-concept-ref", message: `concept ${concept.id}: unknown related concept "${c}"` });
    for (const l of concept.relatedLessons)
      if (!lessons[l]) issues.push({ level: "error", code: "broken-lesson-ref", message: `concept ${concept.id}: unknown lesson "${l}"` });
    for (const r of concept.references)
      if (!referenceIds.has(r)) issues.push({ level: "error", code: "broken-reference", message: `concept ${concept.id}: unknown reference "${r}"` });
  }

  for (const path of registry.paths) {
    for (const step of path.steps)
      if (!lessons[step.lessonId]) issues.push({ level: "error", code: "broken-lesson-ref", message: `path ${path.id}: unknown lesson "${step.lessonId}"` });
  }

  return issues;
}
