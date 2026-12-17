/**
 * Shared data handoff contract v1 (curriculum → engine).
 *
 * Zod schemas for the JSON files Gemini delivers in
 * `docs/learning-architecture/curriculum/`. These are a *logical interchange*
 * format, not the DB schema: curriculum is compiled at build time (like
 * `content/`), never written into D1. See docs/learning-architecture/engineering/INTEGRATION.md.
 *
 * Pure module — shared by the build-time importer, runtime types and tests.
 */
import { z } from "zod";

export const REVIEW_STATUSES = ["reviewed", "needs_review"] as const;
export const RELATIONSHIP_TYPES = [
  "required_prerequisite",
  "recommended_prerequisite",
  "complementary_lesson",
  "advanced_continuation",
  "cross_disciplinary_connection",
  "practical_application",
] as const;
export const PATH_KINDS = ["foundation_core", "foundation_extended", "roadmap", "cross_disciplinary"] as const;
export const ASSESSMENT_KINDS = ["diagnostic", "recall", "understanding", "practice", "transfer", "reflection"] as const;
export const NODE_TYPES = ["discipline", "domain", "concept", "lesson", "skill", "principle", "practice"] as const;
export const EDGE_TYPES = ["requires", "supports", "extends", "complements", "applies_to", "integrates_with"] as const;
export const GAP_PRIORITIES = ["high", "medium", "low"] as const;
export const INVENTORY_STATUSES = ["audited", "pending", "unavailable"] as const;
export const MANIFEST_STATUSES = ["pilot", "partial", "complete"] as const;

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
export type AssessmentKind = (typeof ASSESSMENT_KINDS)[number];
export type NodeType = (typeof NODE_TYPES)[number];
export type EdgeType = (typeof EDGE_TYPES)[number];
export type PathKind = (typeof PATH_KINDS)[number];

const id = z.string().min(1).max(300);
const text = z.string();
const strings = z.array(z.string());
const reviewStatus = z.enum(REVIEW_STATUSES);

export const manifestSchema = z.object({
  schemaVersion: z.literal(1),
  sourceCommit: z.string().min(1),
  sourceScope: z.string(),
  totalDiscovered: z.number().int().nonnegative(),
  totalAudited: z.number().int().nonnegative(),
  totalUnavailable: z.number().int().nonnegative(),
  totalPending: z.number().int().nonnegative(),
  status: z.enum(MANIFEST_STATUSES),
  batches: z.array(z.string().min(1)),
});

export const inventoryEntrySchema = z.object({
  lessonId: id,
  disciplineId: id,
  title: text,
  sourceRef: text,
  status: z.enum(INVENTORY_STATUSES),
  reason: z.string().nullable(),
});

/** Difficulty vocabulary as used by the curriculum handoff (LESSON-ENRICHMENT.md §3). */
export const DIFFICULTY_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type Difficulty = (typeof DIFFICULTY_LEVELS)[number];

/** Bloom's taxonomy levels, lowest to highest. */
export const BLOOM_LEVELS = ["remember", "understand", "apply", "analyze", "evaluate", "create"] as const;
/** One Bloom level or a range of two joined by "_" (e.g. "understand_apply"). */
export const COGNITIVE_COMPLEXITY_PATTERN = new RegExp(`^(${BLOOM_LEVELS.join("|")})(_(${BLOOM_LEVELS.join("|")}))?$`);

export const lessonMetaSchema = z.object({
  lessonId: id,
  disciplineId: id,
  title: text,
  sourceRef: text,
  learningObjectives: strings,
  coreConcepts: strings,
  knowledgeRequirements: strings,
  requiredSkills: strings,
  difficulty: z.enum(DIFFICULTY_LEVELS).nullable(),
  cognitiveComplexity: z.string().regex(COGNITIVE_COMPLEXITY_PATTERN, "expected Bloom level(s) such as \"apply\" or \"understand_apply\"").nullable(),
  estimatedStudyMinutes: z.number().int().positive().nullable(),
  practicalApplications: strings,
  relatedDisciplineIds: strings,
  learningOutcomes: strings,
  assessmentMethods: strings,
  gaps: strings,
  evidence: strings,
  reviewStatus,
});

export const relationshipSchema = z.object({
  sourceLessonId: id,
  targetLessonId: id,
  type: z.enum(RELATIONSHIP_TYPES),
  reason: z.string().min(1),
  evidence: strings,
  reviewStatus,
});

export const pathSchema = z.object({
  pathKey: id,
  title: z.string().min(1),
  description: text,
  kind: z.enum(PATH_KINDS),
  steps: z
    .array(
      z.object({
        lessonId: id,
        phase: z.number().int().min(1).max(6).nullable(),
        order: z.number().int().nonnegative(),
        reason: text,
      }),
    )
    .min(1),
});

export const assessmentSchema = z.object({
  assessmentKey: id,
  lessonId: id,
  kind: z.enum(ASSESSMENT_KINDS),
  instructions: text,
  items: z.array(
    z.object({
      itemKey: id,
      prompt: z.string().min(1),
      expectedEvidence: text,
      answerKey: z.string().nullable(),
    }),
  ),
  rubric: z.array(
    z.object({
      criterionKey: id,
      description: z.string().min(1),
      masteryLevel: z.number().int().min(0).max(6),
      passCondition: z.string().min(1),
    }),
  ),
  readinessCriteria: z.array(
    z.object({
      criterionKey: id,
      description: z.string().min(1),
      required: z.boolean(),
      acceptableEvidence: strings,
    }),
  ),
  evidenceType: z.string().min(1),
  reviewStatus,
});

export const knowledgeNodeSchema = z.object({
  nodeKey: id,
  type: z.enum(NODE_TYPES),
  label: z.string().min(1),
  description: text,
  lessonIds: strings,
  evidence: strings,
  reviewStatus,
});

export const knowledgeEdgeSchema = z.object({
  sourceNodeKey: id,
  targetNodeKey: id,
  type: z.enum(EDGE_TYPES),
  reason: z.string().min(1),
  evidence: strings,
  reviewStatus,
});

export const integrationExerciseSchema = z.object({
  exerciseKey: id,
  title: z.string().min(1),
  lessonIds: strings,
  disciplineIds: strings,
  scenario: text,
  instructions: text,
  expectedEvidence: text,
  assessmentCriteria: strings,
  reviewStatus,
});

export const gapSchema = z.object({
  gapKey: id,
  description: z.string().min(1),
  affectedLessonIds: strings,
  reason: text,
  priority: z.enum(GAP_PRIORITIES),
  proposedAction: text,
  evidence: strings,
});

export type Manifest = z.infer<typeof manifestSchema>;
export type InventoryEntry = z.infer<typeof inventoryEntrySchema>;
export type LessonMeta = z.infer<typeof lessonMetaSchema>;
export type Relationship = z.infer<typeof relationshipSchema>;
export type LearningPathSpec = z.infer<typeof pathSchema>;
export type AssessmentSpec = z.infer<typeof assessmentSchema>;
export type KnowledgeNode = z.infer<typeof knowledgeNodeSchema>;
export type KnowledgeEdge = z.infer<typeof knowledgeEdgeSchema>;
export type IntegrationExercise = z.infer<typeof integrationExerciseSchema>;
export type CurriculumGap = z.infer<typeof gapSchema>;

/** Raw files as read from disk (unparsed JSON values), keyed by path relative to the handoff root. */
export interface RawHandoff {
  root: string;
  files: Record<string, unknown>;
}

/** Batch file families, by the folder they live in. */
export const BATCH_FOLDERS = {
  lessons: "lessons/",
  relationships: "relationships/",
  assessments: "assessments/",
} as const;

/** Provenance stamped on every imported record. */
export interface Provenance {
  file: string;
  sourceCommit: string;
}

export type WithProvenance<T> = T & { provenance: Provenance };

/**
 * The compiled learning graph emitted at build time (`generated/learning.js`).
 * Only data that passed validation is included; `status` says how complete it is.
 */
export interface CompiledLearning {
  /** "unavailable" = no handoff present; otherwise the manifest status. */
  status: "unavailable" | "pilot" | "partial" | "complete";
  sourceCommit: string | null;
  /** True when the handoff was audited against a different commit than the content it was compiled with. */
  stale: boolean;
  counts: { discovered: number; audited: number; pending: number; unavailable: number };
  inventory: Record<string, InventoryEntry>;
  lessons: Record<string, WithProvenance<LessonMeta>>;
  relationships: WithProvenance<Relationship>[];
  paths: WithProvenance<LearningPathSpec>[];
  assessments: WithProvenance<AssessmentSpec>[];
  nodes: WithProvenance<KnowledgeNode>[];
  edges: WithProvenance<KnowledgeEdge>[];
  integrationExercises: WithProvenance<IntegrationExercise>[];
  gaps: WithProvenance<CurriculumGap>[];
  /** Number of records skipped during import, by reason, so coverage is never silently overstated. */
  skipped: Record<string, number>;
}

export function emptyLearning(): CompiledLearning {
  return {
    status: "unavailable",
    sourceCommit: null,
    stale: false,
    counts: { discovered: 0, audited: 0, pending: 0, unavailable: 0 },
    inventory: {},
    lessons: {},
    relationships: [],
    paths: [],
    assessments: [],
    nodes: [],
    edges: [],
    integrationExercises: [],
    gaps: [],
    skipped: {},
  };
}
