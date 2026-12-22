import { daysInMonth, type Day } from "./day";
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
