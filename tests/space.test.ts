import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ammo, boxes, guards, START } from '../src/sim/map.ts';
import { clear, floorAt, free, path, ray, sees, setGone } from '../src/sim/space.ts';
import { idle, newPlayer, RADIUS, TALL, walk, type Input } from '../src/sim/player.ts';
const run = (p: ReturnType<typeof newPlayer>, i: Partial<Input>, s: number) => { for (let k = 0; k < s * 60; k++) walk(p, { ...idle(), ...i }, 1 / 60, () => {}); return p; };

test('the start, the guards and the ammo are not inside walls', () => {
  assert.ok(free(START.x, 0, START.z, RADIUS, TALL));
  for (const g of guards) for (const [x, z] of g.route) { const y = floorAt(x, 0.95, z, 0.3); assert.ok(free(x, y, z, 0.3, 1.75), `${g.id} at ${x},${z}`); }
  for (const [x, y, z] of ammo) assert.ok(boxes.some((b) => Math.abs(b.y + b.h - y) < 0.02 && Math.abs(b.x - x) < b.w / 2 && Math.abs(b.z - z) < b.d / 2) || y === 0, `ammo ${x},${y},${z} floats`);
});
test('walking and sprinting speed; a wall stops the body', () => {
  const at = { x: 0, z: 52, yaw: -Math.PI / 2 }; let p = run(newPlayer(at), { mz: 1 }, 1); assert.ok(p.x > 3.4 && p.x < 4.3, `walk ${p.x}`);
  p = run(newPlayer(at), { mz: 1, sprint: true }, 1); assert.ok(p.x > 5.4 && p.x < 6.7, `sprint ${p.x}`);
  p = run(newPlayer({ x: 8, z: 55, yaw: 0 }), { mz: 1, sprint: true }, 4); assert.ok(p.z > 48.7 && p.z < 49, `wall ${p.z}`);
});
test('jump clears about a metre, a slide goes further than a walk, crouching fits low', () => {
  const p = newPlayer({ x: 0, z: 52, yaw: 0 }); let top = 0; for (let k = 0; k < 90; k++) { walk(p, { ...idle(), jump: k === 0 }, 1 / 60, () => {}); top = Math.max(top, p.y); } assert.ok(top > 0.8 && top < 1.1, `jump ${top}`); assert.equal(p.y, 0);
  const q = run(newPlayer({ x: 7, z: 50.9, yaw: -Math.PI / 2 }), { mz: 1, sprint: true }, 0.8), x = q.x; run(q, { mz: 1, sprint: true, crouch: true }, 0.7); assert.ok(q.x - x > 3, `slide ${q.x - x}`); assert.ok(q.h < 1.2);
});
test('dikes are steps, crates are not', () => { const p = run(newPlayer({ x: 0, z: 45, yaw: Math.PI }), { mz: 1 }, 0.35); assert.ok(Math.abs(p.y - 0.3) < 0.01, `dike ${p.y}`); const q = run(newPlayer({ x: 5, z: 53, yaw: 0 }), { mz: 1 }, 2); assert.ok(q.y === 0 && q.z > 51.3); });
test('rays hit the near face and sight is blocked by walls', () => { const h = ray(8, 1, 55, 0, 0, -1); assert.ok(Math.abs(h.d - 6.55) < 0.01 && h.nz === 1, JSON.stringify(h.d)); assert.ok(!sees(8, 1, 55, 8, 1, 45)); assert.ok(sees(-3, 1.6, 55, -3, 1.6, 47)); });
test('the back door closes the yard until it is gone', () => {
  setGone([]); assert.equal(path(4, 2, 4, -9).length, 0); setGone(['backdoor']); assert.ok(path(4, 2, 4, -9).length > 0); setGone([]);
});
test('guards can walk their routes and reach the player', () => {
  setGone(['backdoor']); for (const g of guards) { const [x, z] = g.route[0], r = path(x, z, 0, -62); assert.ok(r.length, `${g.id} cannot reach the gate`); let a = { x, z }; for (const q of r) { a = q; } assert.ok(Math.hypot(a.x, a.z + 62) < 1.5, g.id); }
  assert.ok(clear(0, -8, 0, -11)); setGone([]);
});
test('from the beach to the gate on foot', () => { setGone(['backdoor']); const r = path(START.x, START.z, 1, -68); assert.ok(r.length > 4); const len = r.reduce((s, q, i) => s + Math.hypot(q.x - (r[i - 1] ?? START).x, q.z - (r[i - 1] ?? START).z), 0); assert.ok(len > 110 && len < 220, `${len}`); setGone([]); });
test('three ways from the beach to the pump house: the quay, the pans and the village', () => {
  setGone([]); for (const [name, via] of [['quay', [[-37.6, 50], [-39, 34], [-36.4, 23.4], [-28, 24]]], ['pans', [[-3, 46], [0, 24]]], ['village', [[41.6, 50], [42, 30], [40, 22], [28, 21.4]]]] as [string, [number, number][]][]) { let [x, z] = [START.x, START.z], len = 0; for (const [a, b] of [...via, [-2, 6] as [number, number]]) { const r = path(x, z, a, b); assert.ok(r.length, `${name}: no way to ${a},${b}`); for (const q of r) { len += Math.hypot(q.x - x, q.z - z); x = q.x; z = q.z; } } assert.ok(Math.hypot(x + 2, z - 6) < 1 && len < 190, `${name} ${len.toFixed(0)} m`); }
});
