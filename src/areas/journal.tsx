"use client";
import "./areas.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fillDay, tapEntry } from "@/lib/actions";
import { addDays, dayName, monthStart, type Day } from "@/lib/day";
import { LS, ls } from "@/lib/device";
import { newId, stableId } from "@/lib/id";
import { linked } from "@/lib/links";
import { promptById, promptFor, THEMES } from "@/lib/prompts";
import type { Row } from "@/lib/schema";
import { useProfile, useRows, useSession } from "@/lib/session";
import type { Store } from "@/lib/store";
import { near } from "@/components/add";
import { useToday } from "@/components/board";
import { short } from "@/components/charts";
import { Text } from "@/components/form";
import { Icon } from "@/components/icons";
import { PageHead } from "@/components/pagehead";
import { Head, Tile } from "@/components/tile";
import { Sheet, useToast } from "@/components/ui";
import { Moods } from "@/widgets/evening";
type Entry = Row<"journal_entries">; type Note = Row<"notes">;
interface Draft { who: string; day: Day; body: string; good: string[]; tags: string[]; prompt: string }
/** One row a day. A copy in local storage is written on every key press, before anything else happens. */
const idOf = (day: Day) => stableId("journal", day), empty = (e: { body: string; good: string[] }) => !e.body.trim() && !e.good.some(g => g.trim());
const tagsOf = (s: string) => [...new Set(s.split(/[,\n]/).map(x => x.trim().replace(/^#/, "").toLowerCase()).filter(Boolean))].slice(0, 12);
const write = (store: Store, d: Draft) => store.save("journal_entries", { id: idOf(d.day), day: d.day, body: d.body, good: d.good.some(g => g.trim()) ? d.good : [], tags: d.tags, prompt_id: d.prompt, deleted_at: null });

export function JournalPage() {
  const t = useToday(), entries = useRows("journal_entries"), notes = useRows("notes"), { store } = useSession(), [day, go] = useState<Day>(t.day), [note, open] = useState<{ id: string; row: Note | null } | null>(null), [ready, set] = useState(false);
  useEffect(() => { // anything typed but not stored when the page went away is put back first
    let on = true; const d = ls.json<Draft>(LS.draft), q = new URLSearchParams(location.search), at = q.get("day"); if (at && /^\d{4}-\d\d-\d\d$/.test(at) && at <= t.day) go(at);
    void (async () => { if (d && d.who === store.uid) { const have = await store.get("journal_entries", idOf(d.day)); if (!empty(d) && (have?.body !== d.body || JSON.stringify(have?.good ?? []) !== JSON.stringify(d.good.some(Boolean) ? d.good : []))) await write(store, d); if (ls.json<Draft>(LS.draft)?.body === d.body) ls.set(LS.draft, null); } const n = q.get("note"), row = n ? await store.get("notes", n) : null; if (!on) return; if (row) open({ id: row.id, row }); set(true); })();
    return () => { on = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!entries || !notes || !ready) return <PageHead title="Journal" note="Opening your journal" />;
  const mine = entries.filter(e => !e.conflict_of && !empty(e)), month = mine.filter(e => e.day >= monthStart(t.day)).length, own = notes.filter(n => !n.reading_item_id && !n.tags.includes("review"));
  return <><PageHead title="Journal" note={month ? `${month} ${month === 1 ? "entry" : "entries"} this month.` : "A few lines are enough."} />
    <div className="tiles"><Tile w={7} area="journal" className="page"><Page key={day} day={day} row={entries.find(e => e.id === idOf(day))} other={entries.filter(e => e.conflict_of === idOf(day))} entries={mine} go={go} /></Tile>
      <div className="stack" style={{ "--lw": 5, "--lh": 1, "--pw": 2 } as React.CSSProperties}><Before entries={mine} go={go} /><Tile depth={0.4} area="journal"><Past entries={mine} at={day} go={d => { go(d); scrollTo({ top: 0 }); }} /></Tile><Tile depth={0.5}><Notes notes={own} open={row => open({ id: row?.id ?? newId(), row })} /></Tile></div></div>
    <Sheet open={!!note} onClose={() => open(null)} title={note?.row ? "Note" : "New note"} leave="Done" className="notesheet">{note && <NoteForm key={note.id} id={note.id} row={note.row} done={() => open(null)} />}</Sheet></>;
}
function Page({ day, row, other, entries, go }: { day: Day; row?: Entry; other: Entry[]; entries: Entry[]; go: (d: Day) => void }) {
  const t = useToday(), { store } = useSession(), { profile, save } = useProfile(), say = useToast(), today = day === t.day, [body, setBody] = useState(row?.body ?? ""), [good, setGood] = useState<string[]>([0, 1, 2].map(i => row?.good[i] ?? "")), [tags, setTags] = useState((row?.tags ?? []).join(", ")), [state, show] = useState<"" | "saving" | "saved" | "stuck">("");
  const pick = profile.settings.prompt as { day?: Day; swaps?: number; off?: boolean } | undefined, mine = pick?.day === day ? pick : undefined, used = useMemo(() => new Set(entries.filter(e => e.day !== day && e.day > addDays(day, -90) && e.day < addDays(day, 90)).map(e => e.prompt_id)), [entries, day]), [answered, hold] = useState(row?.prompt_id ?? ""), fresh = promptFor(day, used, mine?.swaps ?? 0), prompt = answered ? promptById(answered) : mine?.off ? null : fresh;
  const now = useRef<Draft | null>(null), timer = useRef(0), box = useRef<HTMLTextAreaElement>(null), pid = prompt?.id ?? "", seen = useRef(row?.rev);
  const flush = useCallback(async () => {
    clearTimeout(timer.current); const d = now.current; if (!d) return; now.current = null; show("saving");
    try { await write(store, d); const left = ls.json<Draft>(LS.draft); if (left && left.day === d.day && left.body === d.body && JSON.stringify(left.good) === JSON.stringify(d.good) && JSON.stringify(left.tags) === JSON.stringify(d.tags)) ls.set(LS.draft, null); show(s => (now.current ? s : "saved")); } catch (e) { console.error(e); now.current ??= d; show("stuck"); }
  }, [store]);
  const change = (p: Partial<Pick<Draft, "body" | "good" | "tags">>) => { const d: Draft = { who: store.uid, day, body, good, tags: tagsOf(tags), prompt: pid, ...p }; now.current = d; ls.set(LS.draft, JSON.stringify(d)); if (!answered && pid && d.body.trim()) hold(pid); show("saving"); clearTimeout(timer.current); timer.current = window.setTimeout(flush, 600); };
  const keep = useRef(() => {}); keep.current = () => { void flush().then(async () => { const habit = linked("journal", t.trackers, t.profile); if (!habit || empty({ body, good })) return; const have = t.entries.filter(e => e.tracker_id === habit.id && e.day === day); if (have.some(e => e.value > 0)) return; await store.save("entries", ...(today ? [{ ...tapEntry(habit, have, day, t.min, false) }] : fillDay(habit, have, day, null))); }); };
  useEffect(() => { const away = () => { if (document.hidden) void flush(); }, off = () => { void flush(); }; document.addEventListener("visibilitychange", away); addEventListener("pagehide", off); return () => { document.removeEventListener("visibilitychange", away); removeEventListener("pagehide", off); keep.current(); }; }, [flush]);
  useEffect(() => { if (!row || row.rev === seen.current) return; seen.current = row.rev; if (now.current || document.activeElement === box.current) return; setBody(row.body); setGood([0, 1, 2].map(i => row.good[i] ?? "")); setTags(row.tags.join(", ")); }, [row]);      // written on another device while this page was open
  useEffect(() => { const b = box.current; if (b) { b.style.height = "auto"; b.style.height = `${Math.max(220, b.scrollHeight + 4)}px`; } }, [body]);
  const choose = (p: { swaps?: number; off?: boolean }) => { hold(""); if (now.current) now.current.prompt = ""; void save({ settings: { ...profile.settings, prompt: { day, swaps: mine?.swaps ?? 0, ...p } } }); };
  return <div onBlur={() => keep.current()} className="gap"><div className="daybar"><button className="iconbtn" aria-label="Day before" onClick={() => go(addDays(day, -1))}><Icon name="left" /></button><h2 aria-live="polite">{today ? "Today" : dayName(day).weekday}, {dayName(day).date}{day.slice(0, 4) !== t.day.slice(0, 4) ? ` ${day.slice(0, 4)}` : ""}</h2><button className="iconbtn" aria-label="Day after" disabled={today} onClick={() => go(addDays(day, 1))}><Icon name="right" /></button></div>
    {prompt ? <div className="prompt"><p className="wide" id="q">{prompt.text}</p><div className="promptfoot"><span className="soft">{THEMES[prompt.theme]}</span>{(!answered || !body.trim()) && <><button className="textlink tightlink" onClick={() => choose({ swaps: (mine?.swaps ?? 0) + 1, off: false })}>Another question</button><button className="textlink tightlink" onClick={() => choose({ off: true })}>No question</button></>}</div></div> : <div className="promptfoot"><button className="textlink tightlink" onClick={() => choose({ off: false })}>Give me a question</button></div>}
    <textarea ref={box} className="input writing" aria-label={prompt ? prompt.text : "Write"} value={body} placeholder="Write here" onChange={e => { setBody(e.target.value); change({ body: e.target.value }); }} />
    <fieldset className="field good3"><legend>Three good things</legend>{good.map((g, i) => <input key={i} className="input" aria-label={`Good thing ${i + 1}`} value={g} maxLength={300} autoComplete="off" onChange={e => { const n = good.map((x, k) => (k === i ? e.target.value : x)); setGood(n); change({ good: n }); }} />)}</fieldset>
    <Text label="Tags" value={tags} set={v => { setTags(v); change({ tags: tagsOf(v) }); }} placeholder="family, lab, trip" /><Moods day={day} />
    {other.map(o => <div key={o.id} className="recall"><b>Another version of this day, from a different device</b><p className="keeplines">{o.body}</p><div className="btns tight"><button className="btn solid" onClick={async () => { const b = `${body.trim()}\n\n${o.body}`.trim(); setBody(b); change({ body: b }); await flush(); await store.remove("journal_entries", o.id); say("Both are in one entry now."); }}>Add it to this one</button><button className="btn plain" onClick={async () => say("That version is removed.", await store.remove("journal_entries", o.id))}>Remove it</button></div></div>)}
    <div className="pagefoot"><p className="soft small" role="status">{state === "saving" ? "Saving" : state === "saved" ? "Saved" : state === "stuck" ? "Not stored yet. Your words are kept on this device, and the next key press tries again." : ""}</p>{row && !empty(row) && <button className="btn plain" onClick={async () => { now.current = null; clearTimeout(timer.current); ls.set(LS.draft, null); const old = { ...row }, undo = await store.remove("journal_entries", row.id); setBody(""); setGood(["", "", ""]); setTags(""); hold(""); say("Entry removed.", async () => { await undo(); setBody(old.body); setGood([0, 1, 2].map(i => old.good[i] ?? "")); setTags(old.tags.join(", ")); hold(old.prompt_id); }); }}>Remove this entry</button>}</div>
    <p className="soft small tight">Entries are private to your account but not encrypted. Whoever runs the database could read them.</p></div>;
}
/** The same date in earlier years. */
function Before({ entries, go }: { entries: Entry[]; go: (d: Day) => void }) {
  const t = useToday(), old = entries.filter(e => e.day.slice(5) === t.day.slice(5) && e.day < t.day).sort((a, b) => b.day.localeCompare(a.day))[0]; if (!old) return null; const n = Number(t.day.slice(0, 4)) - Number(old.day.slice(0, 4));
  return <Tile depth={0.35} className="slabtile"><Head title={n === 1 ? "A year ago today" : `${n} years ago today`} /><p className="keeplines clamp">{old.body || old.good.filter(Boolean).join(". ")}</p><button className="textlink self onslab" onClick={() => go(old.day)}>Read it</button></Tile>;
}
function Past({ entries, at, go }: { entries: Entry[]; at: Day; go: (d: Day) => void }) {
  const t = useToday(), [find, type] = useState(""), [tag, pick] = useState(""), [n, more] = useState(6), q = find.trim().toLowerCase(), tags = useMemo(() => { const m = new Map<string, number>(); for (const e of entries) for (const x of e.tags) m.set(x, (m.get(x) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x[0]); }, [entries]);
  const list = entries.filter(e => (!tag || e.tags.includes(tag)) && (!q || `${e.body} ${e.good.join(" ")} ${e.tags.join(" ")} ${promptById(e.prompt_id)?.text ?? ""}`.toLowerCase().includes(q))).sort((a, b) => b.day.localeCompare(a.day));
  return <><Head title="Past entries">{entries.length > 0 && <p className="soft num">{entries.length}</p>}</Head>{entries.length > 0 && <input className="input" type="search" aria-label="Search entries" placeholder="Search" value={find} onChange={e => type(e.target.value)} />}{tags.length > 0 && <div className="filters topgap" role="group" aria-label="Tags">{tags.map(x => <button key={x} className="chip" aria-pressed={tag === x} onClick={() => pick(tag === x ? "" : x)}>{x}</button>)}</div>}
    {list.length ? <ul className="notelist">{list.slice(0, n).map(e => <li key={e.id}><button aria-current={e.day === at || undefined} onClick={() => go(e.day)}><b>{e.day.slice(0, 4) === t.day.slice(0, 4) ? near(e.day, t.day) : `${short(e.day)} ${e.day.slice(0, 4)}`}</b><p>{e.body || e.good.filter(Boolean).join(". ")}</p></button></li>)}</ul> : <p className="soft">{entries.length ? "Nothing matches that." : "What you write is kept here, by day."}</p>}{list.length > n && <button className="textlink self" onClick={() => more(n + 12)}>Show more</button>}</>;
}
function Notes({ notes, open }: { notes: Note[]; open: (n: Note | null) => void }) {
  const [find, type] = useState(""), [n, more] = useState(5), q = find.trim().toLowerCase(), list = notes.filter(x => !q || `${x.title} ${x.body} ${x.tags.join(" ")}`.toLowerCase().includes(q)).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return <><Head title="Notes"><button className="textlink tightlink" onClick={() => open(null)}>New note</button></Head>{notes.length > 5 && <input className="input" type="search" aria-label="Search notes" placeholder="Search" value={find} onChange={e => type(e.target.value)} />}{list.length ? <ul className="notelist">{list.slice(0, n).map(x => <li key={x.id}><button onClick={() => open(x)}><b>{x.title || x.body.split("\n")[0].slice(0, 60)}</b><p>{x.body.replace(/\n+/g, ", ")}</p>{x.tags.length > 0 && <span className="soft">{x.tags.join(", ")}</span>}</button></li>)}</ul> : <p className="soft">{q ? "Nothing matches that." : "For lists, plans and anything that does not belong to a day."}</p>}{list.length > n && <button className="textlink self" onClick={() => more(n + 10)}>Show more</button>}</>;
}
/** Saves as you type and again when it closes, so there is no way to lose it. */
function NoteForm({ id, row, done }: { id: string; row: Note | null; done: () => void }) {
  const { store } = useSession(), say = useToast(), [title, a] = useState(row?.title ?? ""), [body, b] = useState(row?.body ?? ""), [tags, c] = useState((row?.tags ?? []).join(", ")), dirty = useRef(false), last = useRef({ title, body, tags }); last.current = { title, body, tags };
  const keep = useCallback(async () => { const n = last.current; if (!dirty.current || (!n.title.trim() && !n.body.trim())) return; dirty.current = false; await store.save("notes", { id, title: n.title.trim(), body: n.body, tags: tagsOf(n.tags) }); }, [store, id]);
  useEffect(() => { if (!dirty.current) return; const w = setTimeout(keep, 600); return () => clearTimeout(w); }, [title, body, tags, keep]); useEffect(() => { const h = () => { void keep(); }; addEventListener("pagehide", h); document.addEventListener("visibilitychange", h); return () => { removeEventListener("pagehide", h); document.removeEventListener("visibilitychange", h); void keep(); }; }, [keep]);
  const on = (f: (v: string) => void) => (v: string) => { dirty.current = true; f(v); };
  return <div className="gap"><Text label="Title" value={title} set={on(a)} autoFocus={!row} /><div className="field"><label htmlFor="notebody">Note</label><textarea id="notebody" className="input" rows={10} value={body} onChange={e => on(b)(e.target.value)} /></div><Text label="Tags" value={tags} set={on(c)} placeholder="trip, project" /><div className="pagefoot"><p className="soft small">Saves as you type.</p><button className="btn plain" onClick={async () => { dirty.current = false; const had = await store.get("notes", id); if (had) say("Note removed.", await store.remove("notes", id)); done(); }}>Remove</button></div></div>;
}
