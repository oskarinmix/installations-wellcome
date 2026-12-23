/**
 * Fiber strand colour code (TIA-598). Wellcomm's series palette: each zone,
 * seller or category wears one strand colour, the same one on every screen.
 */
export const STRANDS = [
  { n: 1, name: "Azul" },
  { n: 2, name: "Naranja" },
  { n: 3, name: "Verde" },
  { n: 4, name: "Marrón" },
  { n: 5, name: "Pizarra" },
  { n: 6, name: "Blanco" },
  { n: 7, name: "Rojo" },
  { n: 8, name: "Negro" },
  { n: 9, name: "Amarillo" },
  { n: 10, name: "Violeta" },
  { n: 11, name: "Rosa" },
  { n: 12, name: "Aqua" },
] as const;

export type StrandNumber = (typeof STRANDS)[number]["n"];

/** CSS colour for a strand, resolved from the theme tokens. */
export function strandVar(n: number): string {
  const idx = ((((n - 1) % 12) + 12) % 12) + 1;
  return `var(--strand-${idx})`;
}

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Strand number for a name. With a universe (the full sorted list of zones or
 * sellers) the strand follows its position, so colours never collide inside it.
 * Without one, a stable hash keeps the same name on the same strand.
 */
export function strandFor(name: string, universe?: readonly string[]): number {
  const key = name.trim().toLowerCase();
  if (universe && universe.length > 0) {
    const sorted = [...new Set(universe.map((u) => u.trim().toLowerCase()))].sort((a, b) =>
      a.localeCompare(b, "es"),
    );
    const idx = sorted.indexOf(key);
    if (idx >= 0) return (idx % 24) + 1;
  }
  return (hash(key) % 24) + 1;
}

/**
 * Fibers 13-24 repeat the twelve colours with a tracer stripe, as in a
 * 24-fiber cable: black tracer, except on the black fiber (20) where it is yellow.
 */
export function isTracer(n: number): boolean {
  return n > 12;
}

export function tracerVar(n: number): string {
  return strandVar(n) === "var(--strand-8)" ? "var(--strand-9)" : "var(--strand-8)";
}

/** CSS background for a strand: plain colour, or colour with its tracer. */
export function strandPaint(n: number, shape: "dot" | "bar" = "dot"): string {
  const base = strandVar(n);
  if (!isTracer(n)) return base;
  const t = tracerVar(n);
  return shape === "dot"
    ? `linear-gradient(135deg, ${base} 0 36%, ${t} 36% 64%, ${base} 64%)`
    : `repeating-linear-gradient(135deg, ${base} 0 6px, ${t} 6px 9px)`;
}

export function strandColor(name: string, universe?: readonly string[]): string {
  return strandVar(strandFor(name, universe));
}

/** PON port "0/3" or "3" → strand 3, numbered like fibers in a cable. */
export function ponStrand(port: string, fallbackIndex = 0): number {
  const m = port.match(/(\d+)\s*$/);
  return m ? ((Number(m[1]) - 1 + 12) % 12) + 1 : (fallbackIndex % 12) + 1;
}
