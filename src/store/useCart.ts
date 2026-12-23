import { useCallback, useEffect, useState } from "react";

export type CartLines = Record<number, number>; // productId -> quantity
const KEY = "ika-cart-v1";
/** Most of one item a single cart can hold. */
export const MAX_QTY = 99;

/** Reads the saved cart, keeping only lines with a real product id and a whole quantity of 1 to 99. */
function load(): CartLines {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}") as unknown;
    if (!raw || typeof raw !== "object") return {};
    const out: CartLines = {};
    for (const [id, qty] of Object.entries(raw as Record<string, unknown>)) {
      if (/^\d+$/.test(id) && Number.isInteger(qty) && (qty as number) > 0) out[Number(id)] = Math.min(MAX_QTY, qty as number);
    }
    return out;
  } catch {
    return {};
  }
}

export function useCart() {
  const [lines, setLines] = useState<CartLines>(load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* storage unavailable */ }
  }, [lines]);

  const add = useCallback((id: number, qty = 1) =>
    setLines((l) => ({ ...l, [id]: Math.min(MAX_QTY, (l[id] || 0) + qty) })), []);
  const setQty = useCallback((id: number, qty: number) =>
    setLines((l) => {
      const next = { ...l };
      if (qty <= 0) delete next[id]; else next[id] = Math.min(MAX_QTY, qty);
      return next;
    }), []);
  const clear = useCallback(() => setLines({}), []);
  /** Drops lines for products the shop no longer shows (hidden or deleted by the owner). */
  const retain = useCallback((ids: Set<number>) =>
    setLines((l) => {
      const gone = Object.keys(l).filter((id) => !ids.has(Number(id)));
      if (!gone.length) return l;
      const next = { ...l };
      gone.forEach((id) => delete next[Number(id)]);
      return next;
    }), []);

  return { lines, add, setQty, clear, retain };
}
