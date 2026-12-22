/* Sample data for the demo: generic, the same for everyone, and made fresh each day. It never leaves the device. */
import { addDays, localNow, monthStart, weekday, type Day } from "@/lib/day";
import { stableId } from "@/lib/id";
import { applyPreset, Preset } from "@/lib/presets";
import type { New } from "@/lib/schema";
import type { Store } from "@/lib/store";
import student from "./student-builder.json";
export const DEMO_DAYS = 142;
export async function seedDemo(store: Store, at: Date) {
  const clock = { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, dayStartMin: 240 }, { day, min } = localNow(at, clock), had = (await store.all("profiles"))[0]; if (had?.settings.demoDay === day) return;
  for (const t of ["widgets", "entries", "trackers", "pages", "tasks", "events", "transactions", "bills", "reading_items", "day_closes", "focus_sessions", "routines", "jars", "profiles"] as const) await store.remove(t, ...(await store.all(t)).map(r => r.id));
  const first = addDays(day, -DEMO_DAYS), ids = await applyPreset(store, Preset.parse(student), first); let seed = 20261222; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const usual: [string, number, number, number, number, number][] = [["walk", 0.84, 435, 25, 1, 1], ["speak", 0.7, 505, 10, 10, 2], ["gym", 0.78, 1130, 55, 1, 1], ["read", 0.8, 1290, 30, 20, 5], ["journal", 0.66, 1370, 10, 1, 1]], entries: New<"entries">[] = [];
  for (let i = 0; i < DEMO_DAYS; i++) { const d = addDays(first, i), hard = i > 78 && i < 92, lift = hard ? 0.35 : 0.72 + (0.28 * i) / DEMO_DAYS; for (const [k, p, m, len, full, small] of usual) { if (k === "gym" && weekday(d) > 5) continue; if (rnd() > p * lift + 0.12) continue; const tiny = rnd() < 0.16; entries.push({ id: stableId(ids[k], d), tracker_id: ids[k], day: d, value: tiny ? small : full, tiny, minute: Math.round(m + (rnd() - 0.5) * 60), minutes: Math.round(len * (tiny ? 0.3 : 0.8 + rnd() * 0.4)) }); } }
  for (const [k, m, len, v, tiny] of [["walk", 450, 25, 1, false], ["speak", 502, 2, 2, true]] as const) if (m <= min) entries.push({ id: stableId(ids[k], day), tracker_id: ids[k], day, value: v, tiny, minute: m, minutes: len });
  await store.save("entries", ...entries); await store.save("profiles", { id: stableId("profile", store.uid), name: "", timezone: clock.timezone, budget_paise: 1200000, settings: { ...had?.settings, demoDay: day } });
  const ev = (title: string, area: "focus" | "health" | "tasks", a: number, b: number): New<"events"> => ({ title, area, day, start_min: a, end_min: b }), doneAt = new Date(at.getTime() - Math.max(0, min - 790) * 60000).toISOString();
  await store.save("events", ev("Lectures", "focus", 540, 690), ev("Lunch with Meera", "tasks", 760, 800), ev("Lab", "focus", 840, 915), ev("Gym", "health", 1110, 1170), ev("Dinner", "tasks", 1185, 1215), ev("Call home", "tasks", 1245, 1275));
  await store.save("tasks", { title: "Finish problem set 6", area: "focus", due_day: day, due_min: 1260, estimate_min: 50, top_day: day, position: 0 }, { title: "Email the lab about Thursday", area: "tasks", estimate_min: 5, top_day: day, position: 1, ...(min > 790 ? { done_day: day, done_at: doneAt } : {}) }, { title: "Pay the phone bill, ₹299", area: "money", estimate_min: 5, top_day: day, position: 2 });
  const m0 = monthStart(day), n = Number(day.slice(8)), spend = [["Groceries", 184000], ["Books", 92000], ["Travel", 76000], ["Eating out", 131000], ["Gym", 120000], ["Other", 65000]] as const;
  await store.save("transactions", ...spend.map(([category, p], i): New<"transactions"> => ({ day: addDays(m0, Math.floor((i * (n - 1)) / spend.length)), amount_paise: p, category })));
  const last = (d: Day) => d.slice(0, 8) + "28"; await store.save("bills", { name: "Phone", amount_paise: 29900, due_day: last(day), category: "Bills" }, { name: "Internet share", amount_paise: 90100, due_day: last(day), category: "Bills" });
  await store.save("reading_items", { title: "The Design of Everyday Things", author: "Don Norman", total: 368, done: 142, status: "now" });
}
