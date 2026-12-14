/**
 * Zod schemas for version-controlled curriculum content.
 * Shared by the build-time compiler (scripts/build-content.ts) and runtime types.
 */
import { z } from "zod";
import {
  EPISTEMIC_TYPE_KEYS,
  KNOWLEDGE_CATEGORY_KEYS,
  PUBLICATION_STATUSES,
  REFERENCE_SOURCE_TYPE_KEYS,
  TRAINING_TYPE_KEYS,
} from "@/lib/domain/constants";

const idPattern = /^[a-z0-9]+(?:[-.][a-z0-9]+)*$/;
export const contentId = z.string().regex(idPattern, "IDs must be lowercase kebab-case segments separated by dots");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const levelSchema = z.number().int().min(1).max(6);

/** Lesson outline inside discipline.yaml: either a tuple [level, title, titleTh] or an object. */
export const lessonOutlineSchema = z.union([
  z.tuple([levelSchema, z.string().min(1), z.string().min(1)]),
  z.object({
    id: contentId.optional(),
    level: levelSchema,
    title: z.string().min(1),
    titleTh: z.string().min(1),
    estimatedMinutes: z.number().int().positive().optional(),
    description: z.string().optional(),
  }),
]);

export const topicSchema = z.union([
  z.object({
    id: contentId,
    title: z.string().min(1),
    titleTh: z.string().min(1),
    description: z.string().optional(),
    lessons: z.array(lessonOutlineSchema).default([]),
  }),
  /** Cross-reference to a canonical topic owned by another discipline (avoids duplicate lessons). */
  z.object({ ref: contentId, note: z.string().optional() }),
]);

export const moduleSchema = z.object({
  id: contentId,
  title: z.string().min(1),
  titleTh: z.string().min(1),
  description: z.string().optional(),
  topics: z.array(topicSchema).min(1),
});

export const disciplineSchema = z.object({
  id: contentId,
  number: z.number().int().positive(),
  title: z.string().min(1),
  titleTh: z.string().min(1),
  tagline: z.string().optional(),
  description: z.string().min(1),
  icon: z.string().default("BookOpen"),
  modules: z.array(moduleSchema).min(1),
});

export const exerciseSchema = z.object({
  id: contentId,
  title: z.string().min(1),
  type: z.enum(TRAINING_TYPE_KEYS),
  prompt: z.string().min(1),
  estimatedMinutes: z.number().int().positive().default(15),
  rubric: z.array(z.string()).default([]),
});

export const recallSchema = z.object({
  q: z.string().min(1),
  a: z.string().min(1),
});

export const lessonFrontmatterSchema = z.object({
  id: contentId,
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  titleTh: z.string().min(1),
  disciplineId: contentId,
  moduleId: contentId,
  topicId: contentId,
  level: levelSchema,
  description: z.string().min(1),
  estimatedMinutes: z.number().int().positive(),
  prerequisites: z.array(contentId).default([]),
  relatedLessons: z.array(contentId).default([]),
  relatedDisciplines: z.array(contentId).default([]),
  relatedConcepts: z.array(contentId).default([]),
  learningObjectives: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  references: z.array(contentId).default([]),
  epistemicTypes: z.array(z.enum(EPISTEMIC_TYPE_KEYS)).default([]),
  exercises: z.array(exerciseSchema).default([]),
  recall: z.array(recallSchema).default([]),
  publicationStatus: z.enum(PUBLICATION_STATUSES),
  contentVersion: z.string().regex(/^\d+\.\d+(\.\d+)?$/),
  lastUpdated: isoDate,
  versionHistory: z.array(z.object({ version: z.string(), date: isoDate, note: z.string() })).default([]),
});
export type LessonFrontmatter = z.infer<typeof lessonFrontmatterSchema>;

export const conceptSchema = z.object({
  id: contentId,
  title: z.string().min(1),
  titleTh: z.string().min(1),
  category: z.enum(KNOWLEDGE_CATEGORY_KEYS),
  epistemicType: z.enum(EPISTEMIC_TYPE_KEYS),
  summary: z.string().min(1),
  body: z.string().optional(),
  disciplines: z.array(contentId).min(1),
  relatedConcepts: z.array(contentId).default([]),
  relatedLessons: z.array(contentId).default([]),
  references: z.array(contentId).default([]),
  tags: z.array(z.string()).default([]),
});
export type Concept = z.infer<typeof conceptSchema>;

export const referenceSchema = z.object({
  id: contentId,
  title: z.string().min(1),
  author: z.string().optional(),
  year: z.number().int().optional(),
  sourceType: z.enum(REFERENCE_SOURCE_TYPE_KEYS),
  url: z.string().url().optional(),
  doi: z.string().optional(),
  isbn: z.string().optional(),
  verificationStatus: z.enum(["verified", "unverified", "requires_verification"]),
  note: z.string().optional(),
});
export type Reference = z.infer<typeof referenceSchema>;

export const learningPathSchema = z.object({
  id: contentId,
  title: z.string().min(1),
  titleTh: z.string().min(1),
  description: z.string().min(1),
  level: levelSchema,
  steps: z
    .array(
      z.object({
        lessonId: contentId,
        note: z.string().optional(),
      }),
    )
    .min(1),
});
export type LearningPath = z.infer<typeof learningPathSchema>;

/* ---------- Compiled (generated) registry shapes ---------- */

export interface RegistryLesson {
  id: string;
  slug: string;
  title: string;
  titleTh: string;
  disciplineId: string;
  moduleId: string;
  topicId: string;
  level: number;
  description: string;
  estimatedMinutes: number;
  prerequisites: string[];
  relatedLessons: string[];
  relatedDisciplines: string[];
  relatedConcepts: string[];
  learningObjectives: string[];
  tags: string[];
  references: string[];
  epistemicTypes: string[];
  exercises: z.infer<typeof exerciseSchema>[];
  recall: z.infer<typeof recallSchema>[];
  publicationStatus: (typeof PUBLICATION_STATUSES)[number];
  contentVersion: string;
  lastUpdated: string | null;
  versionHistory: { version: string; date: string; note: string }[];
  hasBody: boolean;
  /** Ordering within the curriculum: discipline, module, topic, lesson */
  order: number;
}

export interface RegistryTopic {
  id: string;
  title: string;
  titleTh: string;
  description?: string;
  moduleId: string;
  disciplineId: string;
  lessonIds: string[];
}

export interface RegistryTopicRef {
  ref: string;
  note?: string;
}

export interface RegistryModule {
  id: string;
  title: string;
  titleTh: string;
  description?: string;
  disciplineId: string;
  items: ({ kind: "topic"; topicId: string } | { kind: "ref"; topicId: string; note?: string })[];
}

export interface RegistryDiscipline {
  id: string;
  number: number;
  title: string;
  titleTh: string;
  tagline?: string;
  description: string;
  icon: string;
  moduleIds: string[];
}

export interface Registry {
  generatedAt: string;
  disciplines: RegistryDiscipline[];
  modules: Record<string, RegistryModule>;
  topics: Record<string, RegistryTopic>;
  lessons: Record<string, RegistryLesson>;
  lessonOrder: string[];
  concepts: Concept[];
  references: Reference[];
  paths: LearningPath[];
}

export interface LessonBody {
  id: string;
  html: string;
  toc: { id: string; text: string; depth: number }[];
  wordCount: number;
  readingMinutes: number;
}

export interface SearchDoc {
  /** e.g. "lesson:<id>", "topic:<id>", "concept:<id>", "discipline:<id>" */
  ref: string;
  kind: "lesson" | "topic" | "concept" | "discipline" | "module" | "path";
  title: string;
  titleTh: string;
  text: string;
  href: string;
  status?: string;
  disciplineId?: string;
}
