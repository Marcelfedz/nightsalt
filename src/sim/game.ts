/** The whole game without pictures or sound: one step is 1/60 s, everything that happens is reported as events. */
import { START, type Box } from './map.ts';
import { ray } from './space.ts';
import { eye, newPlayer, walk, type Input, type Player, type Step } from './player.ts';
import { forward, kick, KESTREL, newWeapon, spread, weaponStep, type Weapon } from './weapon.ts';
export type V3 = [number, number, number];
export type Event = (Step & { t: 'move' }) | { t: 'shot'; from: V3; to: V3; normal: V3; box: Box | null; hit: 'wall' | 'ground' | 'air' } | { t: 'dry' | 'reload' | 'loaded' };
export class Game {
  player: Player; weapon: Weapon = newWeapon(); time = 0; events: Event[] = []; private seed: number;
  constructor(at = START, seed = 7) { this.player = newPlayer(at); this.seed = seed; }
  rnd = () => { let t = (this.seed += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  take() { const e = this.events; this.events = []; return e; }
  step(i: Input, dt = 1 / 60) {
    this.time += dt; walk(this.player, { ...i, aim: i.aim && !this.weapon.reload }, dt, (s) => this.events.push({ t: 'move', ...s }));
    const w = weaponStep(this.weapon, this.player, i, dt); if (w === 'shot') this.shoot(); else if (w) this.events.push({ t: w });
  }
  private shoot() {
    const p = this.player, s = spread(this.weapon, p), a = this.rnd() * Math.PI * 2, r = Math.sqrt(this.rnd()) * s, d = forward(p.yaw + Math.cos(a) * r, p.pitch + Math.sin(a) * r), from: V3 = [p.x, eye(p), p.z];
    const h = ray(...from, ...d, KESTREL.range), l = Math.min(h.d, KESTREL.range), to = from.map((v, k) => v + d[k] * l) as V3;
    this.events.push({ t: 'shot', from, to, normal: [h.nx, h.ny, h.nz], box: h.box, hit: h.box ? 'wall' : h.d < Infinity ? 'ground' : 'air' }); kick(this.weapon, p, this.rnd);
  }
}
