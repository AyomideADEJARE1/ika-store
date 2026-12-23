/**
 * Reads a price typed by the owner. Shared by the admin page and the server (functions/_lib.ts),
 * so both accept exactly the same input.
 *
 * - Empty means "Ask for price" (null).
 * - Whole naira only. "15000", "15,000", "₦15 000" and "15000.00" are fine.
 * - "₦" on its own, "ask", "15000.50" and 0 are rejected instead of being saved as a wrong number.
 */
export type PriceResult = { ok: true; value: number | null } | { ok: false; error: string };

export const MAX_PRICE = 1_000_000_000;
const ASK = "Leave it empty to show “Ask for price”.";

export function parseNaira(input: unknown): PriceResult {
  if (input === null || input === undefined) return { ok: true, value: null };
  if (typeof input === "number") return check(input);
  const raw = String(input).trim();
  if (raw === "") return { ok: true, value: null };
  const s = raw.replace(/^(₦|NGN|N)\s*/i, "").replace(/[,\s]/g, "");
  if (/^\d+\.\d*[1-9]\d*$/.test(s)) return { ok: false, error: "Whole naira only, with no kobo. For example 15000." };
  const m = /^(\d+)(?:\.0*)?$/.exec(s);
  if (!m) return { ok: false, error: `Use numbers only, like 15000. ${ASK}` };
  return check(Number(m[1]));
}

function check(n: number): PriceResult {
  if (!Number.isFinite(n) || n < 0) return { ok: false, error: `Use numbers only, like 15000. ${ASK}` };
  if (!Number.isInteger(n)) return { ok: false, error: "Whole naira only, with no kobo. For example 15000." };
  if (n === 0) return { ok: false, error: `A price can’t be ₦0. ${ASK}` };
  if (n > MAX_PRICE) return { ok: false, error: "That price is too big. Check the number of zeros." };
  return { ok: true, value: n };
}
