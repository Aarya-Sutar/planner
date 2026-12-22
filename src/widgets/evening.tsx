"use client";
import { useToday } from "@/components/board";
import { closeId, useClosing } from "@/components/closing";
import { useSession } from "@/lib/session";
const MOODS = ["Rough", "Low", "Okay", "Good", "Great"];
/** Mood is the number of rings, not a face. */
export function Evening() {
  const { store } = useSession(), t = useToday(), close = useClosing();
  return <><fieldset className="moodset" disabled={!!t.closed}><legend className="h2">How is today going?</legend><div className="moods">{MOODS.map((m, i) => <label key={m}><input type="radio" name="mood" value={i} checked={t.mood === i} onChange={() => store.save("day_closes", { id: closeId(t.day), day: t.day, mood: i, closed: !!t.closed })} /><svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{Array.from({ length: i + 1 }, (_, k) => <circle key={k} cx="18" cy="18" r={3 + k * 3.2} />)}</svg>{m}</label>)}</div></fieldset>
    <button className="btn solid push wfull" disabled={!!t.closed} onClick={close}>{t.closed ? "Today is closed" : "Close the day"}</button></>;
}
