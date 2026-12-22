"use client";
import { useToday } from "@/components/board";
import { closeId, useDayEnds } from "@/components/closing";
import { useSession } from "@/lib/session";
export const MOODS = ["Rough", "Low", "Okay", "Good", "Great"];
/** Mood is the number of rings, not a face. */
export function Moods({ day }: { day?: string }) {
  const { store } = useSession(), t = useToday(), d = day ?? t.day, row = t.closes.find(c => c.day === d);
  return <fieldset className="moodset"><legend className="h2">{d === t.day ? "How is today going?" : "How was it?"}</legend><div className="moods">{MOODS.map((m, i) => <label key={m}><input type="radio" name={`mood-${d}`} value={i} checked={row?.mood === i} onChange={() => store.save("day_closes", { id: closeId(d), day: d, mood: i, closed: !!row?.closed })} /><svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{Array.from({ length: i + 1 }, (_, k) => <circle key={k} cx="18" cy="18" r={3 + k * 3.2} />)}</svg>{m}</label>)}</div></fieldset>;
}
export function Evening() {
  const t = useToday(), { close } = useDayEnds();
  return <><Moods /><button className="btn solid push wfull" disabled={!!t.closed} onClick={close}>{t.closed ? "Today is closed" : "Close the day"}</button></>;
}
