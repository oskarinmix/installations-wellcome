import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ArrowLeft } from "lucide-react";
import { OltSubNav } from "./_sub-nav";
import { requireOltAdminPage } from "../_require-admin";

export default async function OltLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  await requireOltAdminPage();
  const { id } = await params;
  const olt = await prisma.olt.findUnique({ where: { id } });
  if (!olt) notFound();

  return (
    <div className="flex min-h-0 flex-col">
      <div className="space-y-3">
        <Link
          href="/olts"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> OLTs
        </Link>
        <div className="space-y-1">
          <h1 className="text-lg leading-tight font-semibold tracking-[-0.015em]">{olt.name}</h1>
          <p className="font-mono text-xs text-muted-foreground">
            {olt.username}@{olt.host}:{olt.port}
          </p>
        </div>
      </div>
      <OltSubNav id={id} />
      <div className="pt-5">{children}</div>
    </div>
  );
}
