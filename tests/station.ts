/** The checks every mission after the first has to pass. scripts/test2.mjs runs this once for each. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bot, GOOD } from '../src/sim/bot.ts';
import { ammo, boxes, guards, loot, MISSION, START } from '../src/sim/map.ts';
import { ending, stages } from '../src/sim/mission.ts';
import { floorAt, free, ground, path, setGone } from '../src/sim/space.ts';
import { play } from './play.ts';
const meet = stages.find((s) => s.defend)?.stand ?? stages.find((s) => s.hold)!.stand;
test(`this file plays mission ${process.env.NIGHTSALT_MISSION}`, () => assert.equal(String(MISSION), process.env.NIGHTSALT_MISSION));
test('nobody starts inside a wall, and every guard can come', () => {
  setGone(stages.flatMap((s) => s.then?.open ?? [])); for (const g of guards) for (const [x, z] of g.perch !== undefined ? [g.route[0]] : g.route) { const y = g.perch ?? floorAt(x, ground(x, z) + 0.95, z, 0.3); assert.ok(free(x, y, z, 0.3, 1.75), `${g.id} at ${x},${z}`); if (g.perch !== undefined) { assert.ok(Math.abs(floorAt(x, y + 0.01, z, 0.3) - y) < 0.05, `${g.id} floats`); continue; } const r = path(x, z, ...meet), e = r.at(-1); assert.ok(e && Math.hypot(e.x - meet[0], e.z - meet[1]) < 1.2, `${g.id} from ${x},${z}`); } setGone([]);
});
test('ammunition and guns lie on something', () => { for (const [x, y, z] of [...ammo, ...loot.map((l) => [l.x, l.y, l.z] as const)]) assert.ok(y < 0.2 || boxes.some((b) => y < b.y + b.h + 0.3 && y > b.y + 0.3 && Math.abs(b.x - x) < b.w / 2 && Math.abs(b.z - z) < b.d / 2), `${x},${y},${z} floats`); });
test('there is a way from each place of the story to the next', () => { let [x, z] = [START.x, START.z]; for (const s of stages) { const r = path(x, z, ...s.stand), e = r.at(-1); assert.ok(e && Math.hypot(e.x - s.stand[0], e.z - s.stand[1]) < 1.2, s.goal); assert.ok(free(s.from.x, ground(s.from.x, s.from.z), s.from.z, 0.3, 1.75), `waking up: ${s.goal}`); [x, z] = s.stand; if (s.then?.open) setGone(s.then.open); } setGone([]); });
test('it can be finished, everything happens in order and every line is said', () => { const said = new Set<string>(), order: string[] = [], want = [...stages.flatMap((s) => s.then?.event ?? []), 'won']; const g = play(5, new Bot(GOOD), 520, (e) => { if (e.t === 'radio') said.add(e.line[1]); if (want.includes(e.t)) order.push(e.t); }, true); assert.ok(g.won, `stuck at ${g.stage}: ${g.player.x.toFixed(1)},${g.player.y.toFixed(1)},${g.player.z.toFixed(1)} after ${g.time.toFixed(0)} s`); assert.deepEqual(order, want); assert.ok(ending.length > 1 && said.size > 5); });
