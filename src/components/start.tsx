"use client";
import { useState } from "react";
import type { Day } from "@/lib/day";
import { applyPreset, Preset } from "@/lib/presets";
import { useProfile, useSession } from "@/lib/session";
import exam from "@/presets/exam-prep.json"; import simple from "@/presets/simple.json"; import student from "@/presets/student-builder.json";
const LIST = [student, exam, simple, { key: "blank", name: "Blank", about: "Only the pages. You add everything yourself.", trackers: [], today: [{ type: "three", laptop: { w: 7, h: 4 }, phone: { w: 2, h: 3 } }, { type: "evening", laptop: { w: 5, h: 4 }, phone: { w: 2, h: 2 } }] }].map(p => Preset.parse(p));
export function Start({ day }: { day: Day }) {
  const { store } = useSession(), { save } = useProfile(), [busy, set] = useState(""), [error, fail] = useState(false);
  const pick = async (p: Preset) => { set(p.key); fail(false); try { if (!(await store.all("pages")).length) await applyPreset(store, p, day); await save({}); } catch (e) { console.error(e); fail(true); set(""); } };
  return <main id="main" className="startpage"><h1 className="wide">Pick a starting point</h1><p>This sets up your pages, habits and Today screen.</p>{error && <p role="alert" className="note">That did not save. Try once more.</p>}
    <ul>{LIST.map(p => <li key={p.key}><button disabled={!!busy} onClick={() => pick(p)}><span className="wide">{p.name}</span><span>{busy === p.key ? "Setting it up" : p.about}</span>{p.trackers.length > 0 && <span className="startlist">{p.trackers.map(t => <i key={t.key} data-area={t.area}>{t.name}</i>)}</span>}</button></li>)}</ul></main>;
}
