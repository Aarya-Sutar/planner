/* Choices that belong to this device rather than the person: theme and how much moves. */
export const LS = { mode: "planner:mode", user: "planner:user", theme: "planner:theme", motion: "planner:motion", focus: "planner:focus", draft: "planner:draft", sound: "planner:sound", calendar: "planner:calendar" };
export const ls = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string | null) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private window */ } },
  json: <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? "null") as T | null; } catch { return null; } },
};
export type Theme = "system" | "light" | "dark"; export type Motion = "full" | "calm" | "off";
export function applyDevice() {
  const h = document.documentElement, t = ls.get(LS.theme), m = ls.get(LS.motion);
  if (t === "light" || t === "dark") h.dataset.theme = t; else delete h.dataset.theme;
  h.classList.toggle("still", m === "calm" || m === "off"); h.dataset.motion = m ?? "full";
}
/** Calm and Off both keep the ring from flying. Calm still fades, Off does not. */
export const isCalm = () => document.documentElement.classList.contains("still") || matchMedia("(prefers-reduced-motion: reduce)").matches;
