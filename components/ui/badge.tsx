import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "border-border bg-elevated/50 text-muted",
        accent: "border-accent/40 text-accent bg-accent/10",
        success: "border-success/40 text-success bg-success/10",
        warning: "border-warning/40 text-warning bg-warning/10",
        danger: "border-danger/40 text-danger bg-danger/10",
        info: "border-info/40 text-info bg-info/10",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "published"
      ? "success"
      : status === "planned"
        ? "neutral"
        : status === "needs_revision"
          ? "danger"
          : status === "archived"
            ? "neutral"
            : "warning";
  const label: Record<string, string> = {
    planned: "วางแผน",
    draft: "ร่าง",
    in_review: "ตรวจทาน",
    published: "พร้อมเรียน",
    needs_revision: "ต้องแก้ไข",
    archived: "เก็บถาวร",
  };
  return <Badge tone={tone}>{label[status] ?? status}</Badge>;
}

export function VerificationBadge({ status }: { status: string }) {
  if (status === "verified") return <Badge tone="success">ตรวจสอบแล้ว</Badge>;
  if (status === "requires_verification") return <Badge tone="danger">ต้องตรวจสอบ</Badge>;
  return <Badge tone="warning">ยังไม่ตรวจสอบ</Badge>;
}
