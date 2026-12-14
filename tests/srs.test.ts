import { describe, expect, it } from "vitest";
import { initialCard, nextStep, normalizeIntervals, parseIntervals, previewIntervals, schedule } from "@/lib/domain/srs";

const ladder = [1, 3, 7, 14, 30, 60, 90, 180];
const today = "2026-12-14";

describe("spaced repetition scheduling", () => {
  it("creates new cards due after the first interval", () => {
    expect(initialCard(today, ladder)).toEqual({ stepIndex: 0, intervalDays: 1, reviewCount: 0, lapses: 0, dueDate: "2026-12-15" });
  });

  it("moves along the ladder deterministically", () => {
    const card = { stepIndex: 2, intervalDays: 7, reviewCount: 3, lapses: 0 };
    expect(schedule(card, "good", today, ladder)).toMatchObject({ stepIndex: 3, intervalDays: 14, dueDate: "2026-12-28", reviewCount: 4 });
    expect(schedule(card, "easy", today, ladder)).toMatchObject({ stepIndex: 4, intervalDays: 30 });
    expect(schedule(card, "hard", today, ladder)).toMatchObject({ stepIndex: 2, intervalDays: 7 });
    expect(schedule(card, "again", today, ladder)).toMatchObject({ stepIndex: 0, intervalDays: 1, lapses: 1 });
  });

  it("is a pure function (same input, same output)", () => {
    const card = { stepIndex: 1, intervalDays: 3, reviewCount: 1, lapses: 0 };
    expect(schedule(card, "good", today, ladder)).toEqual(schedule(card, "good", today, ladder));
  });

  it("caps at the last step", () => {
    const card = { stepIndex: 7, intervalDays: 180, reviewCount: 10, lapses: 0 };
    expect(schedule(card, "easy", today, ladder)).toMatchObject({ stepIndex: 7, intervalDays: 180, dueDate: "2027-06-12" });
  });

  it("does not count a lapse for a brand-new card", () => {
    expect(schedule({ stepIndex: 0, intervalDays: 1, reviewCount: 0, lapses: 0 }, "again", today, ladder).lapses).toBe(0);
  });

  it("handles a step index beyond a shortened ladder", () => {
    expect(nextStep(7, "hard", [1, 2, 4])).toBe(2);
    expect(schedule({ stepIndex: 7, intervalDays: 180, reviewCount: 5, lapses: 0 }, "good", today, [1, 2, 4]).intervalDays).toBe(4);
  });

  it("sanitizes custom intervals", () => {
    expect(normalizeIntervals([7, 1, 3, 3, -2, "x", 1.5])).toEqual([1, 3, 7]);
    expect(normalizeIntervals([])).toEqual(ladder);
    expect(parseIntervals("not json")).toEqual(ladder);
    expect(parseIntervals("[2,5,10]")).toEqual([2, 5, 10]);
  });

  it("previews intervals for each rating", () => {
    expect(previewIntervals({ stepIndex: 1, intervalDays: 3, reviewCount: 2, lapses: 0 }, ladder)).toEqual({ again: 1, hard: 3, good: 7, easy: 14 });
  });
});
