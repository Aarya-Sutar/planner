"use client";
/* One way to type an amount everywhere: hours and minutes for time, rupees for money, a plain number for the rest. It hands back the amount as it is stored. */
import { useState } from "react";
import type { Tracker } from "@/lib/schema";
import { number, Text } from "./form";
export const unitLabel = (t: Tracker) => (t.kind === "money" ? "Rupees" : t.unit ? `How many ${t.unit}` : "How many");
/** `value` is minutes, paise or a count, as text. Nothing typed is "", and anything that is not a number is "x". */
export function HowMuch({ t, value, set, label, autoFocus }: { t: Tracker; value: string; set: (v: string) => void; label?: string; autoFocus?: boolean }) {
  const v = value === "" ? null : Number(value), [one, setOne] = useState(v == null ? "" : String(t.kind === "money" ? v / 100 : v)), [h, setH] = useState(v == null ? "" : String(Math.floor(v / 60))), [m, setM] = useState(v == null ? "" : String(Math.round(v % 60)));
  if (t.kind !== "duration") return <Text label={label ?? unitLabel(t)} value={one} inputMode="decimal" autoFocus={autoFocus} set={x => { setOne(x); const n = number(x); set(!x.trim() ? "" : n == null ? "x" : String(t.kind === "money" ? Math.round(n * 100) : n)); }} />;
  const put = (a: string, b: string) => { setH(a); setM(b); const x = a.trim() ? number(a) : 0, y = b.trim() ? number(b) : 0; set(!a.trim() && !b.trim() ? "" : x == null || y == null || x * 60 + y > 1440 ? "x" : String(Math.round(x * 60 + y))); };
  return <fieldset className="field"><legend>{label ?? "How long"}</legend><div className="hm num"><label><input className="input" inputMode="decimal" autoComplete="off" maxLength={5} value={h} autoFocus={autoFocus} onChange={e => put(e.target.value, m)} /><span>hours</span></label><label><input className="input" inputMode="numeric" autoComplete="off" maxLength={4} value={m} onChange={e => put(h, e.target.value)} /><span>min</span></label></div></fieldset>;
}
