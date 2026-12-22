/* Choices that belong to this device rather than the person: theme and how much moves. */
export const LS = { mode: "planner:mode", user: "planner:user", theme: "planner:theme", motion: "planner:motion", focus: "planner:focus", draft: "planner:draft", sound: "planner:sound", calendar: "planner:calendar", accent: "planner:accent", density: "planner:density", own: "planner:own" };
export const ls = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string | null) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private window */ } },
  json: <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? "null") as T | null; } catch { return null; } },
};
/** True while this browser shows the sample, or a planner that has no account behind it. */
export const isLocal = () => { const m = ls.get(LS.mode); return m === "demo" || m === "own"; };
export type Theme = "system" | "light" | "dark"; export type Motion = "full" | "calm" | "off"; export type Accent = "blue" | "pine" | "plum" | "ink"; export type Density = "roomy" | "compact";
export function applyDevice() {
  const h = document.documentElement, t = ls.get(LS.theme), m = ls.get(LS.motion);
  if (t === "light" || t === "dark") h.dataset.theme = t; else delete h.dataset.theme;
  h.classList.toggle("still", m === "calm" || m === "off"); h.dataset.motion = m ?? "full";
  for (const [k, plain] of [["accent", "blue"], ["density", "roomy"]] as const) { const v = ls.get(LS[k]); if (v && v !== plain) h.dataset[k] = v; else delete h.dataset[k]; }
}
/** Calm and Off both keep the ring from flying. Calm still fades, Off does not. */
export const isCalm = () => document.documentElement.classList.contains("still") || matchMedia("(prefers-reduced-motion: reduce)").matches;
