"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";
import { getCurrentUserRole } from "@/lib/actions";
import { FiberMark } from "@/components/strand";
import {
  LayoutDashboard,
  Wrench,
  Users,
  FileText,
  Sun,
  Moon,
  Settings,
  LogOut,
  Menu,
  X,
  UserSearch,
  Vault,
  Router,
  UserCog,
} from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
  cajaOnly?: boolean;
};

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Ventas",
    items: [
      { href: "/dashboard", label: "Panel", icon: LayoutDashboard, adminOnly: true },
      { href: "/installations", label: "Instalaciones", icon: Wrench },
      { href: "/sellers", label: "Vendedores", icon: Users, adminOnly: true },
      { href: "/reports", label: "Reportes", icon: FileText, adminOnly: true },
    ],
  },
  {
    label: "Operaciones",
    items: [
      { href: "/caja", label: "Caja", icon: Vault, cajaOnly: true },
      { href: "/check-user", label: "Consultar Cliente", icon: UserSearch, adminOnly: true },
    ],
  },
  {
    label: "Red",
    items: [{ href: "/olts", label: "OLTs", icon: Router, adminOnly: true }],
  },
  {
    label: "Sistema",
    items: [
      { href: "/users", label: "Usuarios", icon: UserCog, adminOnly: true },
      { href: "/settings", label: "Configuración", icon: Settings, adminOnly: true },
    ],
  },
];

const roleLabel: Record<string, string> = { admin: "Admin", agent: "Agente", cashier: "Caja" };

export function SidebarNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { data: session } = authClient.useSession();
  const [role, setRole] = useState<"admin" | "agent" | "cashier" | null>(null);
  const [roleLoaded, setRoleLoaded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobilePath, setMobilePath] = useState(pathname);

  useEffect(() => {
    getCurrentUserRole()
      .then((res) => setRole(res?.role ?? null))
      .catch(() => setRole(null))
      .finally(() => setRoleLoaded(true));
  }, []);

  // Close drawer on route change without a setState-in-effect.
  if (pathname !== mobilePath) {
    setMobilePath(pathname);
    setMobileOpen(false);
  }

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/login");
  }

  const homeHref = role === "cashier" ? "/caja" : role === "agent" ? "/installations" : "/dashboard";

  function canSee(item: NavItem) {
    if (item.adminOnly) return role === "admin";
    if (item.cajaOnly) return role === "admin" || role === "cashier";
    if (role === "cashier") return false;
    return true;
  }

  const email = session?.user?.email ?? "";
  const initial = (session?.user?.name || email || "?").charAt(0).toUpperCase();

  const sidebarContent = (
    <>
      <div className="flex h-13 shrink-0 items-center gap-2.5 px-4">
        <Link href={homeHref} className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/60">
          <FiberMark />
          <span className="text-[13px] font-semibold tracking-[-0.01em]">Wellcomm</span>
        </Link>
        <button
          className="ml-auto rounded-md p-1 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Cerrar menú"
        >
          <X className="size-4" />
        </button>
      </div>
      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-2 pt-2 pb-4" aria-label="Principal">
        {!roleLoaded ? (
          <div className="space-y-1.5 px-2 pt-1">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-7 animate-pulse rounded-md bg-foreground/[0.05]" />
            ))}
          </div>
        ) : (
          navGroups.map((group) => {
            const items = group.items.filter(canSee);
            if (items.length === 0) return null;
            return (
              <div key={group.label} className="flex flex-col gap-px">
                <div className="px-2.5 pb-1 text-2xs font-medium text-sidebar-muted-foreground/80">
                  {group.label}
                </div>
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "group flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors duration-100 outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                        isActive
                          ? "bg-sidebar-accent font-medium text-sidebar-foreground shadow-[inset_0_0_0_1px_var(--border)]"
                          : "text-sidebar-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          isActive ? "text-primary" : "text-sidebar-muted-foreground group-hover:text-sidebar-foreground",
                        )}
                      />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            );
          })
        )}
      </nav>
      <div className="shrink-0 border-t border-sidebar-border p-2">
        <div className="flex items-center gap-2 rounded-md px-2 py-1.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground/[0.08] text-xs font-semibold">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium">{email || "\u00A0"}</div>
            {role && <div className="text-2xs text-sidebar-muted-foreground">{roleLabel[role] ?? role}</div>}
          </div>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="rounded-md p-1.5 text-sidebar-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
            aria-label="Cambiar tema claro u oscuro"
            title="Cambiar tema"
          >
            <Sun className="hidden size-4 dark:block" />
            <Moon className="block size-4 dark:hidden" />
          </button>
          <button
            onClick={handleSignOut}
            className="rounded-md p-1.5 text-sidebar-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="fixed top-0 right-0 left-0 z-20 flex h-12 items-center gap-2.5 border-b bg-sidebar/95 px-3 backdrop-blur md:hidden">
        <button
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menú"
        >
          <Menu className="size-4" />
        </button>
        <Link href={homeHref} className="flex items-center gap-2">
          <FiberMark />
          <span className="text-[13px] font-semibold tracking-[-0.01em]">Wellcomm</span>
        </Link>
      </div>

      {/* Mobile drawer backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-black/60 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile drawer */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-56 flex-col border-r border-sidebar-border bg-sidebar transition-transform duration-200 ease-out md:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {sidebarContent}
      </aside>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-56 flex-col border-r border-sidebar-border bg-sidebar md:flex">
        {sidebarContent}
      </aside>
    </>
  );
}
