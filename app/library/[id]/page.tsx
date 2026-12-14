import Link from "next/link";
import { notFound } from "next/navigation";
import { getConcept, getDiscipline, getLesson, getReference, isReadable } from "@/lib/content/registry";
import { renderUserMarkdown } from "@/lib/content/user-markdown";
import { EPISTEMIC_TYPES, KNOWLEDGE_CATEGORIES } from "@/lib/domain/constants";
import { getBookmarkSet } from "@/lib/server/data";
import { getContext } from "@/lib/server/user-settings";
import { Badge, VerificationBadge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader, Prose } from "@/components/ui/misc";
import { BookmarkToggle } from "@/components/knowledge/bookmark-toggle";
import { EdgesPanel } from "@/components/knowledge/edges";

export default async function ConceptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const concept = getConcept(id);
  if (!concept) notFound();
  const { user } = await getContext();
  const bookmarks = await getBookmarkSet(user.id, "concept");
  const epistemic = EPISTEMIC_TYPES.find((e) => e.key === concept.epistemicType);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/library" className="hover:text-text">คลังความรู้</Link> / {concept.titleTh}
      </nav>
      <PageHeader
        eyebrow={KNOWLEDGE_CATEGORIES.find((c) => c.key === concept.category)?.labelTh}
        title={concept.titleTh}
        description={concept.title}
        actions={<BookmarkToggle targetType="concept" targetId={concept.id} initial={bookmarks.has(concept.id)} />}
      />
      <div className="mb-6 flex flex-wrap gap-2">
        <Badge tone="info">{epistemic?.labelTh} · {epistemic?.label}</Badge>
        {concept.disciplines.map((d) => (
          <Link key={d} href={`/curriculum/${d}`}>
            <Badge>{getDiscipline(d)?.titleTh ?? d}</Badge>
          </Link>
        ))}
        {concept.tags.map((t) => (
          <Badge key={t}>#{t}</Badge>
        ))}
      </div>
      <div className="flex flex-col gap-6">
        <Card>
          <CardBody>
            <p className="font-serif text-lg leading-relaxed text-text">{concept.summary}</p>
            {concept.body ? <Prose html={renderUserMarkdown(concept.body)} className="mt-4" /> : null}
          </CardBody>
        </Card>

        {concept.relatedLessons.length > 0 || concept.relatedConcepts.length > 0 ? (
          <Card>
            <CardHeader title="ความเชื่อมโยงในหลักสูตร" />
            <CardBody className="flex flex-col gap-3">
              {concept.relatedLessons.map((lid) => {
                const l = getLesson(lid);
                if (!l) return null;
                return (
                  <Link key={lid} href={isReadable(l) ? `/lessons/${lid}` : `/curriculum/${l.disciplineId}#${l.topicId}`} className="flex items-center justify-between text-sm hover:text-accent">
                    <span>{l.titleTh}</span>
                    <span className="text-[11px] text-muted">{getDiscipline(l.disciplineId)?.titleTh}{isReadable(l) ? "" : " · วางแผน"}</span>
                  </Link>
                );
              })}
              <div className="flex flex-wrap gap-2">
                {concept.relatedConcepts.map((cid) => {
                  const c = getConcept(cid);
                  return c ? (
                    <Link key={cid} href={`/library/${cid}`} className="rounded-full border border-border px-3 py-1 text-xs text-muted hover:border-accent/50 hover:text-text">
                      {c.titleTh}
                    </Link>
                  ) : null;
                })}
              </div>
            </CardBody>
          </Card>
        ) : null}

        {concept.references.length > 0 ? (
          <Card>
            <CardHeader title="แหล่งอ้างอิง" />
            <CardBody className="flex flex-col gap-2">
              {concept.references.map((rid) => {
                const r = getReference(rid);
                return r ? (
                  <div key={rid} className="flex items-start justify-between gap-3 text-xs">
                    <span>
                      <span className="text-text">{r.title}</span>
                      <span className="block text-muted">{[r.author, r.year].filter(Boolean).join(" · ")}</span>
                    </span>
                    <VerificationBadge status={r.verificationStatus} />
                  </div>
                ) : null;
              })}
            </CardBody>
          </Card>
        ) : null}

        <Card>
          <CardHeader title="ความเชื่อมโยงของฉัน" description="เชื่อมแนวคิดนี้กับความรู้ บทเรียน หรือศาสตร์อื่น — แสดงในแผนที่ความรู้" />
          <CardBody>
            <EdgesPanel userId={user.id} nodeRef={`concept:${concept.id}`} returnTo={`/library/${concept.id}`} />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
