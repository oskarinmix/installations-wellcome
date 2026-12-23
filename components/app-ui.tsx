import * as React from "react";
import { cn } from "@/lib/utils";
import { strandPaint } from "@/lib/fiber";

/* Page header: title, optional one-line description, actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
  className,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
      <div className="min-w-0 space-y-1">
        <h1 className="text-lg leading-tight font-semibold tracking-[-0.015em] text-balance">{title}</h1>
        {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/* A bordered work area with an optional header row. */
export function Panel({
  title,
  description,
  actions,
  className,
  bodyClassName,
  children,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("min-w-0 rounded-lg border bg-card", className)}>
      {(title || actions) && (
        <div className="flex min-h-11 items-center justify-between gap-3 border-b px-4 py-2">
          <div className="min-w-0">
            {title && <h2 className="truncate text-[13px] font-semibold">{title}</h2>}
            {description && <p className="truncate text-xs text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

/* Figures in one hairline grid: cells share borders, no floating cards. */
export function StatGrid({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 overflow-hidden rounded-lg border bg-card md:grid-cols-4 [&>*]:-mr-px [&>*]:-mb-px [&>*]:border-r [&>*]:border-b",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone,
  className,
  onClick,
  active,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: "default" | "negative" | "positive";
  className?: string;
  onClick?: () => void;
  active?: boolean;
}) {
  const interactive = !!onClick;
  const Comp = interactive ? "button" : "div";
  return (
    <Comp
      type={interactive ? "button" : undefined}
      onClick={onClick}
      aria-pressed={interactive ? !!active : undefined}
      className={cn(
        "relative flex min-w-0 flex-col gap-1 bg-card px-4 py-3 text-left",
        interactive &&
          "cursor-pointer transition-colors duration-150 hover:bg-accent focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        active && "bg-primary/[0.07] hover:bg-primary/10",
        className,
      )}
    >
      <span className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">{label}</span>
      <span
        className={cn(
          "truncate text-xl leading-7 font-semibold tracking-[-0.02em] tabular-nums",
          tone === "negative" && "text-destructive-foreground",
          tone === "positive" && "text-success-foreground",
        )}
      >
        {value}
      </span>
      {sub && <span className="truncate text-xs text-muted-foreground tabular-nums">{sub}</span>}
      {active && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-primary" />}
    </Comp>
  );
}

/* Proportion bar: segment length is the exact share of the total. */
export function SplitBar({
  items,
  format = (n) => String(n),
}: {
  items: { name: string; value: number; strand: number }[];
  format?: (n: number) => string;
}) {
  const total = items.reduce((s, i) => s + i.value, 0);
  return (
    <div className="space-y-3">
      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-muted">
        {total > 0 &&
          items
            .filter((i) => i.value > 0)
            .map((i) => (
              <div
                key={i.name}
                className="h-full first:rounded-l-full last:rounded-r-full"
                style={{ width: `${(i.value / total) * 100}%`, background: strandPaint(i.strand, "bar") }}
                title={`${i.name}: ${format(i.value)}`}
              />
            ))}
      </div>
      <ul className="grid gap-1.5">
        {items.map((i) => (
          <li key={i.name} className="flex items-center gap-2 text-[13px]">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full shadow-[inset_0_0_0_1px_var(--strand-cladding)]"
              style={{ background: strandPaint(i.strand) }}
            />
            <span className="min-w-0 flex-1 truncate">{i.name}</span>
            <span className="tabular-nums font-medium">{format(i.value)}</span>
            <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">
              {total > 0 ? `${((i.value / total) * 100).toFixed(0)}%` : "0%"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Inline bar: width is the exact share of the row maximum. */
export function InlineBar({ value, max, strand = 1 }: { value: number; max: number; strand?: number }) {
  const pct = max > 0 ? Math.max(2, (value / max) * 100) : 0;
  return (
    <span aria-hidden className="block h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: strandPaint(strand, "bar") }} />
    </span>
  );
}

/* Loading skeleton block. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-foreground/[0.06]", className)} />;
}

/* Empty state that says what to do next. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 px-6 py-14 text-center", className)}>
      {icon && (
        <div className="mb-1 flex size-9 items-center justify-center rounded-lg border bg-muted text-muted-foreground [&_svg]:size-4">
          {icon}
        </div>
      )}
      <p className="text-[13px] font-medium">{title}</p>
      {description && <p className="max-w-sm text-xs text-muted-foreground">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* Field: label above a control, for toolbars and forms. */
export function Field({
  label,
  htmlFor,
  className,
  children,
}: {
  label: React.ReactNode;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

/* Native select styled to match the system controls. */
export const NativeSelect = React.forwardRef<HTMLSelectElement, React.ComponentProps<"select">>(
  function NativeSelect({ className, ...props }, ref) {
    return (
      <span className={cn("relative inline-flex", className)}>
        <select
          ref={ref}
          className="h-8 w-full cursor-pointer appearance-none rounded-md border border-input bg-card pr-8 pl-2.5 text-[13px] outline-none transition-[border-color,box-shadow] duration-150 hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:opacity-45 dark:bg-white/[0.02] [&>option]:bg-popover"
          {...props}
        />
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground opacity-70"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </span>
    );
  },
);
