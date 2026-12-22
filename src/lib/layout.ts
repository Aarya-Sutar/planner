/* Moving and sizing tiles, as plain list work. The page and the arrow keys both go through here. */
export interface Box { w: number; h: number }
export interface Limits { min: Box; max: Box }
export const clampBox = (b: Box, l: Limits): Box => ({ w: Math.min(l.max.w, Math.max(l.min.w, Math.round(b.w))), h: Math.min(l.max.h, Math.max(l.min.h, Math.round(b.h))) });
/** Takes `id` out and puts it back at place `to`. */
export function moveTo(ids: readonly string[], id: string, to: number): string[] { const from = ids.indexOf(id); if (from < 0) return [...ids]; const out = ids.filter(x => x !== id); out.splice(Math.min(out.length, Math.max(0, to)), 0, id); return out; }
/** The order on screen: what was dragged so far, minus what has gone, plus what is new at the end. */
export const settle = (held: readonly string[] | null, rows: readonly string[]): string[] => (held ? [...held.filter(x => rows.includes(x)), ...rows.filter(x => !held.includes(x))] : [...rows]);
export interface Spot { id: string; x: number; y: number; w: number; h: number }
/** Which tile a point is over. Between two tiles it is nobody, so nothing jumps. */
export const under = (spots: readonly Spot[], x: number, y: number) => spots.find(s => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h)?.id ?? null;
