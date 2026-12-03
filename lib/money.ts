export function formatMoney(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function parseMoney(input: FormDataEntryValue | null): number | null {
  if (input === null) return null;
  const s = String(input).replace(/[$,\s]/g, "");
  if (s === "") return null;
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return NaN;
  const cents = Math.round(parseFloat(s) * 100);
  return cents > 2_000_000_000 ? NaN : cents;
}
