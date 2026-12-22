export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const inOut = (k: number) => (k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2), outQuint = (k: number) => 1 - (1 - k) ** 5;
export class Spring {
  to: number; v = 0;
  constructor(public x: number, public response = 0.45, public damping = 1) { this.to = x; }
  jump(x: number) { this.x = this.to = x; this.v = 0; }
  /** Returns true while it still moves */
  step(dt: number) {
    if (this.x === this.to && !this.v) return false;
    const w = 6.2832 / this.response, n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (-w * w * (this.x - this.to) - 2 * this.damping * w * this.v) * h; this.x += this.v * h; }
    if (Math.abs(this.x - this.to) < 4e-4 && Math.abs(this.v) < 4e-3) this.jump(this.to);
    return true;
  }
}
