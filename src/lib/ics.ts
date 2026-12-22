/* Calendar files. Times are written without a zone, so they land at the same clock time wherever they are opened. */
import { addDays, localNow, type Clock, type Day } from "./day";
import { stableId } from "./id";
import { canRepeat, parseRule, ruleText } from "./repeat";
import type { New, Row } from "./schema";
const two = (n: number) => String(n).padStart(2, "0"), esc = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n"), plain = (s: string) => s.replace(/\\n/gi, "\n").replace(/\\([\\;,])/g, "$1");
const stamp = (day: Day, min: number) => { const d = addDays(day, Math.floor(min / 1440)), m = min % 1440; return `${d.replaceAll("-", "")}T${two(Math.floor(m / 60))}${two(m % 60)}00`; };
/** Lines longer than 75 bytes are folded, as the format asks. */
const fold = (l: string) => { const out: string[] = []; let cur = "", n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 74) { out.push(cur); cur = " "; n = 1; } cur += c; n += b; } return [...out, cur].join("\r\n"); };
export function toIcs(events: Row<"events">[], name: string): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${name}//EN`, "CALSCALE:GREGORIAN"];
  for (const e of events) {
    const d = e.day.replaceAll("-", ""), r = e.repeat.replace(/UNTIL=(\d{8})(?!T)/, e.all_day ? "UNTIL=$1" : "UNTIL=$1T235959");
    lines.push("BEGIN:VEVENT", `UID:${e.id}`, `DTSTAMP:${e.updated_at.replace(/[-:]|\.\d+/g, "").slice(0, 15)}Z`, ...(e.all_day ? [`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${addDays(e.day, 1).replaceAll("-", "")}`] : [`DTSTART:${stamp(e.day, e.start_min)}`, `DTEND:${stamp(e.day, e.end_min)}`]), `SUMMARY:${esc(e.title)}`, ...(e.notes ? [`DESCRIPTION:${esc(e.notes)}`] : []), ...(r ? [`RRULE:${r}`] : []), ...e.skip_days.map(s => (e.all_day ? `EXDATE;VALUE=DATE:${s.replaceAll("-", "")}` : `EXDATE:${stamp(s, e.start_min)}`)), "END:VEVENT");
  }
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
/** The instant a wall clock in some zone shows this time. */
function instant(y: number, mo: number, d: number, h: number, mi: number, zone: string): number {
  const want = Date.UTC(y, mo - 1, d, h, mi); let t = want;
  for (let i = 0; i < 3; i++) { const n = localNow(new Date(t), { timezone: zone, dayStartMin: 0 }), [a, b, c] = n.day.split("-").map(Number); t += want - Date.UTC(a, b - 1, c, 0, n.min); }
  return t;
}
function when(value: string, params: string, c: Clock): { day: Day; min: number; all: boolean } | null {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/); if (!m) return null; const day = `${m[1]}-${m[2]}-${m[3]}`; if (!m[4]) return { day, min: 0, all: true };
  const zone = params.match(/TZID="?([^";:]+)/i)?.[1], [y, mo, d, h, mi] = m.slice(1, 6).map(Number);
  if (m[7] || zone) { try { return { ...localNow(new Date(instant(y, mo, d, h, mi, m[7] ? "UTC" : zone!)), c), all: false }; } catch { /* a zone name this browser does not know: read it as local time */ } }
  const min = h * 60 + mi; return min < c.dayStartMin ? { day: addDays(day, -1), min: min + 1440, all: false } : { day, min, all: false };
}
/** Reads a calendar file. The ids come from the file, so bringing in the same file twice changes nothing. */
export function fromIcs(text: string, c: Clock): { events: (New<"events"> & { id: string })[]; skipped: number } {
  const events: (New<"events"> & { id: string })[] = []; let skipped = 0, cur: Record<string, { v: string; p: string }[]> | null = null, inner = 0; const moved: [New<"events">, Day][] = [];
  for (const l of text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/)) {
    if (/^BEGIN:VEVENT/i.test(l)) { cur = {}; inner = 0; continue; } if (!cur) continue;
    if (/^BEGIN:/i.test(l)) { inner++; continue; } if (/^END:/i.test(l) && inner) { inner--; continue; } if (inner) continue;          // alarms inside an event have fields of their own
    if (/^END:VEVENT/i.test(l)) {
      const one = (k: string) => cur![k]?.[0], a = one("DTSTART") && when(one("DTSTART").v, one("DTSTART").p, c), rule = one("RRULE")?.v ?? ""; if (!a || one("STATUS")?.v === "CANCELLED") { skipped++; cur = null; continue; }
      const b = one("DTEND") && when(one("DTEND").v, one("DTEND").p, c), known = canRepeat(rule), r = known && rule ? parseRule(rule) : null; if (!known) skipped++;
      const len = b && !a.all ? (b.day === a.day ? b.min : b.min + 1440) - a.min : 60, uid = one("UID")?.v ?? `${one("SUMMARY")?.v}${a.day}${a.min}`, was = one("RECURRENCE-ID") && when(one("RECURRENCE-ID").v, one("RECURRENCE-ID").p, c);
      events.push({ id: stableId("ics", uid, was ? was.day : ""), title: plain(one("SUMMARY")?.v ?? "Untitled").slice(0, 500), notes: plain(one("DESCRIPTION")?.v ?? "").slice(0, 5000), area: "tasks", day: a.day, start_min: a.min, end_min: a.min + Math.max(0, Math.min(1440, len)), all_day: a.all, repeat: r ? ruleText(r) : "", series_id: was ? stableId("ics", uid, "") : null, skip_days: (cur.EXDATE ?? []).flatMap(x => x.v.split(",").map(v => when(v, x.p, c)?.day)).filter(Boolean) as Day[] });
      if (was) moved.push([events.at(-1)!, was.day]); cur = null; continue;
    }
    const i = l.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/); if (i < 0) continue; const [k, ...p] = l.slice(0, i).split(";"); (cur[k.toUpperCase()] ??= []).push({ v: l.slice(i + 1), p: p.join(";") });
  }
  for (const [e, day] of moved) { const s = events.find(x => x.id === e.series_id); if (s) s.skip_days = [...new Set([...(s.skip_days ?? []), day])]; else e.series_id = null; }          // a moved time replaces the one in its series
  return { events, skipped };
}
