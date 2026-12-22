import { addDays, daysInMonth, monthStart, type Day } from "./day";
import { stableId } from "./id";
import { nextAfter, parseRule } from "./repeat";
import type { Row } from "./schema";
import type { Store } from "./store";
/* Money is whole paise everywhere. It becomes rupees only when shown. */
export function money(paise: number, currency = "INR", locale = "en-IN") {
  const whole = paise % 100 === 0;
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(paise / 100);
}
export interface SafeToSpend { perDay: number; left: number; over: number; daysLeft: number }
/** (budget, less spent, less bills still due this month) over the days left, today included. Rounded down to a whole rupee. */
export function safeToSpend(p: { budget: number; spent: number; billsDue: number; day: Day }): SafeToSpend {
  const daysLeft = daysInMonth(p.day) - Number(p.day.slice(8)) + 1, left = p.budget - p.spent - p.billsDue;
  return { perDay: left > 0 ? Math.floor(left / daysLeft / 100) * 100 : 0, left, over: Math.max(0, -left), daysLeft };
}
/** When a bill comes round again. A bill for the 31st falls on the last day of a short month, and goes back to the 31st after it. */
export function nextDue(b: Pick<Row<"bills">, "due_day" | "repeat">): { day: Day; repeat: string } | null {
  const r = parseRule(b.repeat); if (!r) return null; if (r.freq !== "MONTHLY") { const day = nextAfter(b.due_day, b.repeat, b.due_day); return day ? { day, repeat: b.repeat } : null; }
  const on = Number(/BYMONTHDAY=(\d+)/.exec(b.repeat)?.[1] ?? b.due_day.slice(8)); let m = monthStart(b.due_day); for (let i = 0; i < r.interval; i++) m = addDays(m, daysInMonth(m)); if (r.until && m > r.until) return null;
  return { day: m.slice(0, 8) + String(Math.min(on, daysInMonth(m))).padStart(2, "0"), repeat: /BYMONTHDAY/.test(b.repeat) ? b.repeat : `${b.repeat};BYMONTHDAY=${on}` };
}
/** Paying a bill writes the spending, ticks the bill and lines up the next one. */
export async function payBill(store: Store, b: Row<"bills">, day: Day) {
  const tx = stableId(b.id, "paid"), next = nextDue(b), nid = stableId(b.id, "next"), had = next ? await store.get("bills", nid) : null;
  await store.save("transactions", { id: tx, day, amount_paise: b.amount_paise, direction: "out", category: b.category || "Bills", note: b.name, bill_id: b.id, deleted_at: null }); await store.save("bills", { id: b.id, paid_day: day }, ...(next && !had ? [{ id: nid, name: b.name, amount_paise: b.amount_paise, category: b.category, due_day: next.day, repeat: next.repeat, paid_day: null, deleted_at: null }] : []));
  return async () => { await store.save("bills", { id: b.id, paid_day: null }); await store.remove("transactions", tx); if (next && !had) await store.remove("bills", nid); };
}
/** Money moved into a jar is written as going out, and taken back as coming in. Neither counts as spending or earning. */
export const jarTotal = (id: string, tx: Row<"transactions">[]) => tx.reduce((a, t) => (t.jar_id === id ? a + (t.direction === "out" ? t.amount_paise : -t.amount_paise) : a), 0);
/** What every holding was worth, on each day one of them was updated. */
export function worth(rows: Row<"holdings">[]): { day: Day; value: number; invested: number }[] {
  const now = new Map<string, Row<"holdings">>(), out = new Map<Day, { day: Day; value: number; invested: number }>();
  for (const h of [...rows].sort((a, b) => a.as_of.localeCompare(b.as_of))) { now.set(h.name, h); const all = [...now.values()]; out.set(h.as_of, { day: h.as_of, value: all.reduce((a, x) => a + x.value_paise, 0), invested: all.reduce((a, x) => a + x.invested_paise, 0) }); }
  return [...out.values()];
}
