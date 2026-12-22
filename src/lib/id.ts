export const newId = () => crypto.randomUUID();
/** The same parts always give the same id, so two devices that tick the same habit offline write one row, not two. */
export function stableId(...parts: string[]): string {
  const s = parts.join("|"); let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762;
  for (let i = 0; i < s.length; i++) { const k = s.charCodeAt(i); a = b ^ Math.imul(a ^ k, 597399067); b = c ^ Math.imul(b ^ k, 2869860233); c = d ^ Math.imul(c ^ k, 951274213); d = a ^ Math.imul(d ^ k, 2716044179); }
  a = Math.imul(c ^ (a >>> 18), 597399067); b = Math.imul(d ^ (b >>> 22), 2869860233); c = Math.imul(a ^ (c >>> 17), 951274213); d = Math.imul(b ^ (d >>> 19), 2716044179);
  const h = [a ^ b ^ c ^ d, b ^ a, c ^ a, d ^ a].map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
