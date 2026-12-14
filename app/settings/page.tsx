import { Download } from "lucide-react";
import { TRAINING_TYPES } from "@/lib/domain/constants";
import { saveSettings } from "@/lib/actions/settings";
import { getContext } from "@/lib/server/user-settings";
import { getEnv } from "@/lib/server/env";
import { WEEKDAYS } from "@/lib/utils/dates";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { Notice, PageHeader } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit";
import { RestorePanel } from "@/components/settings/restore-panel";

export const metadata = { title: "Settings" };

const TIMEZONES = ["Asia/Bangkok", "Asia/Singapore", "Asia/Tokyo", "Asia/Kolkata", "Europe/London", "Europe/Berlin", "America/New_York", "America/Los_Angeles", "Australia/Sydney", "UTC"];

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function SettingsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { user, settings } = await getContext();
  const env = getEnv();
  const template = [...settings.trainingTemplate, ...Array.from({ length: Math.max(0, 6 - settings.trainingTemplate.length) }, () => null)];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader eyebrow="Settings" title="ตั้งค่า" description={`บัญชี ${user.email}`} />
      {sp.saved === "1" ? (
        <div className="mb-6">
          <Notice tone="success">บันทึกการตั้งค่าแล้ว</Notice>
        </div>
      ) : null}

      <form action={saveSettings} className="flex flex-col gap-6">
        <Card>
          <CardHeader title="ทั่วไป" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="ชื่อที่แสดง" htmlFor="displayName">
              <Input id="displayName" name="displayName" maxLength={100} defaultValue={user.displayName ?? ""} />
            </Field>
            <Field label="ธีม" htmlFor="theme">
              <Select id="theme" name="theme" defaultValue={settings.theme}>
                <option value="dark">มืด · Dark</option>
                <option value="light">สว่าง · Light</option>
              </Select>
            </Field>
            <Field label="ภาษาเอกสาร" htmlFor="language" hint="เนื้อหาหลักเป็นภาษาไทยพร้อมศัพท์อังกฤษ">
              <Select id="language" name="language" defaultValue={settings.language}>
                <option value="th">ไทย</option>
                <option value="en">English</option>
              </Select>
            </Field>
            <Field label="เขตเวลา" htmlFor="timezone" hint="ใช้คำนวณ “วันนี้” ของแผน การทบทวน และสถิติ">
              <Select id="timezone" name="timezone" defaultValue={settings.timezone}>
                {[...new Set([settings.timezone, ...TIMEZONES])].map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </Select>
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="การฝึก" description="เทมเพลตเริ่มต้นใช้สร้างแผนประจำวัน" />
          <CardBody className="flex flex-col gap-4">
            <Field label="เป้าหมายต่อวัน (นาที)" htmlFor="dailyTargetMinutes">
              <Input id="dailyTargetMinutes" name="dailyTargetMinutes" type="number" min={5} max={1440} defaultValue={settings.dailyTargetMinutes} className="max-w-32" />
            </Field>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-xs font-medium text-muted">เทมเพลตเริ่มต้น (เว้นว่างเพื่อลบช่วง)</legend>
              {template.map((t, i) => (
                <div key={i} className="flex gap-2">
                  <Select name="templateCategory" defaultValue={t?.category ?? ""} aria-label={`ประเภทช่วงที่ ${i + 1}`}>
                    <option value="">—</option>
                    {TRAINING_TYPES.map((x) => (
                      <option key={x.key} value={x.key}>{x.labelTh} · {x.label}</option>
                    ))}
                  </Select>
                  <Input name="templateMinutes" type="number" min={1} max={600} defaultValue={t?.minutes ?? ""} className="w-28" aria-label={`นาทีช่วงที่ ${i + 1}`} />
                </div>
              ))}
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-xs font-medium text-muted">วันพักประจำสัปดาห์</legend>
              <div className="flex flex-wrap gap-3 text-sm">
                {WEEKDAYS.map((d) => (
                  <label key={d.value} className="flex items-center gap-1.5 text-text">
                    <input type="checkbox" name="restDays" value={d.value} defaultChecked={settings.restDays.includes(d.value)} className="accent-[var(--accent)]" />
                    {d.short}
                  </label>
                ))}
              </div>
            </fieldset>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="การทบทวนแบบเว้นระยะ" />
          <CardBody>
            <Field label="รอบการทบทวน (วัน, เรียงจากน้อยไปมาก)" htmlFor="reviewIntervals" hint="ค่าเริ่มต้น 1, 3, 7, 14, 30, 60, 90, 180 — มีผลกับการทบทวนครั้งถัดไป">
              <Input id="reviewIntervals" name="reviewIntervals" required defaultValue={settings.reviewIntervals.join(", ")} />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="การอ่าน" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="ขนาดตัวอักษร (px)" htmlFor="readingFontSize">
              <Input id="readingFontSize" name="readingFontSize" type="number" min={14} max={26} defaultValue={settings.readingFontSize} />
            </Field>
            <Field label="ความกว้างการอ่าน" htmlFor="readingWidth">
              <Select id="readingWidth" name="readingWidth" defaultValue={settings.readingWidth}>
                <option value="narrow">แคบ</option>
                <option value="medium">กลาง</option>
                <option value="wide">กว้าง</option>
              </Select>
            </Field>
          </CardBody>
        </Card>

        <div>
          <SubmitButton>บันทึกการตั้งค่า</SubmitButton>
        </div>
      </form>

      <Card className="mt-10">
        <CardHeader title="ส่งออกและสำรองข้อมูล" description="ข้อมูลทั้งหมดเป็นของคุณ — ส่งออกได้ทุกเมื่อ" />
        <CardBody className="flex flex-wrap gap-2">
          <a href="/api/export?format=json" className={buttonVariants({ variant: "secondary" })}>
            <Download /> สำรองข้อมูล (JSON)
          </a>
          <a href="/api/export?format=markdown" className={buttonVariants({ variant: "secondary" })}>
            <Download /> ส่งออก Markdown
          </a>
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader title="นำเข้า / กู้คืนจากไฟล์สำรอง" description="ตรวจสอบไฟล์ก่อนทุกครั้ง และต้องยืนยันอย่างชัดเจนก่อนลบข้อมูล" />
        <CardBody>
          <RestorePanel />
        </CardBody>
      </Card>

      <p className="mt-8 text-[11px] text-muted">
        Environment: {env.ENVIRONMENT ?? "unknown"} · ไม่มีการเชื่อมต่อบริการ AI ใด ๆ · ข้อมูลเก็บใน Cloudflare D1 ของคุณเท่านั้น
      </p>
    </div>
  );
}
