import Link from "next/link";
import { createJournalEntry } from "@/lib/actions/journal";
import { getContext } from "@/lib/server/user-settings";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { JournalForm } from "@/components/journal/journal-form";

export const metadata = { title: "New journal entry" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function NewJournalPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { today } = await getContext();
  const type = typeof sp.type === "string" ? sp.type : undefined;
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/journal" className="hover:text-text">บันทึก</Link> / ใหม่
      </nav>
      <PageHeader title="บันทึกใหม่" />
      <Card>
        <CardBody>
          <JournalForm action={createJournalEntry} today={today} defaultType={type} />
        </CardBody>
      </Card>
    </div>
  );
}
