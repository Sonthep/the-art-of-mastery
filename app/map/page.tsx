import Link from "next/link";
import { eq } from "drizzle-orm";
import { registry } from "@/lib/content/registry";
import { getDb, schema } from "@/lib/server/db";
import { getContext } from "@/lib/server/user-settings";
import { PageHeader } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { KnowledgeMap, type MapData } from "@/components/map/knowledge-map";

export const metadata = { title: "Knowledge Map" };

function buildMapData(): Omit<MapData, "custom" | "customEdges"> {
  const modules: MapData["modules"] = [];
  const topics: MapData["topics"] = [];
  const refs: MapData["refs"] = [];
  const linkWeights = new Map<string, number>();
  const bump = (a: string, b: string) => {
    if (a === b) return;
    const key = [a, b].sort().join("|");
    linkWeights.set(key, (linkWeights.get(key) ?? 0) + 1);
  };

  for (const d of registry.disciplines) {
    for (const mid of d.moduleIds) {
      const m = registry.modules[mid]!;
      modules.push({ id: m.id, title: m.titleTh, disciplineId: d.id });
      for (const item of m.items) {
        const t = registry.topics[item.topicId];
        if (!t) continue;
        if (item.kind === "ref") {
          refs.push({ moduleId: m.id, topicId: t.id });
          bump(d.id, t.disciplineId);
        } else {
          const lessons = t.lessonIds.map((id) => registry.lessons[id]!).filter(Boolean);
          topics.push({
            id: t.id,
            title: t.titleTh,
            moduleId: m.id,
            disciplineId: d.id,
            lessons: lessons.length,
            published: lessons.filter((l) => l.publicationStatus === "published").length,
          });
        }
      }
    }
  }
  const lessonTopic: Record<string, string> = {};
  for (const l of Object.values(registry.lessons)) {
    lessonTopic[l.id] = l.topicId;
    for (const rd of l.relatedDisciplines) bump(l.disciplineId, rd);
  }
  return {
    disciplines: registry.disciplines.map((d) => ({ id: d.id, title: d.titleTh, number: d.number })),
    modules,
    topics,
    refs,
    disciplineLinks: [...linkWeights.entries()].map(([k, weight]) => {
      const [source, target] = k.split("|") as [string, string];
      return { source, target, weight };
    }),
    concepts: registry.concepts.map((c) => ({ id: c.id, title: c.titleTh, disciplines: c.disciplines })),
    lessonTopic,
  };
}

export default async function MapPage() {
  const { user } = await getContext();
  const db = getDb();
  const [custom, customEdges] = await Promise.all([
    db
      .select({ id: schema.customKnowledgeNodes.id, label: schema.customKnowledgeNodes.label, disciplineId: schema.customKnowledgeNodes.disciplineId })
      .from(schema.customKnowledgeNodes)
      .where(eq(schema.customKnowledgeNodes.userId, user.id))
      .limit(300),
    db
      .select({ id: schema.customKnowledgeEdges.id, source: schema.customKnowledgeEdges.sourceRef, target: schema.customKnowledgeEdges.targetRef, relation: schema.customKnowledgeEdges.relation })
      .from(schema.customKnowledgeEdges)
      .where(eq(schema.customKnowledgeEdges.userId, user.id))
      .limit(1000),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Knowledge Map"
        title="แผนที่ความรู้"
        description="เริ่มจาก 13 ศาสตร์ แล้วขยายทีละชั้น (โหลดแบบค่อยเป็นค่อยไป ไม่แสดงหลายพันโหนดพร้อมกัน) เส้นประทองคือความเชื่อมโยงข้ามศาสตร์ เส้นเขียวคือความเชื่อมโยงที่คุณสร้าง"
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/map/knowledge" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              กราฟองค์ความรู้
            </Link>
            <Link href="/library?tab=mine" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              เพิ่มความรู้ของฉัน
            </Link>
          </div>
        }
      />
      <KnowledgeMap data={{ ...buildMapData(), custom, customEdges }} />
    </div>
  );
}
