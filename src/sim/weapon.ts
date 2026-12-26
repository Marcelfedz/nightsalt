/** The Kestrel 9, Mara's pistol: one shot per press, ten in the magazine. */
import type { Input, Player } from './player.ts';
export const KESTREL = { name: 'Kestrel 9', mag: 10, gap: 0.135, body: 40, head: 120, leg: 27, hip: 0.021, aimed: 0.0022, reload: 1.5, empty: 1.85, range: 120 };
/** When the hands do something during a reload, as a share of its length. The slide is only pulled on an empty gun. */
export const CUES = { out: 0.15, in: 0.6, rack: 0.8 };
export type Cue = keyof typeof CUES;
export interface Weapon { mag: number; reserve: number; cool: number; reload: number; reloadFrom: number; bloom: number; held: boolean; queued: number; kickP: number; kickY: number; shots: number }
export const newWeapon = (mag = KESTREL.mag, reserve = 40): Weapon => ({ mag, reserve, cool: 0, reload: 0, reloadFrom: 0, bloom: 0, held: false, queued: 0, kickP: 0, kickY: 0, shots: 0 });
export const spread = (w: Weapon, p: Player) => { const v = Math.hypot(p.vx, p.vz), hip = (KESTREL.hip + v * 0.0035 + (p.ground ? 0 : 0.03)) * (p.h < 1.4 ? 0.7 : 1); return hip + (KESTREL.aimed + v * 0.001 - hip) * p.aim + w.bloom * (1 - 0.72 * p.aim); };
export const forward = (yaw: number, pitch: number): [number, number, number] => [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
/** Returns 'shot' when a bullet leaves, 'dry' on an empty click, and the moments of a reload as they happen. */
export function weaponStep(w: Weapon, p: Player, i: Input, dt: number): 'shot' | 'dry' | 'reload' | 'loaded' | Cue | null {
  p.aim = Math.max(0, Math.min(1, p.aim + (i.aim && !w.reload && !p.sprinting ? dt / 0.16 : -dt / 0.14)));
  w.cool = Math.max(0, w.cool - dt); w.bloom = Math.max(0, w.bloom - dt * 0.085);
  // the view climbs with each shot and settles most of the way back
  const back = Math.min(1, dt * 9); p.pitch -= w.kickP * back * 0.62; p.yaw -= w.kickY * back * 0.62; w.kickP -= w.kickP * back; w.kickY -= w.kickY * back;
  if (i.fire && !w.held) w.queued = 0.16; w.held = i.fire; w.queued = Math.max(0, w.queued - dt); // a press just before the gun is ready still counts
  if (w.reload > 0) { const was = 1 - w.reload / w.reloadFrom; w.reload -= dt; const now = 1 - w.reload / w.reloadFrom; if (w.reload > 0) { for (const c of ['out', 'in', 'rack'] as Cue[]) if (was < CUES[c] && now >= CUES[c] && (c !== 'rack' || !w.mag)) return c; return null; } w.reload = 0; const n = Math.min(KESTREL.mag - w.mag, w.reserve); w.mag += n; w.reserve -= n; return 'loaded'; }
  if ((i.reload || (w.queued > 0 && !w.mag && w.cool <= 0)) && w.mag < KESTREL.mag && w.reserve > 0) { w.reload = w.reloadFrom = w.mag ? KESTREL.reload : KESTREL.empty; w.queued = 0; return 'reload'; }
  if (w.queued > 0 && w.cool <= 0) {
    w.queued = 0; if (!w.mag) { w.cool = 0.25; return 'dry'; }
    w.mag--; w.shots++; w.cool = KESTREL.gap; return 'shot';
  }
  return null;
}
export function kick(w: Weapon, p: Player, rnd: () => number) { const k = 0.021 * (1 - 0.35 * p.aim), y = (rnd() - 0.5) * 0.013; p.pitch = Math.min(1.45, p.pitch + k); p.yaw += y; w.kickP += k; w.kickY += y; w.bloom = Math.min(0.05, w.bloom + 0.014); }
