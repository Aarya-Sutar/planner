/* Focus time is worked out from timestamps, never by counting, so it is right after a refresh or a locked phone. */
export interface Timer { startedAt: number; plannedMs: number | null; pausedAt: number | null; pausedMs: number }
export const startTimer = (now: number, plannedMin: number | null): Timer => ({ startedAt: now, plannedMs: plannedMin == null ? null : plannedMin * 60000, pausedAt: null, pausedMs: 0 });
export const elapsed = (t: Timer, now: number) => { const e = Math.max(0, (t.pausedAt ?? now) - t.startedAt - t.pausedMs); return t.plannedMs == null ? e : Math.min(e, t.plannedMs); };
export const finished = (t: Timer, now: number) => t.plannedMs != null && elapsed(t, now) >= t.plannedMs;
export const pause = (t: Timer, now: number): Timer => (t.pausedAt == null ? { ...t, pausedAt: now } : t);
export const resume = (t: Timer, now: number): Timer => (t.pausedAt == null ? t : { ...t, pausedMs: t.pausedMs + now - t.pausedAt, pausedAt: null });
export const clockText = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
