"use client";
/* The first minute and a half: pick a starting point, keep the habits that fit, say what today is for, and open the day. */
import { useEffect, useRef, useState } from "react";
import type { Day } from "@/lib/day";
import type { New, Table } from "@/lib/schema";
import { applyPreset, Preset } from "@/lib/presets";
import { profileId, useSession } from "@/lib/session";
import exam from "@/presets/exam-prep.json"; import simple from "@/presets/simple.json"; import student from "@/presets/student-builder.json";
import { number, Text } from "./form";
import { Check } from "./icons";
const LIST = [student, exam, simple, { key: "blank", name: "Blank", about: "Only the pages. You add everything yourself.", trackers: [], today: [{ type: "habits", laptop: { w: 7, h: 4 }, phone: { w: 2, h: 4 } }, { type: "three", laptop: { w: 5, h: 4 }, phone: { w: 2, h: 3 } }, { type: "evening", laptop: { w: 7, h: 3 }, phone: { w: 2, h: 2 } }] }].map(p => Preset.parse(p));
export function Start({ day }: { day: Day }) {
  const { store } = useSession(), [p, pick] = useState<Preset | null>(null), [off, drop] = useState<string[]>([]), [three, plan] = useState(["", "", ""]), [budget, cap] = useState(""), [busy, wait] = useState(false), [error, fail] = useState(""), file = useRef<HTMLInputElement>(null), top = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { if (moved.current) { scrollTo(0, 0); top.current?.focus({ preventScroll: true }); } moved.current = true; }, [p]);
  const profile = (more: New<"profiles"> = {}): [Table, New<Table>[]] => ["profiles", [{ id: profileId(store.uid), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, ...more } as New<Table>]];
  const choose = (x: Preset) => { drop([]); fail(""); pick(x); };
  const open = async (e: React.FormEvent) => {
    e.preventDefault(); const cash = budget.trim() ? number(budget) : null; if (budget.trim() && cash == null) return fail("Type the budget as a number, like 12000."); wait(true); fail("");
    const tasks = three.map(x => x.trim()).filter(Boolean).map((title, i) => ({ title, day, top_day: day, position: i })) as New<"tasks">[];
    try { await applyPreset(store, p!, day, { without: off, more: [...(tasks.length ? [["tasks", tasks as New<Table>[]] as [Table, New<Table>[]]] : []), profile(cash == null ? {} : { budget_paise: Math.round(cash * 100) })] }); } catch (x) { console.error(x); fail("That did not save. Try once more."); wait(false); }
  };
  /** Either a copy of a whole planner, or a starting point someone made. */
  const bring = async (f?: File) => {
    if (file.current) file.current.value = ""; if (!f) return; fail(""); const [b, { readFile }] = await Promise.all([import("@/lib/backup"), import("./data")]), data = await readFile(f), made = Preset.safeParse(data); if (made.success) return choose(made.data);
    const s = b.unpack(data); if (typeof s === "string") return fail(s); wait(true);
    try { const x = await b.plan(store, s.rows, "merge", profileId(store.uid)), pages = s.rows.pages?.some(q => q.kind === "builtin"), has = s.rows.profiles?.length; if (!pages) await applyPreset(store, LIST[3], day); await b.carryOut(store, x); if (!has) await store.saveMany([profile()]); } catch (x) { console.error(x); fail("That file could not be brought in. Nothing was changed."); wait(false); }
  };
  const alert = error && <p role="alert" className="note">{error}</p>;
  if (!p) return <main id="main" className="startpage"><h1 ref={top} tabIndex={-1} className="wide">Pick a starting point</h1><p>This sets up your pages, habits and Today screen. You can change all of it later.</p>{alert}
    <ul>{LIST.map(x => <li key={x.key}><button disabled={busy} onClick={() => choose(x)}><span className="wide">{x.name}</span><span>{x.about}</span>{x.trackers.length > 0 && <span className="startlist">{x.trackers.map(t => <i key={t.key} data-area={t.area}>{t.name}</i>)}</span>}</button></li>)}</ul>
    <div className="filebtns"><input ref={file} type="file" accept=".json,application/json" className="sr" tabIndex={-1} aria-hidden="true" onChange={e => bring(e.target.files?.[0])} /><button className="textlink" disabled={busy} onClick={() => file.current?.click()}>{busy ? "Bringing it in" : "I have a file from before"}</button></div></main>;
  const on = p.trackers.filter(t => !off.includes(t.key)), money = !p.hidden.includes("money");
  return <main id="main" className="startpage"><div className="setuphead"><div><h1 ref={top} tabIndex={-1} className="wide">Make it fit</h1><p>{p.trackers.length ? "Keep what you would really do on a tired day. The rest can wait." : "Two quick things and your day is open."}</p></div><Rings areas={on.map(t => t.area)} /></div>{alert}
    <form className="setup" onSubmit={open}>{p.trackers.length > 0 && <section className="tile gap"><h2>Your habits</h2><div className="fitlist">{p.trackers.map(t => <label key={t.key} data-area={t.area}><input type="checkbox" checked={!off.includes(t.key)} onChange={e => drop(e.target.checked ? off.filter(k => k !== t.key) : [...off, t.key])} /><i className="box" aria-hidden="true"><Check /></i><span><b>{t.name}</b><small>{t.goal_label || (t.direction === "record" ? "Noted when you like" : "")}</small></span></label>)}</div></section>}
      <section className="tile gap"><h2>What would make today a good day?</h2><p className="soft">Up to three. One is plenty.</p>{three.map((v, i) => <Text key={i} label={["First", "Second", "Third"][i]} value={v} set={x => plan(three.map((y, k) => (k === i ? x : y)))} placeholder={i ? "You can skip this" : "Finish the lab report"} />)}</section>
      {money && <section className="tile gap"><h2>What can you spend in a month?</h2><Text label="Monthly budget in rupees" hint="Skip it if you do not want to track money." value={budget} set={cap} inputMode="decimal" placeholder="12000" /></section>}
      <div className="setupend"><button className="btn act" disabled={busy}>{busy ? "Setting it up" : "Open my day"}</button><button type="button" className="btn plain" disabled={busy} onClick={() => pick(null)}>Pick another</button></div></form></main>;
}
/** One mark in the ring for each habit kept, so the choice is seen as well as counted. */
function Rings({ areas }: { areas: string[] }) {
  const n = Math.max(1, areas.length), at = (a: number, r: number) => `${(56 + r * Math.sin(a)).toFixed(1)} ${(56 - r * Math.cos(a)).toFixed(1)}`;
  return <svg viewBox="0 0 112 112" role="img" aria-label={`${areas.length} ${areas.length === 1 ? "habit" : "habits"} chosen`}>{[16, 25, 34].map(r => <circle key={r} cx="56" cy="56" r={r} fill="none" stroke="var(--line)" strokeWidth="2" />)}<circle cx="56" cy="56" r="46" fill="none" stroke="var(--sunk)" strokeWidth="10" />{areas.map((a, i) => { const gap = n > 1 ? 0.09 : 0, s = (i / n) * 2 * Math.PI + gap, e = ((i + 1) / n) * 2 * Math.PI - gap - (n === 1 ? 0.01 : 0); return <path key={i} data-area={a} d={`M${at(s, 46)}A46 46 0 ${e - s > Math.PI ? 1 : 0} 1 ${at(e, 46)}`} fill="none" stroke="var(--tone)" strokeWidth="10" />; })}</svg>;
}
