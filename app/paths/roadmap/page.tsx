import Link from "next/link";
import { CheckCircle2, Circle, CircleDot } from "lucide-react";
import { getDiscipline, isReadable, registry } from "@/lib/content/registry";
import { enforcedPrerequisites, neighbourhood, prerequisiteChain, recommendedPrerequisites, relatedEdges } from "@/lib/learning/graph";
import { BRIEF_DISCIPLINE_PHASE, PHASES } from "@/lib/learning/phases";
import { availablePaths, getLessonGraph, learning, LEARNING_STATUS_LABEL } from "@/lib/learning/runtime";
import { progressOf, readinessOf, type LearnerState } from "@/lib/learning/state";
import { activePath, loadLearner } from "@/lib/server/learning";
import { getContext } from "@/lib/server/user-settings";
import { addGoal, removeGoal, setActivePath } from "@/lib/actions/learning";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Select } from "@/components/ui/form";
import { Notice, PageHeader, ProgressBar } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit";
import { ReadinessBadge, RELATION_LABEL } from "@/components/learning/readiness-badge";

export const metadata = { title: "Learning Roadmap" };

const VIEWS = [
  { key: "roadmap", label: "Roadmap" },
  { key: "tree", label: "Skill Tree" },
  { key: "list", label: "List" },
  { key: "dependency", label: "Dependency" },
] as const;
type View = (typeof VIEWS)[number]["key"];

function ProgressIcon({ state, id }: { state: LearnerState; id: string }) {
  const p = progressOf(state, id);
  if (p === "completed") return <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="เรียนจบแล้ว" />;
  if (p === "in_progress") return <CircleDot className="size-4 shrink-0 text-accent" aria-label="กำลังเรียน" />;
  return <Circle className="size-4 shrink-0 text-muted/60" aria-label="ยังไม่เริ่ม" />;
}

function lessonHref(id: string) {
  const l = registry.lessons[id]!;
  return isReadable(l) ? `/lessons/${id}` : `/curriculum/${l.disciplineId}#${l.topicId}`;
}

export default async function RoadmapPage({ searchParams }: { searchParams: Promise<{ view?: string; focus?: string; d?: string }> }) {
  const sp = await searchParams;
  const view: View = VIEWS.some((v) => v.key === sp.view) ? (sp.view as View) : "roadmap";
  const { user } = await getContext();
  const { state, goals, goalRows } = await loadLearner(user.id);
  const graph = getLessonGraph();
  const path = activePath(goals.pathKey);
  const paths = availablePaths();
  const lessons = registry.lessonOrder.map((id) => registry.lessons[id]!);
  const completedIds = new Set([...state.progress.entries()].filter(([, p]) => p === "completed").map(([id]) => id));

  // Current position: the most recently touched in-progress lesson, else the next step of the active path.
  const nextPathStep = path?.lessonIds.find((id) => progressOf(state, id) !== "completed") ?? null;
  const currentDiscipline = nextPathStep ? registry.lessons[nextPathStep]?.disciplineId : undefined;
  const currentPhase = currentDiscipline ? (BRIEF_DISCIPLINE_PHASE[currentDiscipline] ?? 1) : 1;
  const pathDone = path ? path.lessonIds.filter((id) => completedIds.has(id)).length : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/paths" className="hover:text-text">เส้นทางการเรียน</Link> / แผนที่การเรียน
      </nav>
      <PageHeader
        eyebrow="Mastery Roadmap"
        title="แผนที่การเรียน"
        description="ภาพรวมจากรากฐานสู่การบูรณาการ — ระยะ (phase) เป็นคำแนะนำ ไม่ใช่การล็อก เรียนหลายศาสตร์พร้อมกันได้ และกลับมาเติมพื้นฐานได้เสมอ"
      />

      {learning.status !== "complete" ? (
        <div className="mb-6">
          <Notice tone="warning">
            {learning.status === "unavailable" ? (
              <>
                {LEARNING_STATUS_LABEL.unavailable} · การจัดศาสตร์เข้าระยะใช้ตาม brief ชั่วคราว และความสัมพันธ์ที่แสดงมาจากบทเรียนต้นฉบับ
                (ควรเรียนก่อน/บทที่เกี่ยวข้อง) จนกว่าข้อมูลหลักสูตรที่ตรวจทานแล้วจะถูกนำเข้า
              </>
            ) : (
              <>
                {LEARNING_STATUS_LABEL[learning.status]} · ตรวจแล้ว {learning.counts.audited} จาก {learning.counts.discovered} บท — บทที่ยังไม่ได้ตรวจแสดงความสัมพันธ์จากบทเรียนต้นฉบับ
                (ควรเรียนก่อน/บทที่เกี่ยวข้อง) และใช้การจัดระยะตาม brief ชั่วคราวเมื่อเส้นทางไม่ได้ระบุระยะ
              </>
            )}
          </Notice>
        </div>
      ) : null}

      <div className="mb-6 grid gap-4 md:grid-cols-[1fr_auto]">
        <Card>
          <CardBody className="flex flex-col gap-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted">ระยะปัจจุบัน:</span>
              <Badge tone="accent">
                Phase {currentPhase} · {PHASES[currentPhase - 1]!.titleTh}
              </Badge>
              {nextPathStep ? (
                <span className="text-xs text-muted">
                  ตำแหน่งถัดไป:{" "}
                  <Link href={lessonHref(nextPathStep)} className="text-accent underline-offset-4 hover:underline">
                    {registry.lessons[nextPathStep]?.titleTh}
                  </Link>
                </span>
              ) : null}
            </div>
            {path ? (
              <div>
                <p className="mb-1 text-xs text-muted">
                  ความคืบหน้าเส้นทาง “{path.title}” {pathDone}/{path.lessonIds.length}
                </p>
                <ProgressBar value={(pathDone / Math.max(1, path.lessonIds.length)) * 100} label={`ความคืบหน้าเส้นทาง ${path.title}`} />
              </div>
            ) : null}
          </CardBody>
        </Card>
        <form action={setActivePath} className="flex items-end gap-2">
          <label className="flex flex-col gap-1 text-xs text-muted">
            เส้นทางที่ใช้แนะนำ
            <Select name="pathKey" defaultValue={path?.key ?? ""} aria-label="เลือกเส้นทาง">
              {paths.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.title}
                </option>
              ))}
            </Select>
          </label>
          <SubmitButton size="sm">ใช้เส้นทางนี้</SubmitButton>
        </form>
      </div>

      <nav aria-label="มุมมองแผนที่การเรียน" className="mb-6 flex flex-wrap gap-1.5">
        {VIEWS.map((v) => (
          <Link
            key={v.key}
            aria-current={v.key === view ? "page" : undefined}
            href={`/paths/roadmap?view=${v.key}${sp.focus ? `&focus=${encodeURIComponent(sp.focus)}` : ""}`}
            className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${v.key === view ? "border-accent/60 bg-accent/10 text-accent" : "border-border text-muted hover:text-text"}`}
          >
            {v.label}
          </Link>
        ))}
      </nav>

      {view === "roadmap" ? (
        <ol className="flex flex-col gap-4">
          {PHASES.map((ph) => {
            const disciplineIds = Object.entries(BRIEF_DISCIPLINE_PHASE)
              .filter(([, p]) => p === ph.phase)
              .map(([d]) => d);
            return (
              <li key={ph.phase}>
                <Card className={ph.phase === currentPhase ? "border-accent/50" : undefined}>
                  <CardHeader title={`Phase ${ph.phase} — ${ph.title} · ${ph.titleTh}`} description={ph.purpose} />
                  <CardBody className="grid gap-3 sm:grid-cols-2">
                    {disciplineIds.map((d) => {
                      const disc = getDiscipline(d);
                      const ls = lessons.filter((l) => l.disciplineId === d && isReadable(l));
                      const done = ls.filter((l) => completedIds.has(l.id)).length;
                      const level1 = ls.filter((l) => l.level === 1);
                      const level1Done = level1.filter((l) => completedIds.has(l.id)).length;
                      return (
                        <Link key={d} href={`/curriculum/${d}`} className="rounded-xl border border-border/80 bg-bg/40 px-4 py-3 hover:border-accent/40">
                          <p className="text-sm font-medium text-text">{disc?.titleTh}</p>
                          <p className="mt-0.5 text-[11px] text-muted">
                            จบแล้ว {done}/{ls.length} บท · พื้นฐาน (ระดับ 1) {level1Done}/{level1.length}
                          </p>
                          <ProgressBar value={(done / Math.max(1, ls.length)) * 100} className="mt-2" label={`ความคืบหน้า ${disc?.titleTh ?? d}`} />
                        </Link>
                      );
                    })}
                  </CardBody>
                </Card>
              </li>
            );
          })}
        </ol>
      ) : null}

      {view === "tree" ? (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-muted">โครงสร้างทักษะจริงของหลักสูตร: ศาสตร์ → โมดูล → หัวข้อ → บทเรียน (เลือกศาสตร์เพื่อเปิดทีละกิ่ง)</p>
          {registry.disciplines.map((d) =>
            sp.d !== d.id ? (
              <Link
                key={d.id}
                href={`/paths/roadmap?view=tree&d=${encodeURIComponent(d.id)}`}
                className="flex items-center justify-between rounded-xl border border-border/80 bg-surface/80 px-4 py-3 text-sm font-medium text-text hover:border-accent/40"
              >
                <span>
                  {d.titleTh}{" "}
                  <span className="text-xs text-muted">
                    ({lessons.filter((l) => l.disciplineId === d.id && completedIds.has(l.id)).length}/{lessons.filter((l) => l.disciplineId === d.id).length})
                  </span>
                </span>
                <span aria-hidden="true" className="text-muted">▸</span>
              </Link>
            ) : (
            <section key={d.id} aria-label={d.titleTh} className="rounded-xl border border-accent/40 bg-surface/80 px-4 py-3">
              <Link href="/paths/roadmap?view=tree" className="flex items-center justify-between text-sm font-medium text-text hover:text-accent">
                <span>
                  {d.titleTh}{" "}
                  <span className="text-xs text-muted">
                    ({lessons.filter((l) => l.disciplineId === d.id && completedIds.has(l.id)).length}/{lessons.filter((l) => l.disciplineId === d.id).length})
                  </span>
                </span>
                <span aria-hidden="true" className="text-muted">▾</span>
              </Link>
              <ul className="mt-2 flex flex-col gap-2 border-l border-border pl-4">
                {d.moduleIds.map((mid) => {
                  const m = registry.modules[mid]!;
                  return (
                    <li key={mid}>
                      <details open>
                        <summary className="cursor-pointer text-sm text-text/90">{m.titleTh}</summary>
                        <ul className="mt-1.5 flex flex-col gap-1.5 border-l border-border/70 pl-4">
                          {m.items.map((it) => {
                            const t = registry.topics[it.topicId];
                            if (!t) return null;
                            if (it.kind === "ref")
                              return (
                                <li key={`ref:${it.topicId}`} className="text-xs text-muted">
                                  ↗ {t.titleTh} (อยู่ในศาสตร์ {getDiscipline(t.disciplineId)?.titleTh})
                                </li>
                              );
                            return (
                              <li key={t.id}>
                                <p className="text-xs font-medium text-muted">{t.titleTh}</p>
                                <ul className="mt-1 flex flex-col gap-1">
                                  {t.lessonIds.map((lid) => (
                                    <li key={lid} className="flex items-center gap-2 text-sm">
                                      <ProgressIcon state={state} id={lid} />
                                      <Link href={lessonHref(lid)} className="text-text hover:text-accent">
                                        {registry.lessons[lid]?.titleTh}
                                      </Link>
                                      {enforcedPrerequisites(graph, lid).length ? <Badge tone="warning">มีพื้นฐานบังคับ</Badge> : null}
                                    </li>
                                  ))}
                                </ul>
                              </li>
                            );
                          })}
                        </ul>
                      </details>
                    </li>
                  );
                })}
              </ul>
            </section>
            ),
          )}
        </div>
      ) : null}

      {view === "list" ? (
        <div className="flex flex-col gap-6">
          {path ? (
            <Card>
              <CardHeader title={`ลำดับที่แนะนำ — ${path.title}`} description="เรียงตามเส้นทางที่เลือก พร้อมเหตุผลและความพร้อมของคุณ ลำดับเป็นคำแนะนำ ไม่บังคับ" />
              <CardBody>
                <ol className="flex flex-col gap-2">
                  {(paths.find((p) => p.key === path.key)?.steps ?? []).map((s, i) => {
                    const l = registry.lessons[s.lessonId];
                    if (!l) return null;
                    const r = readinessOf(graph, state, l.id);
                    return (
                      <li key={l.id} className="flex items-start gap-3 rounded-lg border border-border/70 bg-bg/40 px-3 py-2.5">
                        <span className="mt-0.5 font-mono text-xs text-muted">{i + 1}</span>
                        <ProgressIcon state={state} id={l.id} />
                        <div className="min-w-0 flex-1">
                          <Link href={lessonHref(l.id)} className="text-sm text-text hover:text-accent">
                            {l.titleTh}
                          </Link>
                          <p className="text-[11px] text-muted">{getDiscipline(l.disciplineId)?.titleTh}</p>
                          {s.reason ? <p className="mt-0.5 text-xs text-muted">{s.reason}</p> : null}
                        </div>
                        <ReadinessBadge readiness={r.readiness} />
                      </li>
                    );
                  })}
                </ol>
              </CardBody>
            </Card>
          ) : null}
          <Card>
            <CardHeader title="เป้าหมายและความสนใจ · Goals & Interests" description="ใช้ปรับคำแนะนำ — ไม่จำกัดสิ่งที่คุณเลือกเรียน" />
            <CardBody className="flex flex-col gap-3 text-sm">
              <ul className="flex flex-col gap-1.5">
                {goalRows
                  .filter((g) => g.goalType !== "path")
                  .map((g) => (
                    <li key={g.id} className="flex items-center justify-between gap-2 rounded-lg border border-border/70 px-3 py-2">
                      <span>
                        <Badge>{g.goalType === "lesson" ? "บทเป้าหมาย" : g.goalType === "interest" ? "สนใจ" : "โฟกัสศาสตร์"}</Badge>{" "}
                        {g.goalType === "lesson" ? registry.lessons[g.targetId]?.titleTh : getDiscipline(g.targetId)?.titleTh}
                      </span>
                      <form action={removeGoal}>
                        <input type="hidden" name="id" value={g.id} />
                        <SubmitButton size="sm" variant="ghost">
                          นำออก
                        </SubmitButton>
                      </form>
                    </li>
                  ))}
              </ul>
              <form action={addGoal} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="goalType" value="interest" />
                <label className="flex flex-col gap-1 text-xs text-muted">
                  เพิ่มศาสตร์ที่สนใจ
                  <Select name="targetId" aria-label="ศาสตร์ที่สนใจ">
                    {registry.disciplines.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.titleTh}
                      </option>
                    ))}
                  </Select>
                </label>
                <SubmitButton size="sm">เพิ่ม</SubmitButton>
              </form>
              <p className="text-xs text-muted">ตั้งบทเรียนเป็นเป้าหมายได้จากปุ่ม “ตั้งเป็นเป้าหมาย” ในหน้าบทเรียน</p>
            </CardBody>
          </Card>
        </div>
      ) : null}

      {view === "dependency" ? <DependencyView focus={sp.focus} state={state} /> : null}
    </div>
  );
}

function DependencyView({ focus, state }: { focus?: string; state: LearnerState }) {
  const graph = getLessonGraph();
  const lesson = focus ? registry.lessons[focus] : undefined;
  return (
    <div className="flex flex-col gap-4">
      <form method="get" className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="view" value="dependency" />
        <label className="flex flex-col gap-1 text-xs text-muted">
          บทเรียนเป้าหมาย
          <Select name="focus" defaultValue={lesson?.id ?? ""} aria-label="เลือกบทเรียน" className="max-w-[80vw]">
            <option value="">— เลือกบทเรียน —</option>
            {registry.disciplines.map((d) => (
              <optgroup key={d.id} label={d.titleTh}>
                {registry.lessonOrder
                  .map((id) => registry.lessons[id]!)
                  .filter((l) => l.disciplineId === d.id)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.titleTh}
                    </option>
                  ))}
              </optgroup>
            ))}
          </Select>
        </label>
        <button type="submit" className="h-8 rounded-lg border border-border px-3 text-xs text-text hover:border-accent/50">
          แสดง
        </button>
      </form>
      {!lesson ? (
        <p className="text-sm text-muted">เลือกบทเรียนเพื่อดูความรู้ที่ต้องเตรียมก่อนและบทที่ต่อยอด (แสดงเฉพาะเพื่อนบ้านใกล้เคียงเพื่อให้อ่านง่าย)</p>
      ) : (
        <DependencyDetail lessonId={lesson.id} state={state} graph={graph} />
      )}
    </div>
  );
}

function DependencyDetail({ lessonId, state, graph }: { lessonId: string; state: LearnerState; graph: ReturnType<typeof getLessonGraph> }) {
  const lesson = registry.lessons[lessonId]!;
  const readiness = readinessOf(graph, state, lessonId);
  const chain = prerequisiteChain(graph, lessonId);
  const recommended = recommendedPrerequisites(graph, lessonId);
  const onward = relatedEdges(graph, lessonId, ["advanced_continuation", "practical_application"]).filter((e) => e.source === lessonId);
  const side = relatedEdges(graph, lessonId, ["complementary_lesson", "cross_disciplinary_connection"]);
  const dependents = (graph.outgoing.get(lessonId) ?? []).filter((e) => e.type === "required_prerequisite" || e.type === "recommended_prerequisite");
  const n = neighbourhood(graph, lessonId, 1);
  const Row = ({ id, reason, tag }: { id: string; reason?: string; tag?: string }) => (
    <li className="flex items-start gap-2 rounded-lg border border-border/70 bg-bg/40 px-3 py-2">
      <ProgressIcon state={state} id={id} />
      <div className="min-w-0">
        <Link href={lessonHref(id)} className="text-sm text-text hover:text-accent">
          {registry.lessons[id]?.titleTh}
        </Link>
        {tag ? <Badge className="ml-2">{tag}</Badge> : null}
        {reason ? <p className="mt-0.5 text-xs text-muted">{reason}</p> : null}
      </div>
    </li>
  );
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1.2fr_1fr]">
      <Card>
        <CardHeader title="ต้องเตรียมก่อน" description="พื้นฐานบังคับ (ตามลำดับ) และบทที่ควรเรียนก่อน" />
        <CardBody>
          <ul className="flex flex-col gap-2">
            {chain.map((id) => (
              <Row key={id} id={id} tag="บังคับ" reason={graph.edges.find((e) => e.source === id && e.enforced)?.reason} />
            ))}
            {recommended.map((e) => (
              <Row key={e.source} id={e.source} tag={RELATION_LABEL[e.type]} reason={e.reason} />
            ))}
            {chain.length + recommended.length === 0 ? <li className="text-xs text-muted">ไม่มีข้อมูลพื้นฐานที่ต้องเตรียม</li> : null}
          </ul>
        </CardBody>
      </Card>
      <Card className="border-accent/40">
        <CardHeader title={lesson.titleTh} description={getDiscipline(lesson.disciplineId)?.titleTh} action={<ReadinessBadge readiness={readiness.readiness} />} />
        <CardBody className="flex flex-col gap-3 text-xs text-muted">
          <p>{readiness.explanation}</p>
          <p>เพื่อนบ้านในกราฟ: {n.nodes.length - 1} บท · ความสัมพันธ์ {n.edges.length} เส้น</p>
          {side.length ? (
            <ul className="flex flex-col gap-2">
              {side.map((e) => {
                const other = e.source === lessonId ? e.target : e.source;
                return <Row key={`${e.type}:${other}`} id={other} tag={RELATION_LABEL[e.type]} reason={e.reason} />;
              })}
            </ul>
          ) : null}
          <Link href={lessonHref(lessonId)} className="text-accent hover:underline">
            เปิดบทเรียน →
          </Link>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="ต่อยอดไปสู่" description="บทที่ใช้บทนี้เป็นพื้นฐาน หรือนำไปประยุกต์" />
        <CardBody>
          <ul className="flex flex-col gap-2">
            {onward.map((e) => (
              <Row key={`${e.type}:${e.target}`} id={e.target} tag={RELATION_LABEL[e.type]} reason={e.reason} />
            ))}
            {dependents.map((e) => (
              <Row key={`dep:${e.target}`} id={e.target} tag={e.enforced ? "ต้องใช้บทนี้" : "ควรเรียนบทนี้ก่อน"} reason={e.reason} />
            ))}
            {onward.length + dependents.length === 0 ? <li className="text-xs text-muted">ยังไม่มีข้อมูลบทต่อยอด</li> : null}
          </ul>
        </CardBody>
      </Card>
    </div>
  );
}
