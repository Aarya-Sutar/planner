/* Background sound made on the device, so nothing is downloaded and it works offline. Only ever starts from a tap. */
import { LS, ls } from "./device";
export type Noise = "" | "brown" | "rain"; export interface SoundPrefs { noise: Noise; volume: number; bell: boolean }
export const soundPrefs = (): SoundPrefs => ({ noise: "", volume: 0.5, bell: false, ...ls.json<Partial<SoundPrefs>>(LS.sound) });
export const saveSound = (p: Partial<SoundPrefs>) => { ls.set(LS.sound, JSON.stringify({ ...soundPrefs(), ...p })); };
let ctx: AudioContext | null = null, out: GainNode | null = null, playing: { stop: () => void; kind: Noise } | null = null; const watch = new Set<() => void>();
export const onSound = (f: () => void) => { watch.add(f); return () => { watch.delete(f); }; }; export const nowPlaying = (): Noise => playing?.kind ?? "";
const audio = () => { if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.connect(ctx.destination); } void ctx.resume(); return ctx; };
function loop(c: AudioContext, kind: "brown" | "white") {
  const n = c.sampleRate * 8, over = c.sampleRate, b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), raw = new Float32Array(n + over); let last = 0; for (let i = 0; i < raw.length; i++) { const w = Math.random() * 2 - 1; if (kind === "brown") { last = (last + 0.02 * w) / 1.02; raw[i] = last * 3.2; } else raw[i] = w * 0.5; } for (let i = 0; i < n; i++) { const k = i / over; d[i] = k < 1 ? raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k) : raw[i]; } }      // the end runs into the start, so the loop has no seam
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s;
}
export function play(kind: Noise) {
  playing?.stop(); playing = null; if (kind) {
    const c = audio(), g = c.createGain(), src = loop(c, kind === "brown" ? "brown" : "white"), stops: (() => void)[] = []; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(kind === "brown" ? 0.5 : 0.34, c.currentTime + 1.2); g.connect(out!); setVolume(soundPrefs().volume);
    if (kind === "brown") src.connect(g); else {
      const low = c.createBiquadFilter(), high = c.createBiquadFilter(), sway = c.createOscillator(), depth = c.createGain(); high.type = "highpass"; high.frequency.value = 500; low.type = "lowpass"; low.frequency.value = 5200; sway.frequency.value = 0.09; depth.gain.value = 900; sway.connect(depth).connect(low.frequency); sway.start(); src.connect(high).connect(low).connect(g);
      const drops = setInterval(() => { if (c.state !== "running") return; for (let i = 0; i < 5; i++) { const at = c.currentTime + Math.random() * 0.4, o = c.createOscillator(), e = c.createGain(), pan = c.createStereoPanner(), f = 900 + Math.random() * 2600; pan.pan.value = Math.random() * 1.6 - 0.8; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 0.6, at + 0.05); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(0.03 + Math.random() * 0.05, at + 0.004); e.gain.exponentialRampToValueAtTime(0.0004, at + 0.07); o.connect(e).connect(pan).connect(g); o.start(at); o.stop(at + 0.09); } }, 400); stops.push(() => { clearInterval(drops); sway.stop(); });
    }
    src.start(); playing = { kind, stop: () => { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.25); setTimeout(() => { src.stop(); stops.forEach(f => f()); g.disconnect(); }, 1400); } };
  }
  saveSound({ noise: kind }); watch.forEach(f => f());
}
export const hush = () => { const was = soundPrefs().noise; if (playing) play(""); saveSound({ noise: was }); };
export function setVolume(v: number) { if (ctx && out) out.gain.setTargetAtTime(v * v, ctx.currentTime, 0.05); saveSound({ volume: v }); }
/** A soft struck bowl, for the start and the end. */
export function bell() { const c = audio(), t = c.currentTime; setVolume(soundPrefs().volume); [[220, 0.3, 5], [554, 0.12, 3.4], [907, 0.06, 2.2]].forEach(([f, v, d]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0002, t + d); o.connect(g).connect(out!); o.start(t); o.stop(t + d); }); }
