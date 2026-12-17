import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Static guard: the lesson-level engine (0–6) must never read, write or convert the
// discipline-level mastery tables (0–5). The two scales are kept separate by policy.
const ENGINE_FILES = [
  "lib/learning",
  "lib/server/learning.ts",
  "lib/actions/learning.ts",
  "components/learning",
  "app/paths/roadmap",
  "app/map/knowledge",
  "app/lessons/[lessonId]/assess",
];

function files(p: string): string[] {
  const full = join(process.cwd(), p);
  if (statSync(full).isFile()) return [full];
  return readdirSync(full, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.tsx?$/.test(e.name))
    .map((e) => join(e.parentPath, e.name));
}

describe("policy: discipline mastery (0–5) stays separate from lesson mastery (0–6)", () => {
  it("engine code does not touch masteryAssessments / masteryEvidence", () => {
    for (const f of ENGINE_FILES.flatMap(files)) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(/masteryAssessments|masteryEvidence|mastery_assessments|mastery_evidence|getLatestMastery/);
    }
  });

  it("declaring prior experience writes only a readiness override (no evidence row)", () => {
    const src = readFileSync(join(process.cwd(), "lib/actions/learning.ts"), "utf8");
    const body = src.slice(src.indexOf("export async function declarePriorExperience"), src.indexOf("export async function clearReadinessOverride"));
    expect(body).toMatch(/readinessOverrides/);
    expect(body).not.toMatch(/learningEvidence/);
  });
});
