/**
 * D1 (SQLite) schema for dynamic, user-generated data.
 *
 * Static curriculum content lives in /content and is referenced here by
 * stable string IDs (lesson_id, discipline_id, exercise_id, concept_id).
 * All timestamps are stored as UTC ISO-8601 strings. Local calendar days
 * (e.g. plan_date, due_date) are stored as YYYY-MM-DD in the user's timezone.
 */
import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const id = () => text("id").primaryKey();
const userId = () =>
  text("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" });
const createdAt = () =>
  text("created_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`);
const updatedAt = () =>
  text("updated_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`);

export const profiles = sqliteTable("profiles", {
  id: id(),
  email: text("email").notNull().unique(),
  displayName: text("display_name"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const settings = sqliteTable("settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  theme: text("theme").notNull().default("dark"),
  language: text("language").notNull().default("th"),
  timezone: text("timezone").notNull().default("Asia/Bangkok"),
  dailyTargetMinutes: integer("daily_target_minutes").notNull().default(60),
  /** JSON array of day offsets, e.g. [1,3,7,14,30,60,90,180] */
  reviewIntervals: text("review_intervals").notNull().default("[1,3,7,14,30,60,90,180]"),
  /** JSON: [{category, minutes}] */
  trainingTemplate: text("training_template").notNull(),
  /** JSON array of weekday numbers (0=Sunday) */
  restDays: text("rest_days").notNull().default("[]"),
  readingFontSize: integer("reading_font_size").notNull().default(18),
  readingWidth: text("reading_width").notNull().default("medium"),
  updatedAt: updatedAt(),
});

export const lessonProgress = sqliteTable(
  "lesson_progress",
  {
    id: id(),
    userId: userId(),
    lessonId: text("lesson_id").notNull(),
    disciplineId: text("discipline_id").notNull(),
    status: text("status").notNull().default("in_progress"), // in_progress | completed
    progressPercent: integer("progress_percent").notNull().default(0),
    timeSpentSeconds: integer("time_spent_seconds").notNull().default(0),
    startedAt: createdAt(),
    lastReadAt: updatedAt(),
    completedAt: text("completed_at"),
  },
  (t) => [
    uniqueIndex("lesson_progress_user_lesson").on(t.userId, t.lessonId),
    index("lesson_progress_user_status").on(t.userId, t.status),
    index("lesson_progress_user_last_read").on(t.userId, t.lastReadAt),
  ],
);

export const trainingSessions = sqliteTable(
  "training_sessions",
  {
    id: id(),
    userId: userId(),
    trainingType: text("training_type").notNull(),
    title: text("title").notNull(),
    disciplineId: text("discipline_id"),
    lessonId: text("lesson_id"),
    exerciseId: text("exercise_id"),
    planItemId: text("plan_item_id"),
    status: text("status").notNull().default("active"), // active | completed | abandoned
    startedAt: text("started_at").notNull(),
    endedAt: text("ended_at"),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    observations: text("observations"),
    selfRating: integer("self_rating"),
    localDate: text("local_date").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("training_sessions_user_date").on(t.userId, t.localDate),
    index("training_sessions_user_status").on(t.userId, t.status),
    index("training_sessions_user_discipline").on(t.userId, t.disciplineId),
  ],
);

export const trainingPlans = sqliteTable(
  "training_plans",
  {
    id: id(),
    userId: userId(),
    /** Local date YYYY-MM-DD; null for recurring templates */
    planDate: text("plan_date"),
    title: text("title").notNull(),
    targetMinutes: integer("target_minutes").notNull().default(60),
    isRestDay: integer("is_rest_day", { mode: "boolean" }).notNull().default(false),
    isTemplate: integer("is_template", { mode: "boolean" }).notNull().default(false),
    /** none | daily | weekdays | custom (uses recurrence_days) */
    recurrence: text("recurrence").notNull().default("none"),
    /** JSON array of weekday numbers for custom recurrence */
    recurrenceDays: text("recurrence_days").notNull().default("[]"),
    sourceTemplateId: text("source_template_id"),
    notes: text("notes"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("training_plans_user_date").on(t.userId, t.planDate),
    index("training_plans_user_template").on(t.userId, t.isTemplate),
  ],
);

export const trainingPlanItems = sqliteTable(
  "training_plan_items",
  {
    id: id(),
    planId: text("plan_id")
      .notNull()
      .references(() => trainingPlans.id, { onDelete: "cascade" }),
    userId: userId(),
    sortOrder: integer("sort_order").notNull().default(0),
    category: text("category").notNull(),
    title: text("title").notNull(),
    disciplineId: text("discipline_id"),
    lessonId: text("lesson_id"),
    exerciseId: text("exercise_id"),
    plannedMinutes: integer("planned_minutes").notNull().default(0),
    actualMinutes: integer("actual_minutes"),
    scheduledTime: text("scheduled_time"),
    completed: integer("completed", { mode: "boolean" }).notNull().default(false),
    completedAt: text("completed_at"),
  },
  (t) => [index("training_plan_items_plan").on(t.planId, t.sortOrder)],
);

export const exerciseSubmissions = sqliteTable(
  "exercise_submissions",
  {
    id: id(),
    userId: userId(),
    exerciseId: text("exercise_id").notNull(),
    lessonId: text("lesson_id"),
    disciplineId: text("discipline_id"),
    sessionId: text("session_id"),
    status: text("status").notNull().default("draft"), // draft | submitted
    answer: text("answer").notNull().default(""),
    observations: text("observations"),
    realWorldApplication: text("real_world_application"),
    evidence: text("evidence"),
    selfScore: integer("self_score"),
    selfEvaluation: text("self_evaluation"),
    revisionCount: integer("revision_count").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    submittedAt: text("submitted_at"),
  },
  (t) => [
    index("exercise_submissions_user_exercise").on(t.userId, t.exerciseId),
    index("exercise_submissions_user_updated").on(t.userId, t.updatedAt),
  ],
);

export const exerciseRevisions = sqliteTable(
  "exercise_revisions",
  {
    id: id(),
    submissionId: text("submission_id")
      .notNull()
      .references(() => exerciseSubmissions.id, { onDelete: "cascade" }),
    userId: userId(),
    revisionNumber: integer("revision_number").notNull(),
    answer: text("answer").notNull(),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("exercise_revisions_submission_number").on(t.submissionId, t.revisionNumber)],
);

export const reviewCards = sqliteTable(
  "review_cards",
  {
    id: id(),
    userId: userId(),
    lessonId: text("lesson_id"),
    disciplineId: text("discipline_id"),
    /** Stable key for idempotent card creation from content, e.g. lessonId#q1 */
    sourceKey: text("source_key"),
    prompt: text("prompt").notNull(),
    answer: text("answer"),
    stepIndex: integer("step_index").notNull().default(0),
    intervalDays: integer("interval_days").notNull().default(1),
    dueDate: text("due_date").notNull(),
    reviewCount: integer("review_count").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    suspended: integer("suspended", { mode: "boolean" }).notNull().default(false),
    lastReviewedAt: text("last_reviewed_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("review_cards_user_due").on(t.userId, t.suspended, t.dueDate),
    uniqueIndex("review_cards_user_source").on(t.userId, t.sourceKey),
  ],
);

export const reviewHistory = sqliteTable(
  "review_history",
  {
    id: id(),
    cardId: text("card_id")
      .notNull()
      .references(() => reviewCards.id, { onDelete: "cascade" }),
    userId: userId(),
    rating: text("rating").notNull(), // again | hard | good | easy
    previousStep: integer("previous_step").notNull(),
    newStep: integer("new_step").notNull(),
    previousInterval: integer("previous_interval").notNull(),
    newInterval: integer("new_interval").notNull(),
    dueDateAfter: text("due_date_after").notNull(),
    localDate: text("local_date").notNull(),
    reviewedAt: createdAt(),
  },
  (t) => [
    index("review_history_user_date").on(t.userId, t.localDate),
    index("review_history_card").on(t.cardId),
  ],
);

export const masteryAssessments = sqliteTable(
  "mastery_assessments",
  {
    id: id(),
    userId: userId(),
    disciplineId: text("discipline_id").notNull(),
    /** discipline id itself, or a topic id for finer-grained skills */
    skillKey: text("skill_key").notNull(),
    level: integer("level").notNull(), // 0..5
    selfAssessment: text("self_assessment"),
    practicalPerformance: text("practical_performance"),
    realWorldApplications: text("real_world_applications"),
    weaknesses: text("weaknesses"),
    improvementPlan: text("improvement_plan"),
    assessedAt: createdAt(),
  },
  (t) => [
    index("mastery_assessments_user_skill").on(t.userId, t.skillKey, t.assessedAt),
    index("mastery_assessments_user_discipline").on(t.userId, t.disciplineId),
  ],
);

export const masteryEvidence = sqliteTable(
  "mastery_evidence",
  {
    id: id(),
    userId: userId(),
    assessmentId: text("assessment_id").references(() => masteryAssessments.id, {
      onDelete: "set null",
    }),
    disciplineId: text("discipline_id").notNull(),
    skillKey: text("skill_key").notNull(),
    evidenceType: text("evidence_type").notNull(), // text | submission | portfolio | journal | session
    title: text("title").notNull(),
    description: text("description"),
    linkedType: text("linked_type"),
    linkedId: text("linked_id"),
    createdAt: createdAt(),
  },
  (t) => [index("mastery_evidence_user_skill").on(t.userId, t.skillKey)],
);

export const bookmarks = sqliteTable(
  "bookmarks",
  {
    id: id(),
    userId: userId(),
    targetType: text("target_type").notNull(), // lesson | concept | reference | custom_node
    targetId: text("target_id").notNull(),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("bookmarks_user_target").on(t.userId, t.targetType, t.targetId)],
);

export const highlights = sqliteTable(
  "highlights",
  {
    id: id(),
    userId: userId(),
    lessonId: text("lesson_id").notNull(),
    text: text("text").notNull(),
    note: text("note"),
    color: text("color").notNull().default("gold"),
    createdAt: createdAt(),
  },
  (t) => [index("highlights_user_lesson").on(t.userId, t.lessonId)],
);

export const notes = sqliteTable(
  "notes",
  {
    id: id(),
    userId: userId(),
    lessonId: text("lesson_id"),
    disciplineId: text("discipline_id"),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    tags: text("tags").notNull().default("[]"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("notes_user_updated").on(t.userId, t.updatedAt),
    index("notes_user_lesson").on(t.userId, t.lessonId),
  ],
);

export const journalEntries = sqliteTable(
  "journal_entries",
  {
    id: id(),
    userId: userId(),
    entryType: text("entry_type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    tags: text("tags").notNull().default("[]"),
    disciplineId: text("discipline_id"),
    lessonId: text("lesson_id"),
    exerciseId: text("exercise_id"),
    conceptId: text("concept_id"),
    entryDate: text("entry_date").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("journal_entries_user_date").on(t.userId, t.entryDate),
    index("journal_entries_user_type").on(t.userId, t.entryType),
  ],
);

export const portfolioItems = sqliteTable(
  "portfolio_items",
  {
    id: id(),
    userId: userId(),
    category: text("category").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    disciplineId: text("discipline_id"),
    status: text("status").notNull().default("in_progress"), // in_progress | finished | archived
    currentVersion: integer("current_version").notNull().default(1),
    selfScore: integer("self_score"),
    selfAssessment: text("self_assessment"),
    notes: text("notes"),
    tags: text("tags").notNull().default("[]"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("portfolio_items_user_updated").on(t.userId, t.updatedAt)],
);

export const portfolioVersions = sqliteTable(
  "portfolio_versions",
  {
    id: id(),
    itemId: text("item_id")
      .notNull()
      .references(() => portfolioItems.id, { onDelete: "cascade" }),
    userId: userId(),
    versionNumber: integer("version_number").notNull(),
    content: text("content").notNull(),
    changeNote: text("change_note"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("portfolio_versions_item_number").on(t.itemId, t.versionNumber)],
);

export const personalReferences = sqliteTable(
  "personal_references",
  {
    id: id(),
    userId: userId(),
    title: text("title").notNull(),
    author: text("author"),
    publicationYear: integer("publication_year"),
    sourceType: text("source_type").notNull(),
    url: text("url"),
    doi: text("doi"),
    isbn: text("isbn"),
    verificationStatus: text("verification_status").notNull().default("unverified"),
    relatedLessons: text("related_lessons").notNull().default("[]"),
    notes: text("notes"),
    readingStatus: text("reading_status").notNull().default("to_read"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("personal_references_user_updated").on(t.userId, t.updatedAt)],
);

export const customKnowledgeNodes = sqliteTable(
  "custom_knowledge_nodes",
  {
    id: id(),
    userId: userId(),
    label: text("label").notNull(),
    category: text("category").notNull(),
    summary: text("summary"),
    body: text("body"),
    tags: text("tags").notNull().default("[]"),
    disciplineId: text("discipline_id"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("custom_knowledge_nodes_user").on(t.userId, t.category)],
);

export const customKnowledgeEdges = sqliteTable(
  "custom_knowledge_edges",
  {
    id: id(),
    userId: userId(),
    /** Node references: "lesson:<id>", "concept:<id>", "custom:<id>", "discipline:<id>" */
    sourceRef: text("source_ref").notNull(),
    targetRef: text("target_ref").notNull(),
    relation: text("relation").notNull().default("related"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [
    index("custom_knowledge_edges_user_source").on(t.userId, t.sourceRef),
    index("custom_knowledge_edges_user_target").on(t.userId, t.targetRef),
  ],
);

export const milestones = sqliteTable(
  "milestones",
  {
    id: id(),
    userId: userId(),
    title: text("title").notNull(),
    description: text("description"),
    milestoneType: text("milestone_type").notNull().default("manual"), // manual | automatic
    metricKey: text("metric_key"),
    achievedAt: text("achieved_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("milestones_user_achieved").on(t.userId, t.achievedAt),
    uniqueIndex("milestones_user_metric").on(t.userId, t.metricKey),
  ],
);

/**
 * Failed sign-in counters for password mode (not user data; excluded from backups).
 * key = "ip:<address>" or "global". Times are seconds since epoch.
 */
export const loginAttempts = sqliteTable("login_attempts", {
  key: text("key").primaryKey(),
  failures: integer("failures").notNull().default(0),
  windowStart: integer("window_start").notNull(),
  lockedUntil: integer("locked_until").notNull().default(0),
});

/* ---------- Learning architecture (migration 0002, additive) ---------- */

/**
 * Learner goals that drive the deterministic recommendation engine.
 * goal_type: lesson (a lesson to reach) | discipline (focus) | interest (preference) | path (active learning path)
 */
export const learningGoals = sqliteTable(
  "learning_goals",
  {
    id: id(),
    userId: userId(),
    goalType: text("goal_type").notNull(),
    targetId: text("target_id").notNull(),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("learning_goals_user_target").on(t.userId, t.goalType, t.targetId)],
);

/**
 * Lesson-level assessment evidence. evidence_class keeps objective (auto-checked),
 * linked (self-assessed with an attached artifact) and self_reported apart.
 * level is 0–6 (lesson mastery framework) or null when the attempt supports no level.
 */
export const learningEvidence = sqliteTable(
  "learning_evidence",
  {
    id: id(),
    userId: userId(),
    lessonId: text("lesson_id").notNull(),
    disciplineId: text("discipline_id").notNull(),
    assessmentKey: text("assessment_key"),
    kind: text("kind").notNull(),
    evidenceClass: text("evidence_class").notNull(),
    level: integer("level"),
    passed: integer("passed", { mode: "boolean" }),
    /** JSON object itemKey → answer */
    responses: text("responses").notNull().default("{}"),
    explanation: text("explanation"),
    linkedType: text("linked_type"),
    linkedId: text("linked_id"),
    /** Curriculum handoff commit the assessment came from (provenance). */
    contentRevision: text("content_revision"),
    createdAt: createdAt(),
  },
  (t) => [index("learning_evidence_user_lesson").on(t.userId, t.lessonId, t.createdAt)],
);

/** Explicit diagnostic bypass / prior experience for a lesson. One per lesson; deleting it restores normal readiness. */
export const readinessOverrides = sqliteTable(
  "readiness_overrides",
  {
    id: id(),
    userId: userId(),
    lessonId: text("lesson_id").notNull(),
    kind: text("kind").notNull(), // diagnostic_pass | prior_experience
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("readiness_overrides_user_lesson").on(t.userId, t.lessonId)],
);

export type Profile = typeof profiles.$inferSelect;
export type Settings = typeof settings.$inferSelect;
