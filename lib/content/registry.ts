/**
 * Runtime access to the build-time content registry (no filesystem access).
 * Lesson bodies are code-split: each one is loaded lazily on demand.
 */
import registryData from "@/generated/registry.js";
import type { LessonBody, Registry, RegistryDiscipline, RegistryLesson, RegistryTopic } from "./schema";

export const registry: Registry = registryData;

const lessonBodyLoaders = import.meta.glob<{ default: LessonBody }>("/generated/lessons/*.js");

export async function getLessonBody(id: string): Promise<LessonBody | null> {
  const loader = lessonBodyLoaders[`/generated/lessons/${id}.js`];
  if (!loader) return null;
  return (await loader()).default;
}

export function getDisciplines(): RegistryDiscipline[] {
  return registry.disciplines;
}

export function getDiscipline(id: string): RegistryDiscipline | undefined {
  return registry.disciplines.find((d) => d.id === id);
}

export function getLesson(id: string): RegistryLesson | undefined {
  return registry.lessons[id];
}

export function getTopic(id: string): RegistryTopic | undefined {
  return registry.topics[id];
}

export function lessonsOf(predicate: (l: RegistryLesson) => boolean): RegistryLesson[] {
  return registry.lessonOrder.map((id) => registry.lessons[id]!).filter(predicate);
}

export function readableLessons(): RegistryLesson[] {
  return lessonsOf(isReadable);
}

export function publishedLessons(): RegistryLesson[] {
  return lessonsOf((l) => l.publicationStatus === "published");
}

export function disciplineLessons(disciplineId: string): RegistryLesson[] {
  return lessonsOf((l) => l.disciplineId === disciplineId);
}

export function isReadable(lesson: RegistryLesson): boolean {
  return lesson.hasBody && lesson.publicationStatus !== "planned" && lesson.publicationStatus !== "archived";
}

/** Previous/next readable lessons in curriculum order. */
export function adjacentLessons(id: string): { prev?: RegistryLesson; next?: RegistryLesson } {
  const readable = registry.lessonOrder.map((x) => registry.lessons[x]!).filter(isReadable);
  const idx = readable.findIndex((l) => l.id === id);
  if (idx === -1) return {};
  return { prev: readable[idx - 1], next: readable[idx + 1] };
}

type Exercise = RegistryLesson["exercises"][number];
let exerciseIndex: Map<string, { exercise: Exercise; lesson: RegistryLesson }> | null = null;

/** Exercise lookup across all lessons (exercise ids are globally unique). */
export function getExercise(id: string): { exercise: Exercise; lesson: RegistryLesson } | undefined {
  if (!exerciseIndex) {
    exerciseIndex = new Map();
    for (const lid of registry.lessonOrder) {
      const lesson = registry.lessons[lid]!;
      for (const exercise of lesson.exercises) exerciseIndex.set(exercise.id, { exercise, lesson });
    }
  }
  return exerciseIndex.get(id);
}

export function allExercises(): { exercise: Exercise; lesson: RegistryLesson }[] {
  getExercise("");
  return [...exerciseIndex!.values()].filter((e) => isReadable(e.lesson));
}

export function getConcept(id: string) {
  return registry.concepts.find((c) => c.id === id);
}

export function getReference(id: string) {
  return registry.references.find((r) => r.id === id);
}

export function getPath(id: string) {
  return registry.paths.find((p) => p.id === id);
}

/** Lessons from other disciplines that reference this lesson or share concepts with it. */
export function crossDisciplinaryLinks(lesson: RegistryLesson): RegistryLesson[] {
  const ids = new Set<string>(lesson.relatedLessons);
  for (const l of Object.values(registry.lessons)) {
    if (l.id !== lesson.id && l.relatedLessons.includes(lesson.id)) ids.add(l.id);
  }
  return [...ids].map((id) => registry.lessons[id]).filter((l): l is RegistryLesson => Boolean(l));
}

export function disciplineStats(disciplineId: string) {
  const lessons = disciplineLessons(disciplineId);
  return {
    total: lessons.length,
    readable: lessons.filter(isReadable).length,
    drafts: lessons.filter((l) => l.publicationStatus === "draft").length,
    published: lessons.filter((l) => l.publicationStatus === "published").length,
    planned: lessons.filter((l) => l.publicationStatus === "planned").length,
  };
}
