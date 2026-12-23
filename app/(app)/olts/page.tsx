import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { PageHeader, EmptyState } from "@/components/app-ui";
import { Plus, Server, Pencil, ChevronRight } from "lucide-react";
import { DeleteOltButton } from "./_delete-button";
import { requireOltAdminPage } from "./_require-admin";

export default async function OltsPage() {
  await requireOltAdminPage();
  const olts = await prisma.olt.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader
        title="OLTs"
        description={`${olts.length} equipo${olts.length !== 1 ? "s" : ""} configurado${olts.length !== 1 ? "s" : ""}`}
        actions={
          <Button asChild>
            <Link href="/olts/new">
              <Plus /> Agregar OLT
            </Link>
          </Button>
        }
      />

      {olts.length === 0 ? (
        <div className="rounded-lg border bg-card">
          <EmptyState
            icon={<Server />}
            title="Aún no hay OLTs configuradas"
            description="Agrega una OLT con su host y credenciales SSH para ver sus ONUs y registros."
            action={
              <Button asChild variant="outline">
                <Link href="/olts/new">
                  <Plus /> Agregar la primera OLT
                </Link>
              </Button>
            }
          />
        </div>
      ) : (
        <ul className="divide-y overflow-hidden rounded-lg border bg-card">
          {olts.map((o) => (
            <li key={o.id} className="group relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/60">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted">
                <Server className="size-4 text-muted-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/olts/${o.id}`} className="text-[13px] font-medium after:absolute after:inset-0 after:content-['']">
                  {o.name}
                </Link>
                <div className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                  {o.username}@{o.host}:{o.port}
                </div>
              </div>
              <div className="relative z-10 flex shrink-0 items-center gap-0.5">
                <Button asChild variant="ghost" size="icon-sm" aria-label={`Editar ${o.name}`} title="Editar">
                  <Link href={`/olts/${o.id}/edit`}>
                    <Pencil className="size-3.5" />
                  </Link>
                </Button>
                <DeleteOltButton id={o.id} name={o.name} />
              </div>
              <ChevronRight className="size-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
