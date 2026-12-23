import { cn } from "@/lib/utils";
import { strandFor, strandPaint, strandVar } from "@/lib/fiber";

/**
 * A fiber cross-section: coloured core inside a cladding ring. The ring keeps
 * the white and black strands visible on either ground.
 */
export function StrandDot({
  strand,
  name,
  universe,
  className,
}: {
  strand?: number;
  name?: string;
  universe?: readonly string[];
  className?: string;
}) {
  const n = strand ?? (name ? strandFor(name, universe) : 1);
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2.5 shrink-0 rounded-full ring-1 ring-[var(--strand-cladding)] ring-offset-1 ring-offset-transparent",
        className,
      )}
      style={{ background: strandPaint(n) }}
    />
  );
}

/** Name with its strand colour, for tables, filters and legends. */
export function StrandLabel({
  name,
  universe,
  className,
  children,
}: {
  name: string;
  universe?: readonly string[];
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2", className)}>
      <StrandDot name={name} universe={universe} />
      <span className="truncate">{children ?? name}</span>
    </span>
  );
}

/** Wellcomm mark: a twelve-strand fiber ribbon. */
export function FiberMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid h-5 w-5 shrink-0 grid-cols-4 grid-rows-3 gap-[2px] rounded-[5px] bg-foreground/[0.06] p-[3px] ring-1 ring-border-strong",
        className,
      )}
    >
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className="rounded-full" style={{ background: strandVar(i + 1) }} />
      ))}
    </span>
  );
}
