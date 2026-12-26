import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Event } from '../src/sim/game.ts';
import { idle, type Input } from '../src/sim/player.ts';
import type { GuardSpec } from '../src/sim/map.ts';
const go = (g: Game, s: number, i: Partial<Input> = {}) => { const out: Event[] = []; for (let k = 0; k < s * 60; k++) { g.step({ ...idle(), ...i }); out.push(...g.take()); } return out; };
const beach = (z: number, face: number): GuardSpec[] => [{ id: 'a', route: [[8, 50], [8, 50 + face]] }].map((s) => ({ ...s, route: [[0, z], [0, z + face]] as [number, number][] }));
const still = (g: Game) => { for (const s of g.squad.guards) s.wait = 99; };
test('a guard looking away does not notice; one looking does, and shoots', () => {
  let g = new Game({ x: 0, z: 59, yaw: 0 }, 3, beach(51, -1)); still(g); assert.ok(!go(g, 3).some((e) => e.t === 'spotted'));
  g = new Game({ x: 0, z: 59, yaw: 0 }, 3, beach(51, 1)); still(g); const e = go(g, 5); assert.ok(e.some((x) => x.t === 'spotted') && e.some((x) => x.t === 'guardShot')); assert.ok(g.player.hp < 100);
});
test('nobody on patrol sees the landing, until she makes noise', () => { const g = new Game(undefined, 5); assert.ok(!go(g, 25).some((e) => e.t === 'spotted' || e.t === 'guardShot')); assert.ok(go(g, 0.1, { fire: true }).some((e) => e.t === 'heard')); });
test('crouched and far away nobody notices', () => { const g = new Game({ x: 0, z: 59, yaw: 0 }, 3, beach(38, 1)); still(g); g.player.h = 1.1; assert.ok(!go(g, 4, { crouch: true }).some((e) => e.t === 'spotted')); });
test('a shot makes guards nearby look, not guards far away', () => { const g = new Game({ x: 12, z: 58, yaw: Math.PI }, 3, [{ id: 'near', route: [[0, 52]] }, { id: 'far', route: [[18.6, -28]] }]); g.squad.guards[0].yaw = 1.5; go(g, 0.05, { fire: true }); assert.deepEqual(g.squad.guards.map((x) => x.mood), ['look', 'patrol']); });
test('three to the body or one to the head', () => {
  for (const [pitch, want] of [[-0.06, 3], [0.005, 1]]) { const g = new Game({ x: 0, z: 59, yaw: 0 }, 3, beach(52, -1)); still(g); g.player.aim = 1; let n = 0; while (g.squad.alive.length && n < 9) { Object.assign(g.player, { yaw: 0, pitch, aim: 1 }); Object.assign(g.squad.guards[0], { x: 0, z: 52, path: [], crouch: false }); g.weapon.kickP = g.weapon.kickY = g.weapon.bloom = 0; g.step({ ...idle(), fire: true, aim: true }); g.weapon.cool = 0; g.weapon.held = false; n++; } assert.equal(n, want, `pitch ${pitch}`); }
});
test('never more than two shooters at once', () => { const g = new Game({ x: 0, z: 59, yaw: 0 }, 5, [-6, -3, 0, 3, 6].map((x, i) => ({ id: `g${i}`, route: [[x, 50.5], [x, 59]] as [number, number][] }))); let worst = 0; const recent = new Map<string, number>(); for (let k = 0; k < 900; k++) { g.player.hp = 100; g.step(idle()); for (const e of g.take()) if (e.t === 'guardShot') recent.set(e.id, g.time); worst = Math.max(worst, [...recent.values()].filter((t) => g.time - t < 0.12).length); } assert.ok(recent.size >= 3, `${recent.size}`); assert.ok(worst <= 2, `${worst}`); });
test('health comes back when nobody is shooting', () => { const g = new Game(undefined, 1, []); g.player.hp = 30; g.player.hurtAt = 0; go(g, 4); assert.equal(g.player.hp, 30); go(g, 4); assert.equal(g.player.hp, 100); });
test('patrols walk their whole route without getting stuck', () => { const g = new Game(undefined, 2); g.player.hp = 0; const far = g.squad.guards.map(() => new Set<number>()); for (let k = 0; k < 60 * 110; k++) { g.step(idle()); g.squad.guards.forEach((s, i) => s.spec.route.forEach(([x, z], j) => { if (Math.hypot(s.x - x, s.z - z) < 0.8) far[i].add(j); })); } g.squad.guards.forEach((s, i) => assert.equal(far[i].size, s.spec.route.length, `${s.id} ${[...far[i]]}`)); });
