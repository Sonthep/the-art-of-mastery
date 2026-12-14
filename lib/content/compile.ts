/**
 * Compiles raw content (already parsed from YAML / Markdown frontmatter) into a
 * Registry. Pure: no filesystem access, so it is unit-testable.
 */
import { z } from "zod";
import {
  conceptSchema,
  disciplineSchema,
  learningPathSchema,
  lessonFrontmatterSchema,
  lessonOutlineSchema,
  referenceSchema,
  type LessonFrontmatter,
  type Registry,
  type RegistryLesson,
} from "./schema";
import type { ValidationIssue } from "./validate";

export interface RawFile<T = unknown> {
  file: string;
  data: T;
}

export interface RawLessonFile {
  file: string;
  frontmatter: unknown;
  body: string;
}

export interface CompileInput {
  disciplines: RawFile[];
  lessons: RawLessonFile[];
  concepts: RawFile[];
  references: RawFile[];
  paths: RawFile[];
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function zodIssues(file: string, error: z.ZodError): ValidationIssue[] {
  return error.issues.map((i) => ({
    level: "error" as const,
    code: "invalid-metadata" as const,
    file,
    message: `${file}: ${i.path.join(".") || "(root)"} — ${i.message}`,
  }));
}

function asArray(data: unknown): unknown[] {
  return Array.isArray(data) ? data : [data];
}

export function compileContent(input: CompileInput): { registry: Registry; issues: ValidationIssue[]; frontmatters: Map<string, { fm: LessonFrontmatter; body: string; file: string }> } {
  const issues: ValidationIssue[] = [];
  const registry: Registry = {
    generatedAt: new Date().toISOString(),
    disciplines: [],
    modules: {},
    topics: {},
    lessons: {},
    lessonOrder: [],
    concepts: [],
    references: [],
    paths: [],
  };

  const dup = (kind: string, id: string, file: string) =>
    issues.push({ level: "error", code: "duplicate-id", file, message: `${file}: duplicate ${kind} id "${id}"` });

  // 1. Disciplines → modules → topics → outline lessons
  const parsedDisciplines = [];
  for (const raw of input.disciplines) {
    const res = disciplineSchema.safeParse(raw.data);
    if (!res.success) {
      issues.push(...zodIssues(raw.file, res.error));
      continue;
    }
    parsedDisciplines.push({ file: raw.file, d: res.data });
  }
  parsedDisciplines.sort((a, b) => a.d.number - b.d.number);

  let order = 0;
  const pendingRefs: { moduleId: string; ref: string }[] = [];
  for (const { file, d } of parsedDisciplines) {
    registry.disciplines.push({
      id: d.id,
      number: d.number,
      title: d.title,
      titleTh: d.titleTh,
      tagline: d.tagline,
      description: d.description,
      icon: d.icon,
      moduleIds: d.modules.map((m) => m.id),
    });
    for (const m of d.modules) {
      if (registry.modules[m.id]) dup("module", m.id, file);
      if (!m.id.startsWith(`${d.id}.`))
        issues.push({ level: "error", code: "invalid-metadata", file, message: `${file}: module "${m.id}" must start with "${d.id}."` });
      registry.modules[m.id] = { id: m.id, title: m.title, titleTh: m.titleTh, description: m.description, disciplineId: d.id, items: [] };
      for (const t of m.topics) {
        if ("ref" in t) {
          registry.modules[m.id]!.items.push({ kind: "ref", topicId: t.ref, note: t.note });
          pendingRefs.push({ moduleId: m.id, ref: t.ref });
          continue;
        }
        if (registry.topics[t.id]) dup("topic", t.id, file);
        if (!t.id.startsWith(`${d.id}.`))
          issues.push({ level: "error", code: "invalid-metadata", file, message: `${file}: topic "${t.id}" must start with "${d.id}."` });
        registry.topics[t.id] = { id: t.id, title: t.title, titleTh: t.titleTh, description: t.description, moduleId: m.id, disciplineId: d.id, lessonIds: [] };
        registry.modules[m.id]!.items.push({ kind: "topic", topicId: t.id });
        for (const outline of t.lessons as z.infer<typeof lessonOutlineSchema>[]) {
          const o = Array.isArray(outline)
            ? { level: outline[0], title: outline[1], titleTh: outline[2], id: undefined, estimatedMinutes: undefined, description: undefined }
            : outline;
          const slug = slugify(o.title);
          const lessonId = o.id ?? `${t.id}.${slug}`;
          if (registry.lessons[lessonId]) {
            dup("lesson", lessonId, file);
            continue;
          }
          const lesson: RegistryLesson = {
            id: lessonId,
            slug,
            title: o.title,
            titleTh: o.titleTh,
            disciplineId: d.id,
            moduleId: m.id,
            topicId: t.id,
            level: o.level,
            description: o.description ?? "",
            estimatedMinutes: o.estimatedMinutes ?? 30,
            prerequisites: [],
            relatedLessons: [],
            relatedDisciplines: [],
            relatedConcepts: [],
            learningObjectives: [],
            tags: [],
            references: [],
            epistemicTypes: [],
            exercises: [],
            recall: [],
            publicationStatus: "planned",
            contentVersion: "0.0",
            lastUpdated: null,
            versionHistory: [],
            hasBody: false,
            order: order++,
          };
          registry.lessons[lessonId] = lesson;
          registry.topics[t.id]!.lessonIds.push(lessonId);
        }
      }
    }
  }

  // 2. Lesson files override / extend outline entries.
  const frontmatters = new Map<string, { fm: LessonFrontmatter; body: string; file: string }>();
  for (const raw of input.lessons) {
    const res = lessonFrontmatterSchema.safeParse(raw.frontmatter);
    if (!res.success) {
      issues.push(...zodIssues(raw.file, res.error));
      continue;
    }
    const fm = res.data;
    if (frontmatters.has(fm.id)) {
      dup("lesson file", fm.id, raw.file);
      continue;
    }
    frontmatters.set(fm.id, { fm, body: raw.body, file: raw.file });
    const existing = registry.lessons[fm.id];
    const topic = registry.topics[fm.topicId];
    const hasBody = raw.body.trim().length > 0;
    const lesson: RegistryLesson = {
      ...fm,
      lastUpdated: fm.lastUpdated,
      hasBody,
      order: existing?.order ?? order++,
    };
    registry.lessons[fm.id] = lesson;
    if (!existing && topic) topic.lessonIds.push(fm.id);
    if (existing && existing.topicId !== fm.topicId)
      issues.push({ level: "error", code: "invalid-metadata", file: raw.file, message: `${raw.file}: topicId "${fm.topicId}" differs from outline topic "${existing.topicId}"` });
  }

  // 3. Library collections
  for (const raw of input.concepts) {
    for (const item of asArray(raw.data)) {
      const res = conceptSchema.safeParse(item);
      if (res.success) registry.concepts.push(res.data);
      else issues.push(...zodIssues(raw.file, res.error));
    }
  }
  for (const raw of input.references) {
    for (const item of asArray(raw.data)) {
      const res = referenceSchema.safeParse(item);
      if (res.success) registry.references.push(res.data);
      else issues.push(...zodIssues(raw.file, res.error));
    }
  }
  for (const raw of input.paths) {
    const res = learningPathSchema.safeParse(raw.data);
    if (res.success) registry.paths.push(res.data);
    else issues.push(...zodIssues(raw.file, res.error));
  }

  registry.lessonOrder = Object.values(registry.lessons)
    .sort((a, b) => a.order - b.order)
    .map((l) => l.id);

  return { registry, issues, frontmatters };
}
