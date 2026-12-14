import { describe, expect, it } from "vitest";
import { addDays, computeStreak, daysBetween, isYmd, localDate, weekday } from "@/lib/utils/dates";
import { pickTemplate, planTotals, templateMatchesDate } from "@/lib/domain/planner";

describe("dates", () => {
  it("computes local dates in Asia/Bangkok regardless of server timezone", () => {
    // 2026-12-14T18:30Z is already 01:30 on the 15th in Bangkok (UTC+7)
    expect(localDate("Asia/Bangkok", new Date("2026-12-14T18:30:00Z"))).toBe("2026-12-15");
    expect(localDate("UTC", new Date("2026-12-14T18:30:00Z"))).toBe("2026-12-14");
    expect(localDate("Not/AZone", new Date("2026-12-14T18:30:00Z"))).toBe("2026-12-15");
  });

  it("does calendar arithmetic across month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(daysBetween("2026-12-14", "2027-01-14")).toBe(31);
    expect(weekday("2026-12-14")).toBe(1); // Monday
  });

  it("validates YYYY-MM-DD strictly", () => {
    expect(isYmd("2026-12-14")).toBe(true);
    expect(isYmd("2026-02-30")).toBe(false);
    expect(isYmd("14/12/2026")).toBe(false);
  });

  it("computes streaks, tolerating a not-yet-practised today", () => {
    const today = "2026-12-14";
    expect(computeStreak(["2026-12-12", "2026-12-13", "2026-12-14"], today)).toEqual({ current: 3, longest: 3 });
    expect(computeStreak(["2026-12-12", "2026-12-13"], today)).toEqual({ current: 2, longest: 2 });
    expect(computeStreak(["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-14"], today)).toEqual({ current: 1, longest: 3 });
    expect(computeStreak([], today)).toEqual({ current: 0, longest: 0 });
  });
});

describe("planner", () => {
  const monday = "2026-12-14";
  const saturday = "2026-12-19";

  it("matches recurrence rules", () => {
    expect(templateMatchesDate({ id: "a", recurrence: "daily", recurrenceDays: [] }, saturday)).toBe(true);
    expect(templateMatchesDate({ id: "a", recurrence: "weekdays", recurrenceDays: [] }, monday)).toBe(true);
    expect(templateMatchesDate({ id: "a", recurrence: "weekdays", recurrenceDays: [] }, saturday)).toBe(false);
    expect(templateMatchesDate({ id: "a", recurrence: "custom", recurrenceDays: [6] }, saturday)).toBe(true);
    expect(templateMatchesDate({ id: "a", recurrence: "none", recurrenceDays: [] }, monday)).toBe(false);
  });

  it("prefers the most specific matching template", () => {
    const templates = [
      { id: "daily", recurrence: "daily", recurrenceDays: [] },
      { id: "weekdays", recurrence: "weekdays", recurrenceDays: [] },
      { id: "sat", recurrence: "custom", recurrenceDays: [6] },
    ];
    expect(pickTemplate(templates, monday)?.id).toBe("weekdays");
    expect(pickTemplate(templates, saturday)?.id).toBe("sat");
    expect(pickTemplate(templates, "2026-12-20")?.id).toBe("daily");
  });

  it("totals planned and actual minutes", () => {
    const totals = planTotals([
      { plannedMinutes: 15, actualMinutes: 20, completed: true },
      { plannedMinutes: 25, actualMinutes: null, completed: true },
      { plannedMinutes: 10, actualMinutes: null, completed: false },
    ]);
    expect(totals).toEqual({ planned: 50, actual: 45, completedCount: 2, total: 3, percent: 67 });
  });
});
