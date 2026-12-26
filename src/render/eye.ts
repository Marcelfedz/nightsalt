/** How an eye gets used to the light: quickly when it is suddenly bright, slowly in the dark. The result is the exposure of the ACES curve. */
export class Eye {
  exposure = 1;
  /** `sky` is how much sky the place sees, 0 to 1. */
  static want(sky: number) { return 1 + 1.15 * (1 - Math.min(1, Math.max(0, sky)) ** 0.55); }
  look(sky: number, dt: number) { const to = Eye.want(sky), rate = to > this.exposure ? 0.95 : 2.6; this.exposure += (to - this.exposure) * (1 - Math.exp(-rate * dt)); return this.exposure; }
  /** No waiting: after a cut, such as waking up at a checkpoint. */
  jump(sky: number) { this.exposure = Eye.want(sky); }
}
