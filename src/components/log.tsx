"use client";
/* Writing an amount against anything tracked, today or on an earlier day, and putting right what was written before. */
import { useState } from "react";
import { saveUndo, undoAll } from "@/lib/actions";
import { near, time } from "@/lib/day";
import { stableId } from "@/lib/id";
import type { New, Tracker } from "@/lib/schema";
import { useSession } from "@/lib/session";
import { adds } from "@/lib/trackers";
import { amount } from "@/widgets/tracker";
import { useToday } from "./board";
import { Field, number, Seg, Text } from "./form";
import { HowMuch, unitLabel } from "./howmuch";
import { Icon } from "./icons";
import { useToast } from "./ui";
export function LogForm({ row: t, done }: { row: Tracker; done: () => void }) {
  const { store } = useSession(), { entries, day: today, min } = useToday(), say = useToast(), [day, setDay] = useState(today), [v, setV] = useState(t.kind === "count" && t.schedule.type === "week" ? "1" : ""), [part, pick] = useState(""), [note, setNote] = useState(""), [error, fail] = useState("");
  const mine = entries.filter(e => e.tracker_id === t.id && (e.value > 0 || e.note)).sort((a, b) => b.day.localeCompare(a.day) || (b.minute ?? 0) - (a.minute ?? 0)), on = mine.filter(e => e.day === day), typed = t.kind === "count" || t.kind === "duration" || t.kind === "number" || t.kind === "score" || t.kind === "money", before = on.reduce((a, e) => a + e.value, 0), after = adds(t) && before > 0 && number(v) ? before + number(v)! : 0;
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); const n = typed ? number(v) : t.kind === "rating" ? Number(part) : 1; if (typed && !n) return fail("Type a number above zero."); if (!typed && t.kind !== "tick" && !part) return fail("Pick one."); if (t.kind === "score" && t.goal && n! > t.goal) return fail(`The most is ${t.goal}.`); if (!day || day > today) return fail("Pick today or an earlier day.");
    const base: New<"entries"> = { tracker_id: t.id, day, note: note.trim(), minute: day === today ? min : null, tiny: false, minutes: t.kind === "duration" ? Math.round(n!) : (t.minutes ?? 10), deleted_at: null }, once = t.kind === "tick" || t.kind === "choice" || t.kind === "rating";
    const undo = t.kind === "choice" || t.kind === "tick" ? undoAll(await store.remove("entries", ...on.map(x => x.id)), await saveUndo(store, "entries", { ...base, id: stableId(t.id, day), part, value: 1 })) : await saveUndo(store, "entries", { ...base, ...(once ? { id: stableId(t.id, day) } : t.kind === "ticks" ? { id: stableId(t.id, day, part) } : {}), part: t.kind === "ticks" ? part : "", value: Math.round(n! * 100) / 100 }); done(); say(`${t.name} saved${day === today ? "" : ` for ${near(day, today)}`}.`, undo);
  };
  const label = t.kind === "score" ? `Score${t.goal ? `, out of ${t.goal}` : ""}` : unitLabel(t), put = (x: string) => { setV(x); fail(""); };
  return <form className="gap" onSubmit={save}>{adds(t) ? <HowMuch t={t} value={v} set={put} label={t.kind === "duration" && before ? "How much more" : undefined} autoFocus /> : typed ? <Text label={label} value={v} set={put} inputMode="decimal" autoFocus /> : t.kind === "rating" ? <Seg label="From 1, low, to 5, high" shown value={part} set={pick} options={["1", "2", "3", "4", "5"].map(x => [x, x] as const)} /> : t.kind === "ticks" || t.kind === "choice" ? <fieldset className="field"><legend>{t.kind === "ticks" ? "Which part" : "Which one"}</legend><div className="chips">{t.parts.map(p => <button key={p} type="button" className="chip" aria-pressed={part === p} onClick={() => { pick(p); fail(""); }}>{p}</button>)}</div></fieldset> : null}
    {error && <p role="alert">{error}</p>}{adds(t) && before > 0 && <p className="soft num tight">{after ? `That makes ${amount(t, after)}` : `${amount(t, before)} so far`} {near(day, today)}.</p>}<div className="pair"><Field label="Day">{id => <input id={id} type="date" className="input" value={day} max={today} onChange={e => setDay(e.target.value)} />}</Field><Text label="Note" value={note} set={setNote} placeholder="You can skip this" /></div><button className="btn act">Save</button>
    {mine.length > 0 && <div><h3 className="lab">Last ones</h3><ul className="loglines num">{mine.slice(0, 6).map(e => <li key={e.id}><span><b>{t.kind === "ticks" || t.kind === "choice" ? e.part || "Done" : t.kind === "tick" ? "Done" : amount(t, e.value)}</b><span className="soft">{near(e.day, today)}{e.minute != null && e.day === today ? `, ${time(e.minute)}` : ""}{e.note ? `. ${e.note}` : ""}</span></span><button type="button" className="iconbtn" aria-label={`Remove the one from ${near(e.day, today)}`} onClick={async () => say("Removed.", await store.remove("entries", e.id))}><Icon name="bin" /></button></li>)}</ul></div>}</form>;
}
