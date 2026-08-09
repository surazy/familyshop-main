import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 mb-6 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0">
        <div className="gold-rule w-10 mb-2.5 opacity-80" />
        <h1 className="font-display text-fluid-h1 font-semibold tracking-tight break-words">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 sm:shrink-0 no-print">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label, value, delta, icon, tone = "default",
}: { label: string; value: ReactNode; delta?: string; icon?: ReactNode; tone?: "default" | "success" | "warning" | "destructive" | "info" }) {
  const toneClass = {
    default: "bg-primary/10 text-primary",
    success: "bg-[color:var(--color-success)]/15 text-[color:var(--color-success)]",
    warning: "bg-[color:var(--color-warning)]/18 text-[color:var(--color-warning)]",
    destructive: "bg-destructive/15 text-destructive",
    info: "bg-[color:var(--color-info)]/15 text-[color:var(--color-info)]",
  }[tone];
  const barClass = {
    default: "bg-primary/40",
    success: "bg-[color:var(--color-success)]",
    warning: "bg-[color:var(--color-warning)]",
    destructive: "bg-destructive",
    info: "bg-[color:var(--color-info)]",
  }[tone];
  return (
    <div className="bento-tile group p-3 sm:p-4 min-w-0">
      <span className={cn("absolute inset-y-3 left-0 w-[3px] rounded-r-full opacity-70", barClass)} />
      <div className="flex items-start justify-between gap-2 min-w-0 pl-1.5">
        <div className="min-w-0 flex-1">
          <div className="text-fluid-label uppercase tracking-[0.14em] text-muted-foreground truncate">{label}</div>
          <div className="mt-1.5 font-display text-fluid-kpi font-semibold tabular [overflow-wrap:anywhere]">{value}</div>
          {delta && <div className="text-fluid-delta text-muted-foreground mt-1 truncate">{delta}</div>}
        </div>
        {icon && <div className={cn("h-8 w-8 sm:h-10 sm:w-10 rounded-xl grid place-items-center shrink-0 transition-transform group-hover:scale-105", toneClass)}>{icon}</div>}
      </div>
    </div>
  );
}

export function SectionCard({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("bento-tile flex flex-col", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5">
          {title && (
            <h3 className="font-display text-sm font-semibold flex items-center gap-2">
              <span className="h-3.5 w-[3px] rounded-full bg-accent" />
              {title}
            </h3>
          )}
          {action}
        </div>
      )}
      <div className="px-4 sm:px-5 pb-4 sm:pb-5 flex-1 min-w-0">{children}</div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    "Paid": "bg-[color:var(--color-success)]/15 text-[color:var(--color-success)]",
    "Active": "bg-[color:var(--color-info)]/15 text-[color:var(--color-info)]",
    "Partial Paid": "bg-[color:var(--color-warning)]/15 text-[color:var(--color-warning)]",
    "Overdue": "bg-destructive/15 text-destructive",
  };
  return <span className={cn("inline-flex items-center text-xs px-2.5 py-0.5 rounded-full font-medium ring-1 ring-inset ring-current/20", map[status] ?? "bg-muted text-muted-foreground")}>{status}</span>;
}
