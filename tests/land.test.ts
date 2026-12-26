import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLAT, land, SEA } from '../src/sim/land.ts';
test('sea to the south and the west, land to the east and the north', () => { for (const [x, z] of [[-3, 75], [20, 80], [-66, 10], [-75, -30]]) assert.ok(land(x, z) < SEA, `sea at ${x},${z}: ${land(x, z)}`); for (const [x, z] of [[80, 0], [140, -60], [0, -110], [40, -200]]) assert.ok(land(x, z) > 0.3, `land at ${x},${z}: ${land(x, z)}`); assert.ok(land(170, -40) > 12, 'hills'); });
test('the played ground is under its floor, and the beach goes down to the water gently', () => { for (let x = FLAT.x0 + 2; x < FLAT.x1; x += 7) for (let z = FLAT.z0 + 2; z < FLAT.z1; z += 7) assert.ok(land(x, z) < 0); let last = land(-3, 61); for (let z = 61; z < 70; z += 0.5) { const h = land(-3, z); assert.ok(h <= last + 0.02 && last - h < 0.25, `step at ${z}`); last = h; } assert.ok(land(-3, 66) < SEA + 0.1); });
