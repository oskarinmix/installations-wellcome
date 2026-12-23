"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { encrypt } from "@/lib/crypto";
import { getSystemInfo } from "@/lib/vsol";
import { AuthError, requireAdmin } from "@/lib/auth-guard";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const OltInput = z.object({
  name: z.string().min(1).max(64),
  host: z.string().min(1).max(255),
  port: z.coerce.number().int().min(1).max(65535).default(22),
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(255),
});

// Equivalent to OltInput.partial().strict(), without the create-time port default
// so an omitted port is not treated as a change to 22.
const OltUpdateInput = z
  .object({
    name: z.string().min(1).max(64),
    host: z.string().min(1).max(255),
    port: z.coerce.number().int().min(1).max(65535),
    username: z.string().min(1).max(64),
    password: z.string().min(1).max(255),
  })
  .partial()
  .strict();

function unauthorized(): ActionResult<never> {
  return { ok: false, error: "No autorizado" };
}

function logAndGeneric(context: string, e: unknown, message: string): ActionResult<never> {
  console.error(context, e instanceof Error ? e.message : e);
  return { ok: false, error: message };
}

export async function createOlt(
  input: z.infer<typeof OltInput>,
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
  } catch (e) {
    if (e instanceof AuthError) return unauthorized();
    throw e;
  }

  const parsed = OltInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Datos inválidos" };
  try {
    const olt = await prisma.olt.create({
      data: { ...parsed.data, password: encrypt(parsed.data.password) },
    });
    revalidatePath("/olts");
    return { ok: true, data: { id: olt.id } };
  } catch (e) {
    return logAndGeneric("createOlt", e, "No se pudo crear la OLT");
  }
}

export async function updateOlt(
  id: string,
  input: Partial<z.infer<typeof OltInput>>,
): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch (e) {
    if (e instanceof AuthError) return unauthorized();
    throw e;
  }

  const parsedId = z.string().min(1).max(64).safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Datos inválidos" };

  const parsed = OltUpdateInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Datos inválidos" };

  try {
    const existing = await prisma.olt.findUnique({ where: { id: parsedId.data } });
    if (!existing) return { ok: false, error: "OLT no encontrada" };

    const nextHost = parsed.data.host ?? existing.host;
    const nextPort = parsed.data.port ?? existing.port;
    const nextUsername = parsed.data.username ?? existing.username;
    const credsChanged =
      nextHost !== existing.host ||
      nextPort !== existing.port ||
      nextUsername !== existing.username;

    if (credsChanged && !parsed.data.password) {
      return {
        ok: false,
        error: "Se requiere una nueva contraseña al cambiar host, puerto o usuario",
      };
    }

    const data: {
      name?: string;
      host?: string;
      port?: number;
      username?: string;
      password?: string;
    } = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.host !== undefined) data.host = parsed.data.host;
    if (parsed.data.port !== undefined) data.port = parsed.data.port;
    if (parsed.data.username !== undefined) data.username = parsed.data.username;
    if (parsed.data.password) data.password = encrypt(parsed.data.password);

    await prisma.olt.update({ where: { id: parsedId.data }, data });
    revalidatePath("/olts");
    return { ok: true, data: undefined };
  } catch (e) {
    return logAndGeneric("updateOlt", e, "No se pudo actualizar la OLT");
  }
}

export async function deleteOlt(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch (e) {
    if (e instanceof AuthError) return unauthorized();
    throw e;
  }

  const parsedId = z.string().min(1).max(64).safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Datos inválidos" };

  try {
    await prisma.olt.delete({ where: { id: parsedId.data } });
    revalidatePath("/olts");
    return { ok: true, data: undefined };
  } catch (e) {
    return logAndGeneric("deleteOlt", e, "No se pudo eliminar la OLT");
  }
}

export async function testConnection(id: string): Promise<ActionResult<{ version: string | null }>> {
  try {
    await requireAdmin();
  } catch (e) {
    if (e instanceof AuthError) return unauthorized();
    throw e;
  }

  const parsedId = z.string().min(1).max(64).safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Datos inválidos" };

  try {
    const sys = await getSystemInfo(parsedId.data);
    return { ok: true, data: { version: sys.swVersion } };
  } catch (e) {
    return logAndGeneric("testConnection", e, "No se pudo conectar con la OLT");
  }
}
