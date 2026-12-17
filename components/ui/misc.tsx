import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-4 border-b border-border/60 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-2 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            <span className="h-px w-4 bg-accent/60" aria-hidden />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-serif text-2xl font-semibold leading-tight tracking-tight text-text sm:text-3xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2.5">{actions}</div> : null}
    </header>
  );
}

export function EmptyState({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border/90 bg-elevated/25 px-6 py-10 text-center">
      <p className="text-sm font-medium text-text">{title}</p>
      {description ? <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function ProgressBar({ value, className, label = "ความคืบหน้า" }: { value: number; className?: string; label?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-elevated", className)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-accent to-accent-strong transition-[width] duration-300"
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  icon,
  href,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  href?: string;
}) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</p>
        {icon ? (
          <span className="flex size-7 items-center justify-center rounded-lg border border-border/80 bg-elevated/70 text-accent transition-colors group-hover:border-accent/40 group-hover:bg-accent/10">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-2.5 font-serif text-2xl font-semibold tabular-nums tracking-tight text-text sm:text-[26px]">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="surface-card group block rounded-2xl border border-border/90 bg-surface/95 p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-accent/45 sm:p-5"
      >
        {content}
      </Link>
    );
  }

  return (
    <div className="surface-card rounded-2xl border border-border/90 bg-surface/95 p-4 sm:p-5">
      {content}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{children}</h2>
      {action}
    </div>
  );
}

export function Prose({ html, className }: { html: string; className?: string }) {
  // html must come from renderUserMarkdown (sanitized) or the build-time lesson compiler.
  return <div className={cn("user-prose text-sm", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" | "danger" | "success" }) {
  const tones = {
    info: "border-info/30 bg-info/5 text-text",
    warning: "border-warning/30 bg-warning/5 text-text",
    danger: "border-danger/30 bg-danger/5 text-text",
    success: "border-success/30 bg-success/5 text-text",
  };
  return <div className={cn("rounded-xl border px-4 py-3 text-xs leading-relaxed", tones[tone])}>{children}</div>;
}
