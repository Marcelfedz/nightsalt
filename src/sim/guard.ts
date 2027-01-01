/**
 * Halden Grey's guards. They only know what they have seen or heard: a patrol notices, looks, and fights from cover
 * around the last place it saw Mara. At most two shoot at the same time, so a fight can be read.
 */
import { boxes, LANDING, type GuardSpec } from './map.ts';
import { clear, shatter, floorAt, ground, move, path, ray, sees, walkable, type Body, type Point } from './space.ts';
import { eye, RADIUS, TALL, type Player } from './player.ts';
import { forward } from './weapon.ts';
type V3 = [number, number, number];
export const SMG = { gap: 0.105, damage: 8, mag: 24, reload: 2.1, shooters: 2 };
export const RIFLE = { range: 95, damage: 52, hold: 1.5, gap: 1.5 };
export type Mood = 'patrol' | 'look' | 'fight' | 'dead';
export interface Guard extends Body { id: string; spec: GuardSpec; yaw: number; hp: number; mood: Mood; notice: number; seen: number; last: Point; sees: boolean; path: Point[]; leg: number; wait: number; crouch: boolean; run: boolean; aiming: boolean; speed: number; cover: { x: number; z: number; low: boolean } | null; plan: 'cover' | 'hide' | 'peek' | 'push'; until: number; burst: number; next: number; mag: number; reload: number; react: number; hurt: number; died: number; fell: number; stuck: number; first: boolean; peekAt: Point | null; think: number; /** where a rifleman aims, and how near he is to firing (1) */ line?: { x: number; y: number; z: number; k: number } }
export type GuardEvent = { t: 'glass'; i: number; dx: number; dz: number } | { t: 'guardShot'; id: string; rifle?: boolean; from: V3; to: V3; normal: V3; hit: boolean } | { t: 'spotted'; id: string } | { t: 'heard'; id: string } | { t: 'lost' | 'guardReload' | 'guardPush'; id: string } | { t: 'guardStep'; id: string; x: number; y: number; z: number };
export const newGuard = (spec: GuardSpec, k: number): Guard => { const [x, z] = spec.route[0], n = spec.route[1] ?? [0, 60]; return { id: spec.id, spec, x, y: spec.perch ?? floorAt(x, ground(x, z) + 0.95, z, 0.3), z, vy: 0, ground: false, yaw: Math.atan2(-(n[0] - x), -(n[1] - z)), hp: spec.hp ?? 100, mood: 'patrol', notice: 0, seen: -99, last: { x, z }, sees: false, path: [], leg: 0, wait: k * 0.4, crouch: false, run: false, aiming: false, speed: 0, cover: null, plan: 'cover', until: 0, burst: 0, next: 0, mag: SMG.mag, reload: 0, react: 0, hurt: -9, died: -1, fell: 0, stuck: 0, first: true, peekAt: null, think: k * 0.03 }; };
export const height = (g: Guard) => g.crouch ? 1.15 : 1.8;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

/** Distance along the ray to a guard and the part that was hit, or null. */
export function hitGuard(g: Guard, o: V3, d: V3): { d: number; part: 'head' | 'body' | 'leg' } | null {
  if (g.mood === 'dead') return null; const top = height(g), [fx, , fz] = forward(g.yaw, 0), hx = g.x + fx * (g.crouch ? 0.2 : 0.05), hz = g.z + fz * (g.crouch ? 0.2 : 0.05), hy = g.y + top - 0.14;
  const rel = [hx - o[0], hy - o[1], hz - o[2]], along = rel[0] * d[0] + rel[1] * d[1] + rel[2] * d[2]; if (along > 0 && Math.hypot(rel[0] - d[0] * along, rel[1] - d[1] * along, rel[2] - d[2] * along) < 0.17) return { d: along - 0.12, part: 'head' };
  const flat = d[0] ** 2 + d[2] ** 2; if (flat < 1e-6) return null; const k = ((g.x - o[0]) * d[0] + (g.z - o[2]) * d[2]) / flat; if (k <= 0) return null; const off = Math.hypot(o[0] + d[0] * k - g.x, o[2] + d[2] * k - g.z), y = o[1] + d[1] * k - g.y;
  if (y > top * 0.42 && y < top - 0.24 && off < 0.29) return { d: k - 0.2, part: 'body' }; if (y > 0 && y <= top * 0.42 && off < 0.23) return { d: k - 0.15, part: 'leg' }; return null;
}
// places beside boxes high enough to hide behind
const spots = boxes.filter((b) => !b.land && b.y - ground(b.x, b.z) < 1 && b.h + b.y - ground(b.x, b.z) > 0.9 && b.w < 9 && b.d < 9 && b.skin !== 'gate').flatMap((b) => { const x0 = b.x - b.w / 2 - 0.5, x1 = b.x + b.w / 2 + 0.5, z0 = b.z - b.d / 2 - 0.5, z1 = b.z + b.d / 2 + 0.5, low = b.y + b.h - ground(b.x, b.z) < 1.55, xs = b.w > 1.8 ? [b.x - b.w / 2 + 0.4, b.x + b.w / 2 - 0.4] : [b.x], zs = b.d > 1.8 ? [b.z - b.d / 2 + 0.4, b.z + b.d / 2 - 0.4] : [b.z]; return [...xs.flatMap((x) => [{ x, z: z0, low }, { x, z: z1, low }]), ...zs.flatMap((z) => [{ x: x0, z, low }, { x: x1, z, low }])]; });

export class Squad {
  guards: Guard[] = []; private tokens = new Set<string>();
  constructor(specs: GuardSpec[]) { this.guards = specs.map(newGuard); }
  get alive() { return this.guards.filter((g) => g.mood !== 'dead'); }
  get fighting() { return this.guards.some((g) => g.mood === 'fight' && g.spec.perch === undefined); }

  /** Something loud: everybody in range turns to look, without knowing exactly where it was. */
  noise(x: number, z: number, radius: number, time: number, rnd: () => number, say: (e: GuardEvent) => void) { for (const g of this.guards) { if (g.mood === 'dead' || g.mood === 'fight' || g.spec.perch !== undefined || dist(g, { x, z }) > radius) continue; const e = dist(g, { x, z }) * 0.12; g.last = { x: x + (rnd() - 0.5) * e, z: z + (rnd() - 0.5) * e }; if (g.mood === 'patrol') say({ t: 'heard', id: g.id }); g.mood = 'look'; g.path = []; g.until = time + 9; g.wait = 0.35 + rnd() * 0.5; g.notice = Math.max(g.notice, 0.4); } }
  hurt(g: Guard, amount: number, time: number, from: Point, say: (e: GuardEvent) => void) { g.hp -= amount; g.hurt = time; g.burst = 0; g.next = Math.max(g.next, time + 0.35); if (g.hp <= 0) { g.mood = 'dead'; g.died = time; g.speed = 0; this.tokens.delete(g.id); return true; } g.last = { ...from }; g.seen = time; if (g.spec.perch !== undefined) { g.line && (g.line.k = 0); return false; } this.fight(g, time, say); if (g.plan === 'peek') g.until = Math.min(g.until, time + 0.15); return false; }
  private fight(g: Guard, time: number, say: (e: GuardEvent) => void) {
    if (g.mood === 'fight') return; g.mood = 'fight'; g.plan = 'cover'; g.cover = null; g.path = []; g.react = time + 0.55; g.first = true; g.notice = 1; say({ t: 'spotted', id: g.id });
    for (const o of this.guards) if (o !== g && o.spec.perch === undefined && (o.mood === 'patrol' || o.mood === 'look') && dist(o, g) < 15) { o.last = { ...g.last }; o.seen = time - 1; o.mood = 'fight'; o.plan = 'cover'; o.cover = null; o.path = []; o.react = time + 0.9; o.first = true; o.notice = 1; }
  }

  step(p: Player, time: number, dt: number, rnd: () => number, say: (e: GuardEvent) => void, hitPlayer: (damage: number, from: Point) => void) {
    for (const g of this.guards) {
      if (g.mood === 'dead') { move(g, 0, 0, dt, 0.2, 0.5); continue; }
      if (g.spec.perch !== undefined) { this.snipe(g, p, time, rnd, say, hitPlayer); move(g, 0, 0, dt, 0.3, 1.8); continue; }
      g.think -= dt; if (g.think <= 0) { g.think = 0.1; this.look(g, p, time, say); }
      if (g.reload > 0) { g.reload -= dt; if (g.reload <= 0) g.mag = SMG.mag; }
      if (g.mood === 'fight') this.battle(g, p, time, rnd, say, hitPlayer); else this.watch(g, time, rnd);
      this.go(g, dt, time, say);
    }
    for (const id of this.tokens) { const g = this.guards.find((x) => x.id === id)!; if (g.mood !== 'fight' || time > g.next + 0.5) this.tokens.delete(id); }
  }
  /** How far they see, as a share of the usual: less in the dark. */
  sight = 1;
  /** A rifleman: finds her, holds the red line on her while he breathes out, and fires where she was a moment ago. Moving or hiding saves her. */
  private snipe(g: Guard, p: Player, time: number, rnd: () => number, say: (e: GuardEvent) => void, hitPlayer: (damage: number, from: Point) => void) {
    const aim = g.line ??= { x: g.last.x, y: 1, z: g.last.z, k: 0 }, d = Math.hypot(p.x - g.x, p.z - g.z), up = g.y + 1.45; g.crouch = false; g.aiming = true; g.path = [];
    const can = p.hp > 0 && !(p.z > LANDING) && d < RIFLE.range * this.sight && sees(g.x, up, g.z, p.x, p.y + p.h * 0.7, p.z) && time > g.hurt + 0.6; if (can) { g.seen = time; g.last = { x: p.x, z: p.z }; if (g.mood !== 'fight') { g.mood = 'fight'; g.next = time + 0.8; aim.x = p.x + (rnd() - 0.5) * 6; aim.z = p.z + (rnd() - 0.5) * 6; say({ t: 'spotted', id: g.id }); } }
    else if (g.mood === 'fight' && time - g.seen > 5) { g.mood = 'patrol'; g.notice = 0; aim.k = 0; }
    g.sees = can; if (g.mood !== 'fight') { aim.k = 0; if (g.wait > 0) { g.wait -= 1 / 60; } else { g.wait = 2.5 + rnd() * 2; g.leg++; } const n = g.spec.route[1 + g.leg % Math.max(1, g.spec.route.length - 1)] ?? [g.x, g.z + 9]; this.face(g, n[0], n[1], 1); return; }
    const slow = 1 - Math.exp(-(can ? 3.4 : 1.2) / 60); aim.x += (g.last.x - aim.x) * slow; aim.z += (g.last.z - aim.z) * slow; aim.y += ((can ? p.y + p.h * 0.62 : aim.y) - aim.y) * slow; this.face(g, aim.x, aim.z, 3);
    if (!can || time < g.next) { aim.k = Math.max(0, aim.k - 1 / 60 / RIFLE.hold); return; } aim.k += 1 / 60 / RIFLE.hold; if (aim.k < 1) return; aim.k = 0; g.next = time + RIFLE.gap + rnd() * 0.7;
    const from: V3 = [g.x + (aim.x - g.x) / d * 0.6, up, g.z + (aim.z - g.z) / d * 0.6], v = [aim.x - from[0], aim.y - from[1], aim.z - from[2]], n = Math.hypot(...v), q: V3 = [v[0] / n, v[1] / n, v[2] / n], w = ray(...from, ...q, 130), flat = q[0] ** 2 + q[2] ** 2, k = ((p.x - from[0]) * q[0] + (p.z - from[2]) * q[2]) / flat, y = from[1] + q[1] * k, hit = k > 0 && k < w.d && y > p.y && y < p.y + p.h && Math.hypot(from[0] + q[0] * k - p.x, from[2] + q[2] * k - p.z) < RADIUS, l = hit ? k : Math.min(130, w.d);
    for (const i of shatter(...from, ...q, l)) say({ t: 'glass', i, dx: q[0], dz: q[2] }); say({ t: 'guardShot', id: g.id, rifle: true, from, to: [from[0] + q[0] * l, from[1] + q[1] * l, from[2] + q[2] * l], normal: w.d < 130 ? [w.nx, w.ny, w.nz] : [0, 0, 0], hit }); if (hit) hitPlayer(RIFLE.damage, g);
  }
  private look(g: Guard, p: Player, time: number, say: (e: GuardEvent) => void) {
    const d = Math.hypot(p.x - g.x, p.z - g.z), low = p.h < TALL - 0.3, turn = Math.abs(wrap(Math.atan2(-(p.x - g.x), -(p.z - g.z)) - g.yaw)), range = (g.mood === 'fight' ? 60 : low ? 17 : 30) * this.sight, cone = g.mood === 'fight' ? 1.7 : 1.15;
    const head = g.y + height(g) - 0.12; g.sees = p.hp > 0 && d < range && !(g.mood === 'patrol' && p.z > LANDING && d > 12) && (turn < cone || d < 1.6) && (sees(g.x, head, g.z, p.x, eye(p), p.z) || sees(g.x, head, g.z, p.x, p.y + 0.7, p.z));
    if (g.mood === 'fight') { if (g.sees) { if (time - g.seen > 1.5) g.react = Math.max(g.react, time + 0.35); g.seen = time; g.last = { x: p.x, z: p.z }; for (const o of this.guards) if (o !== g && o.mood === 'fight' && !o.sees && dist(o, g) < 18) o.last = { ...g.last }; } else if (p.hp > 0 && time - g.seen > 13) { g.mood = 'look'; g.until = time + 12; g.path = []; g.cover = null; g.notice = 0.5; say({ t: 'lost', id: g.id }); } return; }
    if (g.sees) { const speed = Math.hypot(p.vx, p.vz); g.notice += 0.1 * (d < 5 ? 6 : 2.6 * (1 - d / range) + 0.45) * (low ? 0.6 : 1) * (speed > 5 ? 1.5 : speed < 0.5 ? 0.75 : 1) * (g.mood === 'look' ? 1.5 : 1) * (turn > 0.7 ? 0.55 : 1); if (g.notice > 0.35 && g.mood === 'patrol') { g.last = { x: p.x, z: p.z }; g.wait = Math.max(g.wait, 0.4); } if (g.notice >= 1) { g.seen = time; g.last = { x: p.x, z: p.z }; this.fight(g, time, say); } }
    else g.notice = Math.max(g.mood === 'look' ? 0.3 : 0, g.notice - 0.035);
  }
  /** Patrol a route, or go and see what that was. */
  private watch(g: Guard, time: number, rnd: () => number) {
    g.crouch = false; g.run = false; g.aiming = g.mood === 'look'; if (g.wait > 0) { g.wait -= 1 / 60; if (g.mood === 'look' || g.notice > 0.35) this.face(g, g.last.x, g.last.z, 3.4); return; }
    if (g.path.length) return;
    if (g.mood === 'look') { if (time > g.until) { g.mood = 'patrol'; g.notice = 0; return; } if (dist(g, g.last) > 2.2) { g.path = path(g.x, g.z, g.last.x, g.last.z); if (!g.path.length) { g.wait = 1.5; } } else { g.last = { x: g.x + (rnd() - 0.5) * 9, z: g.z + (rnd() - 0.5) * 9 }; g.wait = 1 + rnd(); } return; }
    if (g.spec.route.length < 2) { g.wait = 1; return; } g.leg = (g.leg + 1) % g.spec.route.length; g.path = path(g.x, g.z, ...g.spec.route[g.leg]); g.wait = 1.2 + rnd() * 1.8;
  }
  private battle(g: Guard, p: Player, time: number, rnd: () => number, say: (e: GuardEvent) => void, hitPlayer: (damage: number, from: Point) => void) {
    if (p.hp <= 0) { // it is over: the nearest one walks up to look, the others lower their guns
      g.burst = 0; g.crouch = false; g.run = false; g.aiming = false; const d = dist(g, p), first = this.guards.every((o) => o === g || o.mood !== 'fight' || dist(o, p) >= d); if (first && d > 2.9) { if (!g.path.length) g.path = path(g.x, g.z, p.x, p.z); } else g.path = []; if (!g.path.length) this.face(g, p.x, p.z, 4); return;
    }
    const reach = dist(g, g.last), blind = time - g.seen; g.aiming = !g.run && g.reload <= 0; if (g.mag <= 0 && g.reload <= 0) { g.reload = SMG.reload; g.burst = 0; say({ t: 'guardReload', id: g.id }); if (g.plan === 'peek') this.hide(g, time, 1.6); }
    if (g.plan === 'cover') {
      if (!g.cover) { g.cover = this.choose(g); g.path = g.cover ? path(g.x, g.z, g.cover.x, g.cover.z) : []; g.run = true; g.crouch = false; if (!g.cover) { this.peek(g, time, rnd); g.run = false; } }
      else if (!g.path.length) this.hide(g, time, 0.3 + rnd() * 0.5);
    } else if (g.plan === 'hide') {
      g.run = false; g.crouch = !!g.cover?.low; this.face(g, g.last.x, g.last.z, 5);
      if (g.reload <= 0 && time > g.until) { if (blind > 4.5 && rnd() < 0.6) { say({ t: 'guardPush', id: g.id }); g.plan = 'push'; g.crouch = false; g.path = path(g.x, g.z, g.last.x, g.last.z).slice(0, 2); g.until = time + 4; } else if (g.sees && g.crouch && reach < 7) this.recover(g); else this.peek(g, time, rnd); }
    } else if (g.plan === 'peek') { g.run = false; if (!g.path.length) { g.crouch = false; this.face(g, g.last.x, g.last.z, 7); } if (time > g.until && g.burst <= 0) { if (rnd() < 0.3) this.recover(g); else this.hide(g, time, 0.8 + rnd() * 1.1); } }
    else { g.run = false; g.crouch = false; if (g.sees || !g.path.length || time > g.until) { if (!g.sees && reach < 2.5) g.seen = Math.min(g.seen, time - 9); this.recover(g); } }
    // shooting: two at a time, short bursts, and the first one goes wide on purpose
    if (!g.sees || g.reload > 0 || g.mag <= 0 || g.crouch || g.run || time < g.react || time < g.hurt + 0.3) { g.burst = 0; return; }
    this.face(g, p.x, p.z, 7); if (Math.abs(wrap(Math.atan2(-(p.x - g.x), -(p.z - g.z)) - g.yaw)) > 0.22 || time < g.next) return;
    if (g.burst <= 0) { if (!this.tokens.has(g.id) && this.tokens.size >= SMG.shooters) return; this.tokens.add(g.id); g.burst = 3 + Math.floor(rnd() * 3); }
    g.burst--; g.mag--; g.next = time + (g.burst > 0 ? SMG.gap : 0.65 + rnd() * 0.75); this.fire(g, p, rnd, say, hitPlayer); if (g.burst <= 0) g.first = false;
  }
  private fire(g: Guard, p: Player, rnd: () => number, say: (e: GuardEvent) => void, hitPlayer: (damage: number, from: Point) => void) {
    const [fx, , fz] = forward(g.yaw, 0), from: V3 = [g.x + fx * 0.55, g.y + 1.45, g.z + fz * 0.55], ty = p.y + p.h * 0.62, dx = p.x - from[0], dy = ty - from[1], dz = p.z - from[2], n = Math.hypot(dx, dy, dz) || 1, v = Math.hypot(p.vx, p.vz);
    const wide = (0.041 + Math.min(0.03, v * 0.0052) + (p.h < 1.4 ? 0.006 : 0) + (g.path.length ? 0.02 : 0)) * (g.first ? 2.1 : 1), a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * wide, yaw = Math.atan2(-dx, -dz) + Math.cos(a) * r, d = forward(yaw, Math.asin(dy / n) + Math.sin(a) * r);
    const w = ray(...from, ...d, 90), flat = d[0] ** 2 + d[2] ** 2, k = ((p.x - from[0]) * d[0] + (p.z - from[2]) * d[2]) / flat, y = from[1] + d[1] * k, hit = k > 0 && k < w.d && y > p.y && y < p.y + p.h && Math.hypot(from[0] + d[0] * k - p.x, from[2] + d[2] * k - p.z) < RADIUS, l = hit ? k : Math.min(90, w.d);
    for (const i of shatter(...from, ...d, l)) say({ t: 'glass', i, dx: d[0], dz: d[2] });
    say({ t: 'guardShot', id: g.id, from, to: [from[0] + d[0] * l, from[1] + d[1] * l, from[2] + d[2] * l], normal: w.d < 90 ? [w.nx, w.ny, w.nz] : [0, 0, 0], hit }); if (hit) hitPlayer(SMG.damage, g);
  }
  private hide(g: Guard, time: number, s: number) { if (g.cover && !g.cover.low && dist(g, g.cover) > 0.4) g.path = clear(g.x, g.z, g.cover.x, g.cover.z) ? [{ x: g.cover.x, z: g.cover.z }] : path(g.x, g.z, g.cover.x, g.cover.z); g.plan = 'hide'; g.until = time + s; }
  private recover(g: Guard) { g.plan = 'cover'; g.cover = null; g.path = []; }
  private peek(g: Guard, time: number, rnd: () => number) {
    g.plan = 'peek'; g.until = time + 1.8 + rnd() * 1.4; g.peekAt = null; if (!g.cover || g.cover.low) return;
    for (const r of [0.8, 1.3, 1.9]) for (let k = 0, o = rnd() * 6; k < 8; k++) { const x = g.x + Math.cos(o + k * 0.785) * r, z = g.z + Math.sin(o + k * 0.785) * r; if (walkable(x, z) && clear(g.x, g.z, x, z) && sees(x, g.y + 1.5, z, g.last.x, 1.3, g.last.z)) { g.peekAt = { x, z }; g.path = [g.peekAt]; return; } }
    this.recover(g); if (time - g.seen > 2) { g.plan = 'push'; g.path = path(g.x, g.z, g.last.x, g.last.z).slice(0, 2); g.until = time + 3; }
  }
  /** Somewhere near that hides from the last known position, not too close to it and not taken. */
  private choose(g: Guard) {
    const t = g.last, far = dist(g, t); let best: Guard['cover'] = null, bs = Infinity; const list = spots.map((s) => ({ s, d: dist(g, s) })).filter(({ s, d }) => d < 13 && dist(s, t) > 6 && dist(s, t) < Math.max(24, far + 3) && walkable(s.x, s.z)).sort((a, b) => a.d - b.d).slice(0, 40);
    for (const { s, d } of list) { if (this.guards.some((o) => o !== g && o.mood !== 'dead' && (dist(o, s) < 1.5 || (o.cover && dist(o.cover, s) < 1.5)))) continue; const score = d * 0.7 + Math.abs(dist(s, t) - 12) * 0.35; if (score >= bs || sees(t.x, 1.6, t.z, s.x, s.low ? 0.85 : 1.6, s.z)) continue; const r = path(g.x, g.z, s.x, s.z); if (!r.length || r.reduce((a, q, i) => a + dist(q, r[i - 1] ?? g), 0) > d * 2 + 4) continue; best = s; bs = score; } return best;
  }
  private face(g: Guard, x: number, z: number, rate: number) { const a = wrap(Math.atan2(-(x - g.x), -(z - g.z)) - g.yaw), m = rate / 60; g.yaw = wrap(g.yaw + Math.max(-m, Math.min(m, a))); }
  private go(g: Guard, dt: number, time: number, say: (e: GuardEvent) => void) {
    let dx = 0, dz = 0; const q = g.path[0], hit = time - g.hurt < 0.25;
    if (q && !hit) { const d = dist(g, q), v = g.run ? 4.9 : g.mood === 'patrol' ? 1.45 : 2.3; if (d < 0.22) { g.path.shift(); } else { dx = (q.x - g.x) / d * Math.min(v * dt, d); dz = (q.z - g.z) / d * Math.min(v * dt, d); if (!(g.mood === 'fight' && g.sees && !g.run)) this.face(g, q.x, q.z, 8); } }
    for (const o of this.guards) { if (o === g || o.mood === 'dead') continue; const d = dist(g, o); if (d < 0.75 && d > 0.01) { dx += (g.x - o.x) / d * 0.02; dz += (g.z - o.z) / d * 0.02; } }
    const x = g.x, z = g.z; move(g, dx, dz, dt, 0.3, height(g)); const v = Math.hypot(g.x - x, g.z - z) / dt; g.speed += (v - g.speed) * 0.2; g.fell += v * dt; if (g.fell > (g.run ? 1.7 : 1.35)) { g.fell = 0; say({ t: 'guardStep', id: g.id, x: g.x, y: g.y, z: g.z }); }
    if (q && !hit && v < 0.3) { if ((g.stuck += dt) > 0.8) { g.stuck = 0; const e = g.path[g.path.length - 1]; g.path = e ? path(g.x, g.z, e.x, e.z) : []; if (g.plan === 'cover') this.recover(g); } } else g.stuck = 0;
  }
}
