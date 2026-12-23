"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";

/* Table header that sorts on click; arrow shows the active direction. */
export function SortableHead<K extends string>({
  label,
  sortKey,
  current,
  dir,
  onSort,
  className,
}: {
  label: string;
  sortKey: K;
  current: K;
  dir: "asc" | "desc";
  onSort: (key: K) => void;
  className?: string;
}) {
  const active = current === sortKey;
  const Icon = active ? (dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  const alignEnd = className?.includes("text-right");
  const alignCenter = className?.includes("text-center");
  return (
    <TableHead className={className} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60",
          active && "text-foreground",
          alignEnd && "flex-row-reverse",
          alignCenter && "mx-auto",
        )}
      >
        {label}
        <Icon className={cn("size-3", active ? "opacity-90" : "opacity-35")} />
      </button>
    </TableHead>
  );
}
