"use client";
import { usePathname, useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState } from "react";
import { logEntry, saveUndo } from "@/lib/actions";
import { addDays, dayName, span, time, type Day } from "@/lib/day";
import { linked } from "@/lib/links";
import { money } from "@/lib/money";
import { quick, type Guess } from "@/lib/quick";
import { logReading } from "@/lib/reading";
import { useRows, useSession } from "@/lib/session";
import { useToday } from "./board";
import { short } from "./charts";
import { useEditor } from "./editor";
import { Icon } from "./icons";
import { hrefOf } from "./shell";
import { useToast } from "./ui";
export const near = (d: Day, today: Day) => (d === today ? "today" : d === addDays(today, 1) ? "tomorrow" : d === addDays(today, -1) ? "yesterday" : d > today && d < addDays(today, 7) ? dayName(d).weekday : short(d));
const HINTS: Record<string, string[]> = { "": ["Gym 4pm tomorrow", "Chai 20", "Read 15 pages"], calendar: ["Dentist Friday 11:30", "Lab 2 to 4 pm Tuesday"], habits: ["Morning walk", "Read 15 pages"], health: ["Weight 71.2", "Gym"], focus: ["Finish the report by 9pm", "Essay 90 min Thursday"], money: ["Chai 20", "Earned 5000 freelance"], reading: ["Read 15 pages"], journal: ["Call Meera tomorrow"], insights: ["Weight 71.2"] };
interface Opt { key: string; icon: string; text: string; side?: string; go: () => unknown }
/** One box: it says what it understood before saving anything, and finds what is already there. */
export function Finder({ text: first = "", onClose }: { text?: string; onClose: () => void }) {
  const { store } = useSession(), t = useToday(), edit = useEditor(), router = useRouter(), path = usePathname(), say = useToast(), id = useId(), input = useRef<HTMLInputElement>(null), [text, type] = useState(first), [pick, set] = useState<number | null>(null), [ask, nudge] = useState(false);
  const tasks = useRows("tasks"), events = useRows("events"), notes = useRows("notes"), journal = useRows("journal_entries"), spent = useRows("transactions"), q = text.trim().toLowerCase(), show = (p: number) => (t.profile.settings.hideMoney ? "" : money(p, t.profile.currency, t.profile.locale));
  const read = useMemo(() => quick(text, t), [text, t]), done = (what: string, undo: () => Promise<unknown>) => { onClose(); say(what, undo); };
  const apply = async (g: Guess) => {
    if (g.kind === "event") return done(`${g.title} added for ${near(g.day, t.day)}, ${time(g.start)}.`, await saveUndo(store, "events", { title: g.title, day: g.day, start_min: g.start, end_min: g.end, area: g.area }));
    if (g.kind === "task") return done(`${g.title} added.`, await saveUndo(store, "tasks", { title: g.title, area: g.area, estimate_min: g.estimate, ...(g.due != null ? { due_day: g.day, due_min: g.due } : { day: g.day }), position: Math.max(0, ...(tasks ?? []).map(x => x.position)) + 1 }));
    if (g.kind === "money") return done(`${money(g.paise, t.profile.currency, t.profile.locale)} ${g.direction === "in" ? "earned" : "spent"}, ${g.category}.`, await saveUndo(store, "transactions", { day: g.day, amount_paise: g.paise, direction: g.direction, category: g.category, note: g.note }));
    const book = t.books.filter(b => b.status === "now" && b.unit === "page").sort((a, b) => a.position - b.position)[0], habit = linked("reading", t.trackers, t.profile);
    if (book && habit?.id === g.tracker.id && g.tracker.kind === "count" && g.day === t.day) return done(`${g.value} pages of ${book.title}.`, (await logReading(store, book, book.done + g.value, t.day, t.min, habit)).undo);
    done(`${g.tracker.name} saved${g.day === t.day ? "" : ` for ${near(g.day, t.day)}`}.`, await logEntry(store, g.tracker, g.value, g.day, g.day === t.day ? t.min : 720, g.note));
  };
  const said = (g: Guess): [string, string, string] => g.kind === "event" ? ["calendar", g.title, `Event ${near(g.day, t.day)}, ${time(g.start)} to ${time(g.end)}`] : g.kind === "task" ? ["habits", g.title, ["Task", g.day ? near(g.day, t.day) : "", g.due != null ? `by ${time(g.due)}` : "", g.estimate ? span(g.estimate) : ""].filter(Boolean).join(", ").replace("Task, ", "Task for ").replace("Task for by", "Task, by").replace(/Task for (?=\d+ (min|h))/, "Task, ")] : g.kind === "money" ? ["money", `${money(g.paise, t.profile.currency, t.profile.locale)}${g.note ? ` for ${g.note.charAt(0).toLowerCase() + g.note.slice(1)}` : ""}`, `${g.direction === "in" ? "Earned" : "Spent"}, ${g.category}${g.day === t.day ? "" : `, ${near(g.day, t.day)}`}`] : [g.tracker.area, `${g.tracker.name}${g.tracker.kind === "tick" || g.tracker.kind === "choice" ? "" : `, ${g.tracker.kind === "duration" ? span(g.value) : `${g.value} ${g.tracker.unit}`}`}`, `${g.tracker.kind === "tick" ? "Mark it done" : "Log it"} for ${near(g.day, t.day)}${g.note ? `, ${g.note.toLowerCase()}` : ""}`];
  const adds: Opt[] = q ? read.guesses.map((g, i) => { const [icon, a, b] = said(g); return { key: "g" + i, icon, text: a, side: b, go: () => apply(g) }; }) : [];
  const nav = (href: string) => () => { onClose(); router.push(href); }, has = (s: string) => s.toLowerCase().includes(q), finds: Opt[] = [];
  for (const p of [...t.pages.filter(p => !p.hidden).sort((a, b) => a.position - b.position).map(p => [p.title, p.icon, hrefOf(p)]), ["Settings", "settings", "/app/settings/"]]) if (!q || has(p[0])) finds.push({ key: p[2], icon: p[1], text: p[0], side: "Go to page", go: nav(p[2]) });
  if (q.length > 1) {
    (tasks ?? []).filter(x => has(x.title)).slice(-5).forEach(x => finds.push({ key: x.id, icon: "habits", text: x.title, side: x.done_day ? "Finished task" : "Task", go: () => edit({ t: "task", row: x }) })); (events ?? []).filter(x => has(x.title)).slice(-5).forEach(x => finds.push({ key: x.id, icon: "calendar", text: x.title, side: x.repeat ? "Repeating event" : `Event ${short(x.day)}`, go: () => edit({ t: "event", row: x }) }));
    t.trackers.filter(x => has(x.name)).slice(0, 5).forEach(x => finds.push({ key: x.id, icon: x.area, text: x.name, side: "Habit", go: () => edit({ t: "habit", row: x }) })); t.books.filter(x => has(x.title + " " + x.author)).slice(0, 5).forEach(x => finds.push({ key: x.id, icon: "reading", text: x.title, side: x.author || "Reading", go: nav(`/app/reading/?id=${x.id}`) }));
    (notes ?? []).filter(x => !x.tags.includes("review") && has(x.title + " " + x.body)).slice(-5).forEach(x => finds.push({ key: x.id, icon: "page", text: x.title || x.body.slice(0, 60), side: "Note", go: nav(`/app/journal/?note=${x.id}`) })); (journal ?? []).filter(x => has(x.body + " " + x.good.join(" "))).slice(-5).forEach(x => finds.push({ key: x.id, icon: "journal", text: x.body.slice(0, 70), side: short(x.day), go: nav(`/app/journal/?day=${x.day}`) })); (spent ?? []).filter(x => has(x.note + " " + x.category)).slice(-4).forEach(x => finds.push({ key: x.id, icon: "money", text: x.note || x.category, side: `${show(x.amount_paise)} ${short(x.day)}`.trim(), go: nav("/app/money/") }));
  }
  const list = [...adds, ...finds], on = pick ?? (q && read.sure ? 0 : null), page = path.split("/")[2] ?? "", hints = HINTS[page] ?? HINTS[""];
  const key = (e: React.KeyboardEvent) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (list.length) { const n = ((on ?? (e.key === "ArrowDown" ? -1 : 0)) + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length; set(n); document.getElementById(`${id}-${n}`)?.scrollIntoView({ block: "nearest" }); } } else if (e.key === "Enter") { e.preventDefault(); if (on != null) void list[on]?.go(); else if (q) { nudge(true); set(0); } } };
  const opt = (o: Opt, i: number) => <li key={o.key} id={`${id}-${i}`} role="option" aria-selected={i === on} onClick={() => o.go()} onPointerMove={e => { if (e.pointerType === "mouse" && i !== pick) set(i); }}><Icon name={o.icon} /><span className="otext">{o.text}</span>{o.side && <span className="soft oside">{o.side}</span>}</li>;
  return <div className="find"><div className="findtop"><input ref={input} autoFocus className="input" role="combobox" aria-expanded aria-controls={id} aria-activedescendant={on != null ? `${id}-${on}` : undefined} aria-label="Add something in plain words, or find something" placeholder={hints[0]} value={text} maxLength={300} onChange={e => { type(e.target.value); set(null); nudge(false); }} onKeyDown={key} enterKeyHint="done" autoComplete="off" autoCapitalize="sentences" /><button className="btn plain" onClick={onClose}>Close</button></div>
    {!q && <p className="soft tryrow">Try {hints.map(h => <button key={h} className="chip" onClick={() => { type(h); input.current?.focus(); }}>{h}</button>)}</p>}
    {q && adds.length > 0 && <p className="lab small" id={`${id}-l`} role="status">{read.sure && !ask ? "Add this" : "Which one did you mean?"}</p>}
    <ul id={id} role="listbox" aria-label="What to add or open">{adds.map(opt)}{q && finds.length > 0 && <li role="presentation" className="lab small split">Already here</li>}{finds.map((o, i) => opt(o, adds.length + i))}</ul></div>;
}
