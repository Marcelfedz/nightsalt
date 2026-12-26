/** The guns, what Mara carries, and how they fire, kick, reload and change. */
import type { Input, Player } from './player.ts';
export type GunId = 'kestrel' | 'vesper' | 'warden' | 'longshore';
export interface Gun { name: string; kind: string; auto: boolean; mag: number; gap: number; body: number; head: number; leg: number; hip: number; aimed: number; bloom: number; kick: number; reload: number; empty: number; range: number; ads: number; walk: number; zoom: number; box: number; full: number; start: number; bolt?: number }
export const GUNS: Record<GunId, Gun> = {
  kestrel: { name: 'Kestrel 9', kind: 'Pistol', auto: false, mag: 10, gap: 0.135, body: 40, head: 120, leg: 27, hip: 0.021, aimed: 0.0022, bloom: 0.014, kick: 0.021, reload: 1.5, empty: 1.85, range: 120, ads: 0.16, walk: 1, zoom: 20, box: 20, full: 80, start: 40 },
  vesper: { name: 'Vesper 45', kind: 'Submachine gun', auto: true, mag: 25, gap: 0.095, body: 27, head: 70, leg: 18, hip: 0.024, aimed: 0.0055, bloom: 0.0075, kick: 0.0115, reload: 1.9, empty: 2.35, range: 90, ads: 0.19, walk: 0.97, zoom: 18, box: 25, full: 125, start: 25 },
  warden: { name: 'Warden 5', kind: 'Rifle', auto: true, mag: 24, gap: 0.1, body: 38, head: 115, leg: 26, hip: 0.034, aimed: 0.002, bloom: 0.0085, kick: 0.0145, reload: 2, empty: 2.5, range: 160, ads: 0.24, walk: 0.93, zoom: 26, box: 24, full: 120, start: 48 },
  longshore: { name: 'Longshore', kind: 'Bolt-action rifle', auto: false, mag: 5, gap: 1.25, body: 115, head: 300, leg: 70, hip: 0.06, aimed: 0.0004, bloom: 0, kick: 0.05, reload: 2.6, empty: 2.9, range: 200, ads: 0.3, walk: 0.9, zoom: 54, box: 5, full: 25, start: 10, bolt: 0.42 },
};
export const SLOTS = Object.keys(GUNS) as GunId[], SWAP = 0.5;
/** When the hands do something during a reload, as a share of its length. The slide is only pulled on an empty gun. */
export const CUES = { out: 0.15, in: 0.6, rack: 0.8 };
export type Cue = keyof typeof CUES;
export type Rounds = { mag: number; reserve: number };
export class Weapon {
  guns: Partial<Record<GunId, Rounds>> = { kestrel: { mag: GUNS.kestrel.mag, reserve: GUNS.kestrel.start } }; now: GunId = 'kestrel'; next: GunId | null = null; swap = 0;
  cool = 0; reload = 0; reloadFrom = 0; bloom = 0; held = false; queued = 0; kickP = 0; kickY = 0; bolt = 0;
  get spec() { return GUNS[this.now]; } get slot() { return this.guns[this.now]!; }
  get mag() { return this.slot.mag; } set mag(n: number) { this.slot.mag = n; } get reserve() { return this.slot.reserve; } set reserve(n: number) { this.slot.reserve = n; }
  /** Every round she carries, for any gun. */
  get total() { return Object.values(this.guns).reduce((n, g) => n + g.mag + g.reserve, 0); }
  get owned() { return SLOTS.filter((g) => this.guns[g]); }
  take(id: GunId, mag = GUNS[id].mag, reserve = GUNS[id].start) { this.guns[id] = { mag, reserve }; this.draw(id); }
  draw(id: GunId) { if (!this.guns[id] || (this.next ?? this.now) === id) return false; this.next = id; if (this.swap < SWAP / 2) this.swap = SWAP - this.swap; this.reload = 0; this.queued = 0; this.bolt = 0; return true; }
  /** An ammunition box: some for every gun she owns. Returns whether anything fitted. */
  fill() { let any = false; for (const id of this.owned) { const g = this.guns[id]!, s = GUNS[id]; if (g.reserve < s.full) { g.reserve = Math.min(s.full, g.reserve + s.box); any = true; } } return any; }
  copy() { return structuredClone(this.guns); }
}
export const spread = (w: Weapon, p: Player) => { const s = w.spec, v = Math.hypot(p.vx, p.vz), hip = (s.hip + v * 0.0035 + (p.ground ? 0 : 0.03)) * (p.h < 1.4 ? 0.7 : 1); return hip + (s.aimed + v * 0.001 - hip) * p.aim + w.bloom * (1 - 0.72 * p.aim); };
export const forward = (yaw: number, pitch: number): [number, number, number] => [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
/** Returns 'shot' when a bullet leaves, 'dry' on an empty click, 'swap' when another gun comes up, and the moments of a reload as they happen. */
export function weaponStep(w: Weapon, p: Player, i: Input, dt: number): 'shot' | 'dry' | 'reload' | 'loaded' | 'swap' | Cue | null {
  const s = w.spec; p.aim = Math.max(0, Math.min(1, p.aim + (i.aim && !w.reload && !w.swap && !p.sprinting ? dt / s.ads : -dt / 0.14)));
  w.cool = Math.max(-dt, w.cool - dt); w.bloom = Math.max(0, w.bloom - dt * 0.085);
  // the view climbs with each shot and settles most of the way back
  const back = Math.min(1, dt * 9); p.pitch -= w.kickP * back * 0.62; p.yaw -= w.kickY * back * 0.62; w.kickP -= w.kickP * back; w.kickY -= w.kickY * back;
  if (i.swap) { const o = w.owned, at = o.indexOf(w.next ?? w.now); w.draw(Math.abs(i.swap) < 9 ? SLOTS[i.swap - 1] : o[(at + (i.swap > 0 ? 1 : o.length - 1)) % o.length]); }
  if (w.swap > 0) { const was = w.swap; w.swap = Math.max(0, w.swap - dt); w.held = i.fire; if (was > SWAP / 2 && w.swap <= SWAP / 2 && w.next) { w.now = w.next; w.next = null; w.cool = 0; w.bloom = 0; return 'swap'; } return null; }
  if (i.fire && !w.held) w.queued = 0.16; w.held = i.fire; w.queued = Math.max(0, w.queued - dt); // a press just before the gun is ready still counts
  if (w.bolt > 0 && (w.bolt -= dt) <= 0) { w.bolt = 0; return 'rack'; }
  if (w.reload > 0) { const was = 1 - w.reload / w.reloadFrom; w.reload -= dt; const now = 1 - w.reload / w.reloadFrom; if (w.reload > 0) { for (const c of ['out', 'in', 'rack'] as Cue[]) if (was < CUES[c] && now >= CUES[c] && (c !== 'rack' || !w.mag)) return c; return null; } w.reload = 0; const n = Math.min(s.mag - w.mag, w.reserve); w.mag += n; w.reserve -= n; return 'loaded'; }
  const pull = w.queued > 0 || (s.auto && i.fire && w.mag > 0);
  if ((i.reload || (pull && !w.mag && w.cool <= 0)) && w.cool <= 0 && w.mag < s.mag && w.reserve > 0) { w.reload = w.reloadFrom = w.mag ? s.reload : s.empty; w.queued = 0; w.bolt = 0; return 'reload'; }
  if (pull && w.cool <= 0) {
    w.queued = 0; if (!w.mag) { w.cool = 0.25; return 'dry'; }
    w.mag--; w.cool = Math.min(0, w.cool) + s.gap; if (s.bolt && w.mag) w.bolt = s.bolt; return 'shot';
  }
  return null;
}
export function kick(w: Weapon, p: Player, rnd: () => number) { const s = w.spec, k = s.kick * (1 - 0.35 * p.aim), y = (rnd() - 0.5) * s.kick * 0.62; p.pitch = Math.min(1.45, p.pitch + k); p.yaw += y; w.kickP += k; w.kickY += y; w.bloom = Math.min(0.05, w.bloom + s.bloom); }
