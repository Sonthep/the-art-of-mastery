import { Badge } from "@/components/ui/badge";
import { READINESS_LABELS, type Readiness } from "@/lib/learning/state";

const TONE: Record<Readiness, "neutral" | "warning" | "info" | "success"> = {
  not_assessed: "neutral",
  foundation_needed: "warning",
  partially_ready: "info",
  ready_to_learn: "success",
};

export function ReadinessBadge({ readiness }: { readiness: Readiness }) {
  return <Badge tone={TONE[readiness]}>{READINESS_LABELS[readiness]}</Badge>;
}

export const RECOMMENDATION_LABEL: Record<string, string> = {
  review: "ทบทวน",
  continue: "เรียนต่อ",
  goal: "เป้าหมาย",
  prerequisite: "พื้นฐานที่ขาด",
  path: "เส้นทาง",
  continuation: "ต่อยอด",
  interest: "ความสนใจ",
  available: "พร้อมเริ่ม",
};

export const RELATION_LABEL: Record<string, string> = {
  required_prerequisite: "พื้นฐานบังคับ",
  recommended_prerequisite: "ควรเรียนก่อน",
  complementary_lesson: "เรียนคู่กัน",
  advanced_continuation: "ต่อยอด",
  cross_disciplinary_connection: "ข้ามศาสตร์",
  practical_application: "นำไปใช้",
};
