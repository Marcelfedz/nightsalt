/** The whole game without pictures or sound: one step is 1/60 s, everything that happens is reported as events. */
import { guards as specs, START, type Box, type GuardSpec } from './map.ts';
import { ray } from './space.ts';
import { eye, newPlayer, walk, type Input, type Player, type Step } from './player.ts';
import { hitGuard, Squad, type Guard, type GuardEvent } from './guard.ts';
import { forward, kick, KESTREL, newWeapon, spread, weaponStep, type Weapon } from './weapon.ts';
export type V3 = [number, number, number];
export type Event = (Step & { t: 'move' }) | { t: 'shot'; from: V3; to: V3; normal: V3; box: Box | null; hit: 'wall' | 'ground' | 'air' | 'guard' } | { t: 'dry' | 'reload' | 'loaded' } | GuardEvent
  | { t: 'guardHit'; id: string; head: boolean; dead: boolean } | { t: 'hurt'; x: number; z: number } | { t: 'fallen' };
export class Game {
  player: Player; weapon: Weapon = newWeapon(); squad: Squad; time = 0; events: Event[] = []; stats = { shots: 0, hits: 0, heads: 0, kills: 0 }; private seed: number;
  constructor(at = START, seed = 7, guards: GuardSpec[] = specs.filter((g) => !g.wave)) { this.player = newPlayer(at); this.seed = seed; this.squad = new Squad(guards); }
  rnd = () => { let t = (this.seed += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  private say = (e: Event) => { this.events.push(e); };
  take() { const e = this.events; this.events = []; return e; }
  step(i: Input, dt = 1 / 60) {
    this.time += dt; const p = this.player;
    if (p.hp > 0) {
      walk(p, { ...i, aim: i.aim && !this.weapon.reload }, dt, (s) => { this.say({ t: 'move', ...s }); const r = s.kind === 'step' ? s.power * 10 - 1.5 : s.kind === 'land' ? 7 : 5; if (r > 2) this.squad.noise(p.x, p.z, s.surface === 'water' ? r * 1.25 : r, this.time, this.rnd, this.say); });
      const w = weaponStep(this.weapon, p, i, dt); if (w === 'shot') this.shoot(); else if (w) this.say({ t: w });
      if (this.time - p.hurtAt > 4.5 && p.hp < 100) p.hp = Math.min(100, p.hp + 32 * dt); // out of danger, she catches her breath
    }
    this.squad.step(p, this.time, dt, this.rnd, this.say, (damage, from) => { if (p.hp <= 0) return; p.hp -= damage; p.hurtAt = this.time; this.say({ t: 'hurt', x: from.x, z: from.z }); if (p.hp <= 0) { p.hp = 0; this.say({ t: 'fallen' }); } });
  }
  private shoot() {
    const p = this.player, s = spread(this.weapon, p), a = this.rnd() * Math.PI * 2, r = Math.sqrt(this.rnd()) * s, d = forward(p.yaw + Math.cos(a) * r, p.pitch + Math.sin(a) * r), from: V3 = [p.x, eye(p), p.z];
    const h = ray(...from, ...d, KESTREL.range); let l = Math.min(h.d, KESTREL.range), who: Guard | null = null, part = 'body'; for (const g of this.squad.guards) { const k = hitGuard(g, from, d); if (k && k.d < l) { l = k.d; who = g; part = k.part; } }
    const to = from.map((v, k) => v + d[k] * l) as V3; this.stats.shots++; this.say({ t: 'shot', from, to, normal: who ? [-d[0], -d[1], -d[2]] : [h.nx, h.ny, h.nz], box: who ? null : h.box, hit: who ? 'guard' : h.box ? 'wall' : h.d < Infinity ? 'ground' : 'air' });
    if (who) { const head = part === 'head', dead = this.squad.hurt(who, head ? KESTREL.head : part === 'leg' ? KESTREL.leg : KESTREL.body, this.time, p, this.say); this.stats.hits++; if (head) this.stats.heads++; if (dead) this.stats.kills++; this.say({ t: 'guardHit', id: who.id, head, dead }); }
    this.squad.noise(p.x, p.z, 26, this.time, this.rnd, this.say); kick(this.weapon, p, this.rnd);
  }
}
