/** Plays the game through the same inputs as a person: it needs time to react, misses, hides when hurt and follows a list of places. */
import type { Game } from './game.ts';
import { height, type Guard } from './guard.ts';
import { SLOTS } from './weapon.ts';
import { boxes } from './map.ts';
import { eye, idle, type Input } from './player.ts';
import { ground, path, sees, walkable, type Point } from './space.ts';
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const hides = boxes.filter((b) => !b.land && b.y - ground(b.x, b.z) < 0.5 && b.y + b.h - ground(b.x, b.z) > 0.9 && b.w < 9 && b.d < 9).flatMap((b) => [[b.x - b.w / 2 - 0.55, b.z], [b.x + b.w / 2 + 0.55, b.z], [b.x, b.z - b.d / 2 - 0.55], [b.x, b.z + b.d / 2 + 0.55]]).filter(([x, z]) => walkable(x, z)).map(([x, z]) => ({ x, z }));
export interface Skill { react: number; miss: number; turn: number; gap: number }
export const CASUAL: Skill = { react: 0.42, miss: 0.034, turn: 4.5, gap: 0.34 }, GOOD: Skill = { react: 0.26, miss: 0.016, turn: 8, gap: 0.22 };
export class Bot {
  /** Points to follow one by one where there are no routes, such as stairs. */
  trail: Point[] = []; route: Point[] = []; goal: Point | null = null; use = false; sneaky = false; private target: Guard | null = null; private since = 0; private ex = 0; private ey = 0; private press = 0; private plan = 0; private retreat: Point | null = null; private strafe = 1; skill: Skill;
  constructor(skill: Skill) { this.skill = skill; }
  go(x: number, z: number) { if (this.goal?.x !== x || this.goal?.z !== z) { this.goal = { x, z }; this.route = []; this.plan = 0; } }
  input(g: Game): Input {
    const p = g.player, i = idle(), s = this.skill, t = g.time, y = eye(p), seen = (q: Guard) => { const h = q.y + height(q); return sees(p.x, y, p.z, q.x, h - 0.45, q.z) || sees(p.x, y, p.z, q.x, h - 0.14, q.z); };
    const long = !!g.weapon.guns.longshore && g.weapon.guns.longshore.mag + g.weapon.guns.longshore.reserve > 0; let best: Guard | null = null, bd = 42; for (const q of g.squad.alive) { if (q.spec.perch !== undefined) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (long && d < 95 && (!best || d - 40 < bd) && !g.squad.guards.some((o) => o.mood === 'fight' && o.spec.perch === undefined && o.sees) && seen(q)) { bd = d - 40; best = q; } continue; } const d = Math.hypot(q.x - p.x, q.z - p.z) - (q === this.target ? 3 : 0); if (d < bd && seen(q)) { bd = d; best = q; } }
    const near = this.goal && Math.hypot(this.goal.x - p.x, this.goal.z - p.z) < 0.8; if (best && ((this.use && near && best.mood !== 'fight' && best.spec.perch === undefined) || !g.weapon.total)) best = null; // nothing to shoot with, or something better to do
    if (best !== this.target) { this.target = best; this.since = t; this.ex = (g.rnd() - 0.5) * s.miss * 6; this.ey = (g.rnd() - 0.5) * s.miss * 4; }
    if (p.hp < 45 && !this.retreat) { const foes = g.squad.alive.filter((q) => q.mood === 'fight'); this.retreat = hides.map((h) => ({ h, d: Math.hypot(h.x - p.x, h.z - p.z) })).filter(({ h, d }) => d < 14 && !foes.some((q) => sees(q.x, q.y + 1.6, q.z, h.x, ground(h.x, h.z) + 0.9, h.z))).sort((a, b) => a.d - b.d)[0]?.h ?? null; this.route = []; this.plan = 0; }
    if (this.retreat && p.hp > 88) { this.retreat = null; this.route = []; this.plan = 0; }
    let look: number | null = null, tilt = 0;
    if (best && t - this.since > s.react) {
      const d = Math.hypot(best.x - p.x, best.z - p.z), k = Math.exp(-(1 / 60) * 3); this.ex = this.ex * k + (g.rnd() - 0.5) * s.miss * 0.75; this.ey = this.ey * k + (g.rnd() - 0.5) * s.miss * 0.6;
      const fine = best.spec.perch !== undefined ? 0.22 : 1; look = Math.atan2(-(best.x - p.x), -(best.z - p.z)) + this.ex * fine; tilt = Math.atan2(best.y + height(best) * 0.76 - y, d) + this.ey * fine; i.aim = d > 5; const off = Math.hypot(wrap(look - p.yaw), tilt - p.pitch); if (g.weapon.spec.auto && off < 0.045 && t > this.press - 0.05) { i.fire = true; if (this.press < t - 0.3) this.press = t + 0.35; } else if (off < (best.spec.perch !== undefined ? 0.004 : 0.03) && t > this.press) { i.fire = true; this.press = t + s.gap * (0.8 + g.rnd() * 0.5); }
    }
    if (this.trail.length && best?.mood !== 'fight') { i.aim = i.fire = false; const q = this.trail[0], d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 0.3 && this.trail.length > 1) this.trail.shift(); const n = Math.max(0.01, d), want = Math.atan2(-(q.x - p.x), -(q.z - p.z)), m = s.turn / 60; i.yaw = -Math.max(-m, Math.min(m, wrap(want - p.yaw))); const c = Math.cos(p.yaw), sn = Math.sin(p.yaw), mx = (q.x - p.x) / n, mz = (q.z - p.z) / n; if (d > 0.25) { i.mx = c * mx - sn * mz; i.mz = -sn * mx - c * mz; } i.use = d < 0.4 && this.trail.length === 1; return i; }
    const to = this.retreat ?? this.goal; if (to && t > this.plan) { this.plan = t + 1.5; this.route = path(p.x, p.z, to.x, to.z); }
    let mx = 0, mz = 0; while (this.route.length && Math.hypot(this.route[0].x - p.x, this.route[0].z - p.z) < 0.35) this.route.shift(); const q = this.route[0], there = to && Math.hypot(to.x - p.x, to.z - p.z) < 0.5;
    if (q && (!best || this.retreat)) { mx = q.x - p.x; mz = q.z - p.z; look ??= Math.atan2(-mx, -mz); i.sprint = !this.sneaky && !best; } else if (best && !this.retreat) { if (g.rnd() < 0.012) this.strafe = -this.strafe; mx = Math.cos(p.yaw) * this.strafe; mz = -Math.sin(p.yaw) * this.strafe; if (Math.hypot(best.x - p.x, best.z - p.z) > 22 && q) { mx = q.x - p.x; mz = q.z - p.z; } }
    const n = Math.hypot(mx, mz); if (n > 0.01) { mx /= n; mz /= n; const c = Math.cos(p.yaw), sn = Math.sin(p.yaw); i.mx = c * mx - sn * mz; i.mz = -sn * mx - c * mz; if (i.mz < 0.5) i.sprint = false; }
    if (this.sneaky || (this.retreat && there)) i.crouch = true; if (look !== null) { const m = s.turn / 60; i.yaw = -Math.max(-m, Math.min(m, wrap(look - p.yaw))); i.pitch = -Math.max(-m, Math.min(m, tilt - p.pitch)); }
    i.reload = g.weapon.mag < g.weapon.spec.mag * 0.4 && !best; if (best?.spec.perch !== undefined && !this.retreat) { i.mx = i.mz = 0; i.sprint = false; if (best.line && best.line.k > 0.72) i.mx = this.strafe; } if (g.nearGun && !best) i.use = g.time % 0.2 < 0.1;
    const far = best?.spec.perch !== undefined; const arm = far ? 'longshore' : ([...SLOTS].reverse().find((id) => id !== 'longshore' && g.weapon.guns[id] && g.weapon.guns[id].mag + g.weapon.guns[id].reserve > 0)); if (arm && arm !== g.weapon.now && !g.weapon.swap && !g.weapon.reload) i.swap = SLOTS.indexOf(arm) + 1; i.use ||= this.use && !!there && !best; return i;
  }
}
