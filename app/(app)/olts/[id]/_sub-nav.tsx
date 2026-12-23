"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Network, ShieldAlert, ScrollText } from "lucide-react";

export function OltSubNav({ id }: { id: string }) {
  const path = usePathname();
  const base = `/olts/${id}`;
  const links = [
    { href: base, label: "Resumen", icon: LayoutDashboard, exact: true },
    { href: `${base}/onus`, label: "ONUs", icon: Network, exact: false, not: `${base}/onus/unauth` },
    { href: `${base}/onus/unauth`, label: "No autorizadas", icon: ShieldAlert },
    { href: `${base}/logs`, label: "Registros", icon: ScrollText },
  ];
  return (
    <nav className="mt-4 flex gap-1 overflow-x-auto border-b" aria-label="Secciones de la OLT">
      {links.map(({ href, label, icon: Icon, exact, not }) => {
        const active = exact ? path === href : path.startsWith(href) && !(not && path.startsWith(not));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px flex items-center gap-2 border-b-2 px-2.5 py-2 text-[13px] whitespace-nowrap transition-colors",
              active
                ? "border-primary font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className={cn("size-3.5", active && "text-primary")} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
