import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Quality } from '../src/render/quality.ts';
/** `cost` gives the milliseconds of a frame at a resolution. */
const play = (q: Quality, s: number, cost: (v: number) => number) => { let t = 0; while (t < s) { const ms = cost(q.value); q.frame(ms / 1000); t += ms / 1000; } return q.value; };
test('a system capped at 30 keeps full resolution', () => assert.equal(play(new Quality(), 60, () => 33.3), 1));
test('a slow machine lowers it until it is fluid', () => { const v = play(new Quality(), 40, (q) => Math.max(16.7, 30 * q * q)); assert.ok(v > 0.7 && v < 0.85, `${v}`); });
test('it comes back when the load goes away', () => { const q = new Quality(); play(q, 40, (v) => Math.max(16.7, 30 * v * v)); assert.equal(play(q, 400, () => 16.7), 1); });
test('a cap that ends with the machine still slow is noticed', () => { const q = new Quality(); play(q, 30, () => 33.3); assert.ok(play(q, 40, (v) => Math.max(16.7, 45 * v * v)) < 0.8); });
