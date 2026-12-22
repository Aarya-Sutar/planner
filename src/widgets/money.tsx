"use client";
import Link from "next/link";
import { useToday } from "@/components/board";
import { useMoney } from "@/components/money";
export function MoneyToday() {
  const t = useToday(), s = t.money, { show, hidden } = useMoney(), budget = t.profile.budget_paise ?? 0;
  if (!s) return <><h2>Safe to spend today</h2><p className="soft push">Set a monthly budget and this shows what is safe to spend each day.</p><Link className="btn act self" href="/app/settings/#budget" prefetch={false}>Set a budget</Link></>;
  const left = Math.max(0, s.left);
  return <><h2>{s.over ? "Over this month's budget" : "Safe to spend today"}</h2><p className="wide big num push">{show(s.over || s.perDay)}</p>
    <div className="seg" role="img" aria-label={hidden ? "Amounts are hidden" : `${show(t.spent)} spent and ${show(t.bills)} in bills still due, out of ${show(budget)}`}><i style={{ flex: hidden ? 1 : t.spent, background: "var(--room-line)" }} />{!hidden && <i style={{ flex: t.bills, background: "var(--reading)" }} />}{!hidden && left > 0 && <i style={{ flex: left, background: "rgb(255 255 255/.22)" }} />}</div>
    <p className="soft num segtext">{hidden ? `Amounts are hidden. ${s.daysLeft} ${s.daysLeft === 1 ? "day" : "days"} left this month.` : `${show(t.spent)} spent, ${show(t.bills)} in bills, ${show(left)} left for ${s.daysLeft} ${s.daysLeft === 1 ? "day" : "days"}.`}</p></>;
}
