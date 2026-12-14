/**
 * Deterministic spaced-repetition scheduling.
 *
 * A card sits on a step of a fixed interval ladder (default 1,3,7,14,30,60,90,180 days).
 * No randomness, no hidden ease factors: the same inputs always produce the same schedule.
 *
 *   again → back to step 0 (counted as a lapse if the card had progressed)
 *   hard  → stay on the current step
 *   good  → advance one step
 *   easy  → advance two steps
 */
import { addDays } from "@/lib/utils/dates";
import { DEFAULT_REVIEW_INTERVALS, type ReviewRating } from "./constants";

export interface CardState {
  stepIndex: number;
  intervalDays: number;
  reviewCount: number;
  lapses: number;
}

export interface ScheduleResult extends CardState {
  dueDate: string;
}

export function normalizeIntervals(input: unknown): number[] {
  if (!Array.isArray(input)) return [...DEFAULT_REVIEW_INTERVALS];
  const nums = input
    .map((x) => (typeof x === "number" ? x : Number(x)))
    .filter((x) => Number.isInteger(x) && x > 0 && x <= 3650);
  const unique = [...new Set(nums)].sort((a, b) => a - b);
  return unique.length > 0 ? unique : [...DEFAULT_REVIEW_INTERVALS];
}

export function parseIntervals(json: string | null | undefined): number[] {
  if (!json) return [...DEFAULT_REVIEW_INTERVALS];
  try {
    return normalizeIntervals(JSON.parse(json));
  } catch {
    return [...DEFAULT_REVIEW_INTERVALS];
  }
}

function clampStep(step: number, intervals: number[]): number {
  return Math.min(Math.max(0, step), intervals.length - 1);
}

export function nextStep(stepIndex: number, rating: ReviewRating, intervals: number[]): number {
  const s = clampStep(stepIndex, intervals);
  switch (rating) {
    case "again":
      return 0;
    case "hard":
      return s;
    case "good":
      return clampStep(s + 1, intervals);
    case "easy":
      return clampStep(s + 2, intervals);
  }
}

export function schedule(
  card: CardState,
  rating: ReviewRating,
  today: string,
  intervals: number[] = DEFAULT_REVIEW_INTERVALS,
): ScheduleResult {
  const ladder = normalizeIntervals(intervals);
  const step = nextStep(card.stepIndex, rating, ladder);
  const intervalDays = ladder[step]!;
  const lapsed = rating === "again" && (card.stepIndex > 0 || card.reviewCount > 0);
  return {
    stepIndex: step,
    intervalDays,
    reviewCount: card.reviewCount + 1,
    lapses: card.lapses + (lapsed ? 1 : 0),
    dueDate: addDays(today, intervalDays),
  };
}

/** Initial state for a newly created card: first review after the first interval. */
export function initialCard(today: string, intervals: number[] = DEFAULT_REVIEW_INTERVALS): ScheduleResult {
  const ladder = normalizeIntervals(intervals);
  return { stepIndex: 0, intervalDays: ladder[0]!, reviewCount: 0, lapses: 0, dueDate: addDays(today, ladder[0]!) };
}

/** Preview of the interval each rating would produce, for button labels. */
export function previewIntervals(card: CardState, intervals: number[]): Record<ReviewRating, number> {
  const ladder = normalizeIntervals(intervals);
  return {
    again: ladder[nextStep(card.stepIndex, "again", ladder)]!,
    hard: ladder[nextStep(card.stepIndex, "hard", ladder)]!,
    good: ladder[nextStep(card.stepIndex, "good", ladder)]!,
    easy: ladder[nextStep(card.stepIndex, "easy", ladder)]!,
  };
}
