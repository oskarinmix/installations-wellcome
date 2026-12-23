"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  listOnus, rebootOnu as rebootOnuCmd, authorizeOnu as authorizeOnuCmd,
} from "@/lib/vsol";
import { AuthError, requireAdmin } from "@/lib/auth-guard";
import type { ActionResult } from "./olt";

function unauthorized(): ActionResult<never> {
  return { ok: false, error: "No autorizado" };
}

function logAndGeneric(context: string, e: unknown, message: string): ActionResult<never> {
  console.error(context, e instanceof Error ? e.message : e);
  return { ok: false, error: message };
}

export async function refreshOnuList(oltId: string): Promise<ActionResult<{ count: number }>> {
  try {
    await requireAdmin();
  } catch (e) {
    if (e instanceof AuthError) return unauthorized();
    throw e;
  }

  const parsedId = z.string().min(1).max(64).safeParse(oltId);
  if (!parsedId.success) return { ok: false, error: "Datos inválidos" };

  try {
    const onus = await listOnus(parsedId.data);
    await Promise.all(
      onus.map((o) =>
        prisma.onu.upsert({
          where: { oltId_serialNumber: { oltId: parsedId.data, serialNumber: o.serialNumber } },
          create: {
            oltId: parsedId.data,
            serialNumber: o.serialNumber,
            ponPort: o.ponPort,
            onuIndex: o.onuIndex,
            name: o.name,
            model: o.model,
            onuType: o.onuType,
            status: o.status,
            distance: o.distance,
            rxPowerDbm: o.rxPowerDbm,
            txPowerDbm: o.txPowerDbm,
            txBiasCurrentMa: o.txBiasCurrentMa,
            temperatureC: o.temperatureC,
            voltageV: o.voltageV,
            lastSeenAt: o.status === "online" ? new Date() : undefined,
          },
          update: {
            ponPort: o.ponPort,
            onuIndex: o.onuIndex,
            name: o.name,
            model: o.model,
            onuType: o.onuType,
            status: o.status,
            distance: o.distance,
            rxPowerDbm: o.rxPowerDbm,
            txPowerDbm: o.txPowerDbm,
            txBiasCurrentMa: o.txBiasCurrentMa,
            temperatureC: o.temperatureC,
            voltageV: o.voltageV,
            lastSeenAt: o.status === "online" ? new Date() : undefined,
          },
        }),
      ),
    );
    await prisma.listRefresh.upsert({
      where: { oltId: parsedId.data },
      create: { oltId: parsedId.data, onuCount: onus.length },
      update: { onuCount: onus.length, refreshedAt: new Date() },
    });
    revalidatePath(`/olts/${parsedId.data}/onus`);
    return { ok: true, data: { count: onus.length } };
  } catch (e) {
    return logAndGeneric("refreshOnuList", e, "No se pudo actualizar la lista de ONUs");
  }
}

const RebootInput = z.object({
  oltId: z.string().min(1),
  ponPort: z.string().regex(/^EPON\d+\/\d+$/),
  onuIndex: z.number().int().min(0),
});

export async function rebootOnu(input: z.infer<typeof RebootInput>): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch (e) {
    if (e instanceof AuthError) return unauthorized();
    throw e;
  }

  const p = RebootInput.safeParse(input);
  if (!p.success) return { ok: false, error: "Datos inválidos" };
  try {
    await rebootOnuCmd(p.data.oltId, p.data.ponPort, p.data.onuIndex);
    return { ok: true, data: undefined };
  } catch (e) {
    return logAndGeneric("rebootOnu", e, "No se pudo reiniciar la ONU");
  }
}

const AuthorizeInput = RebootInput.extend({
  serialNumber: z.string().regex(/^[A-Za-z0-9]{8,20}$/),
  profile: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/),
});

export async function authorizeOnu(input: z.infer<typeof AuthorizeInput>): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch (e) {
    if (e instanceof AuthError) return unauthorized();
    throw e;
  }

  const p = AuthorizeInput.safeParse(input);
  if (!p.success) return { ok: false, error: "Datos inválidos" };
  try {
    await authorizeOnuCmd(p.data.oltId, p.data.ponPort, p.data.onuIndex, p.data.serialNumber, p.data.profile);
    revalidatePath(`/olts/${p.data.oltId}/onus/unauth`);
    return { ok: true, data: undefined };
  } catch (e) {
    return logAndGeneric("authorizeOnu", e, "No se pudo autorizar la ONU");
  }
}
