const two = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Amount with two decimals and thousands grouping, e.g. 1,234.50 */
export function amount(n: number | null | undefined): string {
  return two.format(Number(n ?? 0));
}

/** Dollar-prefixed amount, as the app has always shown it. */
export function money(n: number | null | undefined, prefix = "$"): string {
  const v = Number(n ?? 0);
  return `${v < 0 ? "-" : ""}${prefix}${two.format(Math.abs(v))}`;
}

export function count(n: number | null | undefined): string {
  return int.format(Number(n ?? 0));
}
