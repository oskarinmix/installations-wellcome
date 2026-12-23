"use server";

import { AuthError, requireRole } from "@/lib/auth-guard";
import {
  buscarFacturasVencidas as buscarFacturasVencidasServer,
  confirmarPagoFactura as confirmarPagoFacturaServer,
  registrarPromesaPago as registrarPromesaPagoServer,
} from "@/lib/mikrowisp.server";
// Types live in lib/mikrowisp.types.ts: a "use server" file may only export async functions.
import type { ConfirmarPagoInput, FacturaVencida } from "@/lib/mikrowisp.types";

async function requireCajaRole(): Promise<boolean> {
  try {
    await requireRole("admin", "cashier");
    return true;
  } catch (e) {
    if (e instanceof AuthError) return false;
    throw e;
  }
}

export async function buscarFacturasVencidas(cedula: string): Promise<{
  idcliente?: number;
  clienteNombre?: string;
  clienteEstado?: string;
  facturas?: FacturaVencida[];
  error?: string;
  notFound?: boolean;
}> {
  if (!(await requireCajaRole())) return { error: "No autorizado" };
  return buscarFacturasVencidasServer(cedula);
}

export async function confirmarPagoFactura(
  idfactura: number,
  idcliente: number,
  datos: ConfirmarPagoInput = {},
): Promise<{ success: boolean; error?: string; resuspendido?: boolean }> {
  if (!(await requireCajaRole())) return { success: false, error: "No autorizado" };
  return confirmarPagoFacturaServer(idfactura, idcliente, datos);
}

export async function registrarPromesaPago(
  idfactura: number,
  dias: number,
  descripcion?: string,
): Promise<{ success: boolean; error?: string }> {
  if (!(await requireCajaRole())) return { success: false, error: "No autorizado" };
  return registrarPromesaPagoServer(idfactura, dias, descripcion);
}
