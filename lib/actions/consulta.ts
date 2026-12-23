"use server";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";
import { isConsultaRateLimited, recordConsultaFailure, releaseConsultaAttempt } from "@/lib/consulta-rate-limit";

const COOKIE_NAME = "consulta_session";
const SESSION_MS = 2 * 60 * 60 * 1000;
const GENERIC_ERROR = "ID o PIN incorrecto";
const RATE_LIMIT_ERROR = "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.";

type CommissionConfigData = {
  sellerFreeCommission: number;
  sellerPaidCommission: number;
  installerFreePercentage: number;
  installerPaidPercentage: number;
};

type CommissionRuleData = {
  sellerFreeType: "FIXED" | "PERCENTAGE";
  sellerFreeValue: number;
  sellerPaidType: "FIXED" | "PERCENTAGE";
  sellerPaidValue: number;
  installerFreeType: "FIXED" | "PERCENTAGE";
  installerFreeValue: number;
  installerPaidType: "FIXED" | "PERCENTAGE";
  installerPaidValue: number;
};

const DEFAULT_CONFIG: CommissionConfigData = {
  sellerFreeCommission: 8,
  sellerPaidCommission: 10,
  installerFreePercentage: 0.5,
  installerPaidPercentage: 0.7,
};

function authSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is not configured");
  return secret;
}

function signPayload(payload: string): string {
  return createHmac("sha256", authSecret()).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) {
    if (left.length > 0) timingSafeEqual(left, left);
    return false;
  }
  if (left.length === 0) return false;
  return timingSafeEqual(left, right);
}

function pinsEqual(stored: string | null | undefined, provided: string): boolean {
  return safeEqual(provided, stored ?? "");
}

function encodeSession(sellerId: number, expiry: number): string {
  const payload = `${sellerId}.${expiry}`;
  return `${payload}.${signPayload(payload)}`;
}

function decodeSession(value: string | undefined): number | null {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [idStr, expStr, hmac] = parts;
  const sellerId = Number(idStr);
  const expiry = Number(expStr);
  if (!Number.isInteger(sellerId) || sellerId <= 0) return null;
  if (!Number.isFinite(expiry) || expiry <= Date.now()) return null;
  const expected = signPayload(`${idStr}.${expStr}`);
  if (!safeEqual(hmac, expected)) return null;
  return sellerId;
}

async function readConsultaSellerId(): Promise<number | null> {
  const store = await cookies();
  return decodeSession(store.get(COOKIE_NAME)?.value);
}

async function requireConsultaSeller(): Promise<{ id: number; name: string; commissionRule: CommissionRuleData | null }> {
  const sellerId = await readConsultaSellerId();
  if (!sellerId) throw new Error("No autorizado");
  const seller = await prisma.seller.findUnique({
    where: { id: sellerId },
    select: { id: true, name: true, commissionRule: true },
  });
  if (!seller) throw new Error("No autorizado");
  return seller;
}

function resolveCommissions(
  installationType: "FREE" | "PAID",
  planPrice: number,
  rule: CommissionRuleData | null,
  config: CommissionConfigData
): { sellerComm: number; installerComm: number } {
  if (rule) {
    const sType = installationType === "FREE" ? rule.sellerFreeType : rule.sellerPaidType;
    const sVal = installationType === "FREE" ? rule.sellerFreeValue : rule.sellerPaidValue;
    const iType = installationType === "FREE" ? rule.installerFreeType : rule.installerPaidType;
    const iVal = installationType === "FREE" ? rule.installerFreeValue : rule.installerPaidValue;
    return {
      sellerComm: sType === "FIXED" ? sVal : planPrice * sVal,
      installerComm: iType === "FIXED" ? iVal : planPrice * iVal,
    };
  }
  const sellerComm = installationType === "FREE" ? config.sellerFreeCommission : config.sellerPaidCommission;
  const installerComm = installationType === "FREE"
    ? planPrice * config.installerFreePercentage
    : planPrice * config.installerPaidPercentage;
  return { sellerComm, installerComm };
}

async function loadCommissionConfig(): Promise<CommissionConfigData> {
  const config = await prisma.commissionConfig.findFirst();
  return config ?? DEFAULT_CONFIG;
}

async function loadSellerDetail(sellerId: number, weekStart?: string, weekEnd?: string) {
  const seller = await prisma.seller.findUnique({
    where: { id: sellerId },
    select: { name: true, commissionRule: true },
  });
  if (!seller) throw new Error("Seller not found");

  const where: Record<string, unknown> = { sellerId };
  if (weekStart && weekEnd) {
    where.transactionDate = {
      gte: new Date(weekStart),
      lte: new Date(weekEnd),
    };
  }

  const [sales, config] = await Promise.all([
    prisma.sale.findMany({
      where,
      orderBy: { transactionDate: "desc" },
      include: { planRef: { select: { price: true } } },
    }),
    loadCommissionConfig(),
  ]);

  let totalSales = 0;
  let freeCount = 0;
  let paidCount = 0;
  let revenueUSD = 0;
  let revenueBCV = 0;
  let commissionUSD = 0;
  let commissionBCV = 0;
  const byPlan: Record<string, number> = {};
  const byZone: Record<string, number> = {};
  const sellerRule = seller.commissionRule ?? null;

  for (const sale of sales) {
    totalSales++;
    const { sellerComm: comm } = resolveCommissions(
      sale.installationType as "FREE" | "PAID",
      sale.planRef.price,
      sellerRule,
      config
    );
    if (sale.installationType === "FREE") freeCount++;
    else paidCount++;
    const planPrice = sale.planRef.price;
    if (sale.currency === "USD") {
      revenueUSD += planPrice;
      commissionUSD += comm;
    } else {
      revenueBCV += planPrice;
      commissionBCV += comm;
    }
    const planKey = sale.plan || "Unknown";
    byPlan[planKey] = (byPlan[planKey] || 0) + 1;
    byZone[sale.zone] = (byZone[sale.zone] || 0) + 1;
  }

  return {
    sellerName: seller.name,
    totalSales,
    freeCount,
    paidCount,
    revenueUSD,
    revenueBCV,
    commissionUSD,
    commissionBCV,
    byPlan: Object.entries(byPlan).map(([name, count]) => ({ name, count })),
    byZone: Object.entries(byZone).map(([name, count]) => ({ name, count })),
    transactions: sales.map((s) => {
      const { sellerComm, installerComm } = resolveCommissions(
        s.installationType as "FREE" | "PAID",
        s.planRef.price,
        sellerRule,
        config
      );
      return {
        id: s.id,
        transactionDate: s.transactionDate,
        customerName: s.customerName,
        zone: s.zone,
        plan: s.plan,
        paymentMethod: s.paymentMethod,
        referenceCode: s.referenceCode,
        installationType: s.installationType,
        currency: s.currency,
        subscriptionAmount: s.subscriptionAmount,
        installationFee: s.installationFee,
        sellerCommission: sellerComm,
        installerCommission: installerComm,
        expectedPrice: s.planRef.price ?? null,
      };
    }),
  };
}

const SELLER_GLOBAL_MAX_FAILURES = 30;

export async function consultaLogin(
  sellerId: number,
  pin: string
): Promise<{ ok: true; sellerId: number; sellerName: string } | { ok: false; error: string }> {
  const ip = await getClientIp();
  const sid = Number.isInteger(sellerId) ? sellerId : "invalid";
  // Strict limits per IP and per (seller, IP): a guesser is stopped after 5 failures.
  // The per-seller limit across all sources is looser, so a third party cannot
  // lock the real seller out with 5 bad attempts, yet a distributed spray is still capped.
  const ipKey = `consulta:ip:${ip}`;
  const pairKey = `consulta:seller-ip:${sid}:${ip}`;
  const sellerKey = `consulta:seller:${sid}`;

  if (
    isConsultaRateLimited(ipKey) ||
    isConsultaRateLimited(pairKey) ||
    isConsultaRateLimited(sellerKey, SELLER_GLOBAL_MAX_FAILURES)
  ) {
    return { ok: false, error: RATE_LIMIT_ERROR };
  }

  // Reserve the attempt synchronously, before any await, so a parallel burst
  // cannot pass the check while the count is still low. Released on success.
  recordConsultaFailure(ipKey);
  recordConsultaFailure(pairKey);
  recordConsultaFailure(sellerKey);

  const fail = () => ({ ok: false as const, error: GENERIC_ERROR });

  if (!Number.isInteger(sellerId) || sellerId <= 0 || typeof pin !== "string") {
    pinsEqual("0000", typeof pin === "string" ? pin : "");
    return fail();
  }

  const seller = await prisma.seller.findUnique({
    where: { id: sellerId },
    select: { id: true, name: true, pin: true },
  });

  const pinOk = pinsEqual(seller?.pin, pin);
  if (!seller || !seller.pin || !pinOk) {
    return fail();
  }

  releaseConsultaAttempt(ipKey);
  releaseConsultaAttempt(pairKey);
  releaseConsultaAttempt(sellerKey);

  const expiry = Date.now() + SESSION_MS;
  const store = await cookies();
  store.set(COOKIE_NAME, encodeSession(seller.id, expiry), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });

  return { ok: true, sellerId: seller.id, sellerName: seller.name };
}

export async function consultaLogout(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export async function consultaWeeks(): Promise<Date[]> {
  const seller = await requireConsultaSeller();
  const sales = await prisma.sale.findMany({
    where: { sellerId: seller.id },
    select: { transactionDate: true },
    orderBy: { transactionDate: "desc" },
  });
  return sales.map((s) => s.transactionDate);
}

export async function consultaReport(weekStart: string, weekEnd: string) {
  const seller = await requireConsultaSeller();
  return loadSellerDetail(seller.id, weekStart, weekEnd);
}

export async function consultaBcvRate(): Promise<{ rate: number; date: string }> {
  await requireConsultaSeller();
  const latest = await prisma.bcvRate.findFirst({
    orderBy: { effectiveDate: "desc" },
  });
  if (!latest) return { rate: 0, date: "" };
  return {
    rate: latest.rate,
    date: latest.effectiveDate.toISOString().slice(0, 10),
  };
}

export async function consultaGenerateReport(weekStart: string, weekEnd: string, weekLabel: string) {
  const seller = await requireConsultaSeller();
  const { generateSellerPdf } = await import("@/lib/generate-pdf");
  const [detail, latest] = await Promise.all([
    loadSellerDetail(seller.id, weekStart, weekEnd),
    prisma.bcvRate.findFirst({ orderBy: { effectiveDate: "desc" } }),
  ]);
  const pdfBuffer = generateSellerPdf({
    ...detail,
    weekLabel,
    bcvRate: latest?.rate ?? 0,
  });
  return pdfBuffer.toString("base64");
}
