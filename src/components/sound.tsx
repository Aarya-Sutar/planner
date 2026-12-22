"use client";
import { useState, useSyncExternalStore } from "react";
import { nowPlaying, onSound, play, saveSound, setVolume, soundPrefs, type Noise } from "@/lib/sound";
import { Seg, Toggle } from "./form";
export function SoundPick({ scene = false }: { scene?: boolean }) {
  const on = useSyncExternalStore(onSound, nowPlaying, () => "" as Noise), [p, set] = useState(soundPrefs), pick = (n: Noise) => play(n);
  return <div className={scene ? "scenesound" : "gap"}><Seg<Noise> label="Background sound" shown={!scene} value={on} set={pick} options={[["", "Quiet"], ["brown", "Brown noise"], ["rain", "Rain"]]} />
    {(on || !scene) && <label className="volume"><span className={scene ? "sr" : ""}>Volume</span><input type="range" min="0" max="1" step="0.05" value={p.volume} onChange={e => { const v = Number(e.target.value); setVolume(v); set({ ...p, volume: v }); }} /></label>}
    {!scene && <Toggle label="A soft bell when time is up" on={p.bell} set={v => { saveSound({ bell: v }); set({ ...p, bell: v }); if (v) void import("@/lib/sound").then(s => s.bell()); }} />}</div>;
}
