import { getDisciplines, publishedLessons, registry } from "@/lib/content/registry";
import { JOURNAL_TYPES } from "@/lib/domain/constants";
import { parseJsonArray } from "@/lib/server/forms";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit";

const PROMPTS: Record<string, string> = {
  daily_reflection: "วันนี้ฉันเรียนรู้อะไร · อะไรได้ผล · พรุ่งนี้จะทำอะไรต่างไป",
  learning: "แนวคิดที่เรียน · อธิบายด้วยคำของตัวเอง · คำถามที่ยังค้าง",
  emotional: "เหตุการณ์ · อารมณ์ที่เกิด (ตั้งชื่อให้ชัด) · ความคิดที่ตามมา · สิ่งที่เลือกทำ",
  decision: "การตัดสินใจ · ทางเลือก · เหตุผล · ความมั่นใจ (%) · ผลที่คาดไว้ · (กลับมาบันทึกผลจริงภายหลัง)",
  creative: "ไอเดีย · ภาพ · คำ · สิ่งที่อยากลองต่อ",
  philosophy: "คำถาม · มุมมองที่ต่างกัน · จุดยืนชั่วคราวของฉัน",
  training: "สิ่งที่ฝึก · ตัวชี้วัด · ข้อสังเกต · ปรับอะไรครั้งหน้า",
  mistake_analysis: "เกิดอะไรขึ้น · สาเหตุราก · อะไรที่ควบคุมได้ · บทเรียน · ระบบป้องกัน",
  insight: "สิ่งที่เพิ่งเข้าใจ · เชื่อมโยงกับอะไร · จะใช้อย่างไร",
};

export function JournalForm({
  action,
  today,
  entry,
  defaultType,
}: {
  action: (form: FormData) => Promise<void>;
  today: string;
  defaultType?: string;
  entry?: {
    id: string;
    entryType: string;
    title: string;
    body: string;
    tags: string;
    entryDate: string;
    disciplineId: string | null;
    lessonId: string | null;
    conceptId: string | null;
  };
}) {
  const type = entry?.entryType ?? defaultType ?? "daily_reflection";
  return (
    <form action={action} className="flex flex-col gap-4">
      {entry ? <input type="hidden" name="id" value={entry.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="ประเภทบันทึก" htmlFor="entryType">
          <Select id="entryType" name="entryType" defaultValue={type}>
            {JOURNAL_TYPES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.labelTh} · {t.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="วันที่" htmlFor="entryDate">
          <Input id="entryDate" name="entryDate" type="date" required defaultValue={entry?.entryDate ?? today} />
        </Field>
        <Field label="แท็ก (คั่นด้วยจุลภาค)" htmlFor="tags">
          <Input id="tags" name="tags" maxLength={400} defaultValue={entry ? parseJsonArray(entry.tags).join(", ") : ""} />
        </Field>
      </div>
      <Field label="หัวข้อ" htmlFor="title">
        <Input id="title" name="title" required maxLength={200} defaultValue={entry?.title ?? ""} />
      </Field>
      <Field label="เนื้อหา (Markdown)" htmlFor="body" hint={`แนวคำถาม: ${PROMPTS[type] ?? ""}`}>
        <Textarea id="body" name="body" rows={14} maxLength={100000} defaultValue={entry?.body ?? ""} className="font-serif text-[15px]" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="ศาสตร์" htmlFor="disciplineId">
          <Select id="disciplineId" name="disciplineId" defaultValue={entry?.disciplineId ?? ""}>
            <option value="">—</option>
            {getDisciplines().map((d) => (
              <option key={d.id} value={d.id}>{d.titleTh}</option>
            ))}
          </Select>
        </Field>
        <Field label="บทเรียน" htmlFor="lessonId">
          <Select id="lessonId" name="lessonId" defaultValue={entry?.lessonId ?? ""}>
            <option value="">—</option>
            {publishedLessons().map((l) => (
              <option key={l.id} value={l.id}>{l.titleTh}</option>
            ))}
          </Select>
        </Field>
        <Field label="แนวคิด" htmlFor="conceptId">
          <Select id="conceptId" name="conceptId" defaultValue={entry?.conceptId ?? ""}>
            <option value="">—</option>
            {registry.concepts.map((c) => (
              <option key={c.id} value={c.id}>{c.titleTh}</option>
            ))}
          </Select>
        </Field>
      </div>
      <div>
        <SubmitButton>{entry ? "บันทึกการแก้ไข" : "บันทึก"}</SubmitButton>
      </div>
    </form>
  );
}
