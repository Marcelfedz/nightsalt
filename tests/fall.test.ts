import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FALL, fallPose } from '../src/render/fall.ts';
import { Game } from '../src/sim/game.ts';
import { idle } from '../src/sim/player.ts';
test('the fall starts at the eyes, ends on the ground and in the dark, without jumps', () => { const a = fallPose(0, 1.64); assert.ok(Math.abs(a.height - 1.64) < 1e-6 && Math.abs(a.roll) < 1e-6 && a.lids === 0); const z = fallPose(FALL, 1.64); assert.ok(z.height > 0.1 && z.height < 0.25 && z.roll > 1.1 && z.lids === 1); let p = a; for (let t = 0; t < FALL; t += 1 / 60) { const q = fallPose(t, 1.64); assert.ok(Math.abs(q.height - p.height) < 0.12 && Math.abs(q.roll - p.roll) < 0.12 && q.height > 0.05, `jump at ${t.toFixed(2)}`); p = q; } });
test('whoever shot her walks up to look, and nobody shoots a fallen woman', () => { const g = new Game({ x: 0, z: 59, yaw: 0 }, 5, [{ id: 'a', route: [[0, 50.6]] }]); const a = g.squad.guards[0]; Object.assign(a, { mood: 'fight', seen: 0, last: { x: 0, z: 59 }, yaw: Math.PI }); g.player.hp = 0; let shots = 0; for (let k = 0; k < 60 * 6; k++) { g.step(idle()); shots += g.take().filter((e) => e.t === 'guardShot').length; } assert.equal(shots, 0); const d = Math.hypot(a.x, a.z - 59); assert.ok(d < 3.4 && d > 1.6, `${d}`); });
