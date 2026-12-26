/** Picks the drawing resolution from frame times. It only stays lower if that really helped: a system that caps the frame rate is not a slow one. */
export class Quality {
  value = 1; private times: number[] = []; private trial: { from: number; ms: number } | null = null; private cap = 0; private good = 0; private wait = 0; private low: number;
  constructor(low = 0.55) { this.low = low; }
  /** Feed every frame, in seconds. Returns true when `value` has changed. */
  frame(dt: number) {
    this.times.push(dt * 1000); if (this.times.length < 90) return false;
    const ms = this.times.sort((a, b) => a - b)[45], old = this.value; this.times = []; this.wait = Math.max(0, this.wait - 1);
    if (this.trial) { const t = this.trial; this.trial = null; if (ms > t.ms * 0.93) { this.value = t.from; this.cap = Math.max(ms, t.ms); return this.value !== old; } } // no gain: go back, it is a cap
    if (ms < 18.5) { this.cap = 0; if (this.value < 1 && !this.wait && ++this.good >= 10) { this.good = 0; this.value = Math.min(1, this.value + 0.1); this.wait = 40; } return this.value !== old; }
    this.good = 0; if ((this.cap && ms < this.cap * 1.2) || this.value <= this.low) return false;
    this.cap = 0; this.trial = { from: this.value, ms }; this.value = Math.max(this.low, this.value - 0.1); return true;
  }
}
