/** The whole game without pictures or sound: one step is 1/60 s, everything that happens is reported as events. */
import { ammo, glass, guards as specs, loot, START, type Box, type GuardSpec } from './map.ts';
import { SPOKEN } from './spoken.ts';
import { ending, slug, spotted, stages, type Line, type Stage } from './mission.ts';
import { mend, ray, setGone, shatter } from './space.ts';
import { eye, newPlayer, walk, type Input, type Player, type Step } from './player.ts';
import { hitGuard, Squad, type Guard, type GuardEvent } from './guard.ts';
import { forward, GUNS, kick, spread, Weapon, weaponStep, type Cue, type GunId } from './weapon.ts';
export type V3 = [number, number, number];
export type Event = (Step & { t: 'move' }) | { t: 'shot'; gun: GunId; from: V3; to: V3; normal: V3; box: Box | null; hit: 'wall' | 'ground' | 'air' | 'guard' } | { t: 'dry' | 'reload' | 'loaded' | 'swap' | Cue; gun: GunId } | { t: 'taken'; gun: GunId } | GuardEvent
  | { t: 'radio'; line: Line } | { t: 'goal'; text: string } | { t: 'lightOut' | 'checkpoint' | 'gate' | 'power' | 'call' | 'crane' | 'stop' | 'blackout' | 'lamp' | 'won' | 'back' | 'crank' } | { t: 'pickup'; n: number }
  | { t: 'guardHit'; id: string; head: boolean; dead: boolean } | { t: 'hurt'; x: number; z: number } | { t: 'fallen' };
export class Game {
  player: Player; weapon = new Weapon(); squad: Squad; time = 0; events: Event[] = []; stats = { shots: 0, hits: 0, heads: 0, kills: 0, falls: 0, seen: 0 }; private seed: number;
  stage = 0; hold = 0; won = false; story: boolean; taken = new Set<number>(); searched = new Set<string>(); private quietUntil = 0; private lines: Line[] = []; private lineEnd = 1.2; private saidSpotted = false; private saidNear = new Set<number>(); /** Seconds left of holding a place, or 0. */ siege = 0; opened: string[] = []; called: string[] = []; private save = { stage: 0, from: START as { x: number; z: number; yaw: number }, dead: [] as string[], guns: new Weapon().copy(), now: 'kestrel' as GunId, taken: [] as number[], searched: [] as string[], looted: [] as string[], opened: [] as string[], called: [] as string[] }; looted = new Set<string>(); private useHeld = false;
  /** Without a list of guards this is the real mission; with one, a sandbox for tests. */
  constructor(at = START, seed = 7, guards?: GuardSpec[]) { this.player = newPlayer(at); this.seed = seed; this.story = !guards; this.squad = new Squad(guards ?? specs.filter((g) => !g.wave)); setGone([]); mend(); if (this.story) { this.lines = [...stages[0].say]; this.say({ t: 'goal', text: stages[0].goal }); } }
  rnd = () => { let t = (this.seed += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  private say = (e: Event) => { this.events.push(e); };
  take() { const e = this.events; this.events = []; return e; }
  step(i: Input, dt = 1 / 60) {
    this.time += dt; const p = this.player; p.load = this.weapon.spec.walk;
    if (p.hp > 0) {
      walk(p, { ...i, aim: i.aim && !this.weapon.reload && !this.weapon.swap }, dt, (s) => { this.say({ t: 'move', ...s }); const r = s.kind === 'step' ? s.power * 10 - 1.5 : s.kind === 'land' ? 7 : 5; if (r > 2) this.squad.noise(p.x, p.z, s.surface === 'water' ? r * 1.25 : r, this.time, this.rnd, this.say); });
      const w = weaponStep(this.weapon, p, i, dt); if (w === 'shot') this.shoot(); else if (w) this.say({ t: w, gun: this.weapon.now });
      const near = this.nearGun; if (i.use && !this.useHeld && near && !this.canUse) { this.looted.add(near.key); this.weapon.take(near.gun, near.mag, near.reserve); this.say({ t: 'taken', gun: near.gun }); } this.useHeld = i.use;
      if (this.time - p.hurtAt > 4.5 && p.hp < 100) p.hp = Math.min(100, p.hp + 32 * dt); // out of danger, she catches her breath
    }
    if (i.lamp && !this.lampHeld && this.has('lamp')) this.lamp = !this.lamp; this.lampHeld = i.lamp; this.squad.sight = this.has('blackout') ? this.lamp ? 0.85 : 0.36 : 1;
    if (this.story) this.mission(i, dt);
    this.squad.step(p, this.time, dt, this.rnd, this.say, (damage, from) => { if (p.hp <= 0 || this.won) return; p.hp -= damage; p.hurtAt = this.time; this.say({ t: 'hurt', x: from.x, z: from.z }); if (p.hp <= 0) { p.hp = 0; this.stats.falls++; this.say({ t: 'fallen' }); } });
  }
  /** A gun within reach that she does not have yet. */
  get nearGun(): { key: string; gun: GunId; mag?: number; reserve?: number } | null {
    const p = this.player, close = (x: number, y: number, z: number) => Math.hypot(x - p.x, z - p.z) < 1.7 && Math.abs(y - p.y) < 1.5; if (!this.story || p.hp <= 0) return null;
    for (const l of loot) if (!this.weapon.guns[l.gun] && !this.looted.has(l.gun) && close(l.x, l.y, l.z)) return { key: l.gun, gun: l.gun };
    if (!this.weapon.guns.vesper) for (const g of this.squad.guards) if (g.mood === 'dead' && this.time - g.died > 0.6 && close(g.x, g.y, g.z)) return { key: g.id, gun: 'vesper', mag: Math.max(6, g.mag), reserve: 25 }; return null;
  }
  /** Has this already happened in the story? */
  has(event: NonNullable<Stage['then']>['event']) { return stages.some((s, i) => s.then?.event === event && (i < this.stage || (this.won && i === this.stage))); }
  /** Her lamp: she finds it in the fourth mission, and it gives her away. */
  lamp = false; private lampHeld = false;
  /** Who is left of the ones that have to fall. */
  get marks() { const c = this.objective?.clear; return c ? this.squad.guards.filter((g) => c.includes(g.id) && g.mood !== 'dead') : []; }
  /** The long rifle, while it is needed and she does not have it. */
  get rifle() { return this.objective?.clear && !this.weapon.guns.longshore ? loot.find((l) => l.gun === 'longshore') ?? null : null; }
  /** Where the marker goes: the nearest of them, or the place itself. */
  get aim() { const o = this.objective; if (!o || o.blind) return null; const p = this.player, m = this.marks.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (this.rifle) return this.rifle; return m ? { x: m.x, y: m.y + 2.1, z: m.z } : o.at; }
  get objective() { return this.won ? null : stages[this.stage]; }
  /** Close enough to the thing that has to be used, and looking roughly at it. */
  get canUse() { const s = this.objective, p = this.player; if (!s?.hold || Math.hypot(s.at.x - p.x, s.at.z - p.z) > s.hold.reach) return false; const [fx, , fz] = forward(p.yaw, 0), d = Math.hypot(s.at.x - p.x, s.at.z - p.z) || 1; return ((s.at.x - p.x) * fx + (s.at.z - p.z) * fz) / d > 0.35 || d < 0.6; }
  private checkpoint(from: { x: number; z: number; yaw: number }) { this.save = { stage: this.stage, from, dead: this.squad.guards.filter((g) => g.mood === 'dead').map((g) => g.id), guns: this.weapon.copy(), now: this.weapon.next ?? this.weapon.now, taken: [...this.taken], searched: [...this.searched], looted: [...this.looted], opened: [...this.opened], called: [...this.called] }; for (const id of this.weapon.owned) { const g = this.save.guns[id]!, s = GUNS[id]; g.mag = s.mag; g.reserve = Math.max(g.reserve, s.start); } this.say({ t: 'checkpoint' }); }
  /** The guns she has right now are the ones she starts the mission with. */
  arm() { this.save.guns = this.weapon.copy(); this.save.now = this.weapon.next ?? this.weapon.now; }
  private next() { this.stage++; this.hold = 0; const s = stages[this.stage]; this.siege = s.defend?.seconds ?? 0; this.lines = [...s.say]; this.lineEnd = Math.min(this.lineEnd, this.time + 0.4); this.say({ t: 'goal', text: s.goal }); this.checkpoint(s.from); }
  /** Back to the last checkpoint: whoever was down then stays down, the rest are on patrol again. */
  retry() {
    const s = this.save; this.player = newPlayer(s.from); this.weapon = new Weapon(); this.weapon.guns = structuredClone(s.guns); this.weapon.now = s.now; this.looted = new Set(s.looted); this.stage = s.stage; this.lamp = this.has('lamp'); this.hold = 0; this.taken = new Set(s.taken); this.searched = new Set(s.searched); this.lines = []; this.lineEnd = this.time;
    this.squad = new Squad(specs.filter((g) => (!g.wave || s.called.includes(g.wave)) && !s.dead.includes(g.id))); this.opened = [...s.opened]; this.called = [...s.called]; this.siege = stages[s.stage].defend?.seconds ?? 0; setGone(this.opened); this.events = []; this.say({ t: 'back' }); this.say({ t: 'goal', text: stages[s.stage].goal });
  }
  private mission(i: Input, dt: number) {
    const p = this.player; if (this.lines.length && this.time >= this.lineEnd && p.hp > 0) { const l = this.lines.shift()!; this.lineEnd = this.time + (SPOKEN[slug(l[1])] ?? l[2]) + 0.4; this.say({ t: 'radio', line: l }); }
    if (this.won || p.hp <= 0) return; const s = stages[this.stage];
    if (this.weapon.total < 6 && this.taken.size) { this.taken.clear(); this.say({ t: 'pickup', n: 0 }); } // never stranded without a round: the boxes fill up again
    ammo.forEach(([x, y, z], k) => { if (!this.taken.has(k) && Math.hypot(p.x - x, p.z - z) < 1.5 && Math.abs(p.y - y) < 1.6 && this.weapon.fill()) { this.taken.add(k); this.say({ t: 'pickup', n: 1 }); } });
    for (const g of this.squad.guards) if (g.mood === 'dead' && this.time - g.died > 0.8 && !this.searched.has(g.id) && Math.hypot(p.x - g.x, p.z - g.z) < 1.2) { const k = this.weapon.guns.kestrel!, v = this.weapon.guns.vesper; if (k.reserve >= GUNS.kestrel.full && !(v && v.reserve < GUNS.vesper.full)) continue; this.searched.add(g.id); k.reserve = Math.min(GUNS.kestrel.full, k.reserve + 8); if (v) v.reserve = Math.min(GUNS.vesper.full, v.reserve + 15); this.say({ t: 'pickup', n: 1 }); }
    if (this.squad.fighting) { if (!this.quietUntil) { this.stats.seen++; if (!this.saidSpotted && this.stage === 0) { this.saidSpotted = true; this.lines = [...spotted, ...this.lines.filter((l) => l[0] === 'Keeper' && l[1].startsWith('Halden'))]; } } this.quietUntil = this.time + 1; } else if (this.time > this.quietUntil) this.quietUntil = 0;
    if (s.rests) for (const c of s.rests) if (p.z < c.z && c.from.z < this.save.from.z && !this.squad.fighting) this.checkpoint(c.from);
    if (s.near && !this.saidNear.has(this.stage) && p.z < s.near.z) { this.saidNear.add(this.stage); this.lines.push(...s.near.say); }
    if (s.zone) { const [x0, x1, z0, z1] = s.zone; if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) this.finish(); return; }
    if (s.listen) { if (!this.lines.length && this.time >= this.lineEnd) this.finish(); return; }
    if (s.clear) { if (!this.marks.length) this.finish(); return; }
    if (s.defend) { const was = s.defend.seconds - this.siege; this.siege = Math.max(0, this.siege - dt); const now = s.defend.seconds - this.siege; for (const [at, wave] of s.defend.waves) if (was < at && now >= at) this.send(wave, [s.at.x, s.at.z]); if (this.siege <= 0) this.finish(); return; }
    if (!s.hold) return; if (i.use && this.canUse) { const was = this.hold; this.hold += dt; if (s.hold.loud && Math.floor(was * 2.5) !== Math.floor(this.hold * 2.5)) { this.say({ t: 'crank' }); this.squad.noise(p.x, p.z, 34, this.time, this.rnd, this.say); } } else if (!s.hold.loud) this.hold = 0;
    if (this.hold >= s.hold.seconds) this.finish();
  }
  /** More guards, who come to see what is happening at `look`. */
  private send(wave: string, look: [number, number]) { this.called.push(wave); const more = new Squad(specs.filter((g) => g.wave === wave)).guards; this.squad.guards.push(...more); for (const g of more) { g.mood = 'look'; g.last = { x: look[0] + (this.rnd() - 0.5) * 4, z: look[1] + (this.rnd() - 0.5) * 4 }; g.until = this.time + (stages[this.stage].defend ? 60 : 14); g.wait = 1.5 + this.rnd() * 2; } }
  /** This part is done: what it sets off, and on to the next, or the end. */
  private finish() {
    const t = stages[this.stage].then; if (t?.event) this.say({ t: t.event }); if (t?.event === 'lamp') this.lamp = true; if (t?.open) { this.opened = [...t.open]; setGone(this.opened); }
    if (this.stage === stages.length - 1) { this.won = true; this.lines = [...ending]; this.lineEnd = this.time + 0.6; this.say({ t: 'won' }); return; }
    this.next(); if (t?.wave) this.send(t.wave, t.look ?? [this.player.x, this.player.z]);
  }
  private shoot() {
    const p = this.player, s = spread(this.weapon, p), a = this.rnd() * Math.PI * 2, r = Math.sqrt(this.rnd()) * s, d = forward(p.yaw + Math.cos(a) * r, p.pitch + Math.sin(a) * r), from: V3 = [p.x, eye(p), p.z];
    const gun = this.weapon.spec, h = ray(...from, ...d, gun.range); let l = Math.min(h.d, gun.range), who: Guard | null = null, part = 'body'; for (const g of this.squad.guards) { const k = hitGuard(g, from, d); if (k && k.d < l) { l = k.d; who = g; part = k.part; } }
    const to = from.map((v, k) => v + d[k] * l) as V3; this.stats.shots++; for (const i of shatter(...from, ...d, l)) { this.say({ t: 'glass', i, dx: d[0], dz: d[2] }); this.squad.noise(glass[i].x, glass[i].z, 15, this.time, this.rnd, this.say); } this.say({ t: 'shot', gun: this.weapon.now, from, to, normal: who ? [-d[0], -d[1], -d[2]] : [h.nx, h.ny, h.nz], box: who ? null : h.box, hit: who ? 'guard' : h.box ? 'wall' : h.d < Infinity ? 'ground' : 'air' });
    if (who) { const head = part === 'head', dead = this.squad.hurt(who, head ? gun.head : part === 'leg' ? gun.leg : gun.body, this.time, p, this.say); this.stats.hits++; if (head) this.stats.heads++; if (dead) this.stats.kills++; this.say({ t: 'guardHit', id: who.id, head, dead }); }
    this.squad.noise(p.x, p.z, 26, this.time, this.rnd, this.say); kick(this.weapon, p, this.rnd);
  }
}
