import Link from "next/link";
import type { Metadata } from "next";
import { lookupInvitation } from "@/lib/invitations";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ActivationForm } from "./_activation-form";

export const metadata: Metadata = {
  title: "Activar cuenta",
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

const INVALID_COPY: Record<string, { title: string; description: string }> = {
  invalid: {
    title: "Enlace no válido",
    description: "El enlace de activación no es válido. Revisa que lo copiaste completo o pide una nueva invitación.",
  },
  expired: {
    title: "Enlace vencido",
    description: "Este enlace venció. Pide al administrador que te envíe una nueva invitación.",
  },
  revoked: {
    title: "Invitación anulada",
    description: "Esta invitación fue anulada. Pide al administrador una nueva invitación.",
  },
  used: {
    title: "Cuenta ya activada",
    description: "Este enlace ya fue usado. Inicia sesión con tu correo y contraseña.",
  },
  user_exists: {
    title: "Cuenta ya activada",
    description: "Ya existe una cuenta con este correo. Inicia sesión con tu correo y contraseña.",
  },
};

const cardClass = "w-full max-w-[380px] gap-5 py-5 shadow-[0_24px_64px_-24px_rgb(0_0_0/0.5)]";

export default async function ActivarPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : null;
  const lookup = await lookupInvitation(token);

  if (lookup.status !== "valid") {
    const copy = INVALID_COPY[lookup.status];
    return (
      <Card className={cardClass}>
        <CardHeader className="gap-1.5 border-b pb-4">
          <CardTitle className="text-lg tracking-[-0.015em]">{copy.title}</CardTitle>
          <CardDescription className="text-[13px]">{copy.description}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Ir a iniciar sesión</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className={cardClass}>
      <CardHeader className="gap-1.5 border-b pb-4">
        <CardTitle className="text-lg tracking-[-0.015em]">Activa tu cuenta</CardTitle>
        <CardDescription className="text-[13px]">
          Hola {lookup.invitation.name}, crea una contraseña para entrar a la intranet de Wellcomm.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ActivationForm token={token!} email={lookup.invitation.email} minLength={MIN_PASSWORD_LENGTH} />
      </CardContent>
    </Card>
  );
}
