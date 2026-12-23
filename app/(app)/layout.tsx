import { redirect } from "next/navigation";
import { SidebarNav } from "@/components/sidebar-nav";
import { CashierRouteGuard } from "@/components/cashier-route-guard";
import { getActiveUser } from "@/lib/auth-guard";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getActiveUser();
  if (!user) redirect("/login");

  return (
    <>
      <CashierRouteGuard />
      <SidebarNav />
      <main className="min-h-dvh pt-12 md:pt-0 md:pl-56">
        <div className="mx-auto w-full max-w-[1480px] px-4 py-5 md:px-7 md:py-6">{children}</div>
      </main>
    </>
  );
}
