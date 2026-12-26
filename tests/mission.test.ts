import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bot, GOOD } from '../src/sim/bot.ts';
import { Game } from '../src/sim/game.ts';
import { ammo, loot } from '../src/sim/map.ts';
import { idle } from '../src/sim/player.ts';
import { stages } from '../src/sim/mission.ts';
import { play } from './play.ts';
test('the mission can be finished, in order, and the story is told', () => { const said: string[] = [], order: string[] = []; const g = play(11, new Bot(GOOD), 400, (e) => { if (e.t === 'radio') said.push(e.line[1]); if (['lightOut', 'gate', 'won'].includes(e.t)) order.push(e.t); }, true); assert.ok(g.won, `stuck at stage ${g.stage} ${g.player.x.toFixed(1)},${g.player.z.toFixed(1)} after ${g.time.toFixed(0)} s`); assert.deepEqual(order, ['lightOut', 'gate', 'won']); assert.ok(said.some((s) => s.includes('Nobody sails'))); });
test('after falling, the last checkpoint: same stage, same people down, enough rounds', () => { const g = new Game(undefined, 4); for (const s of g.squad.guards) if (s.id.startsWith('pan')) s.mood = 'dead'; Object.assign(g.player, { x: -2, z: 8.8 }); g.step({ ...idle(), mz: 1 }); for (let k = 0; k < 20; k++) g.step({ ...idle(), mz: 1 }); assert.equal(g.stage, 1); g.weapon.reserve = 0; g.player.hp = 0; g.retry(); assert.equal(g.stage, 1); assert.equal(g.player.z, stages[1].from.z); assert.equal(g.weapon.reserve, 40); assert.ok(!g.squad.guards.some((s) => s.id.startsWith('pan'))); assert.ok(g.squad.guards.some((s) => s.id === 'house-1' && s.mood === 'patrol')); });
test('nobody can hurt her once the gate is open', () => { const g = new Game({ x: 1, z: -62, yaw: 0 }, 3); g.won = true; for (let k = 0; k < 600; k++) g.step(idle()); assert.equal(g.player.hp, 100); });
test('ammunition is picked up once', () => { const g = new Game(undefined, 4); const [x, , z] = ammo[1]; Object.assign(g.player, { x: x - 1, z }); g.step(idle()); assert.equal(g.weapon.reserve, 60); g.step(idle()); assert.equal(g.weapon.reserve, 60); });

test('guns are taken with E, once, and survive a fall', () => {
  const g = new Game(undefined, 4), l = loot[0]; Object.assign(g.player, { x: l.x - 1.2, z: l.z }); g.step({ ...idle(), use: true }); assert.ok(g.weapon.guns.longshore); assert.equal(g.nearGun, null);
  const d = g.squad.guards[0]; Object.assign(d, { mood: 'dead', died: -5, x: 0, z: 14, y: 0, mag: 11 }); Object.assign(g.player, { x: 0.5, z: 14 }); g.step(idle()); const near = g.nearGun as { gun: string } | null; assert.equal(near?.gun, 'vesper'); g.step({ ...idle(), use: true }); assert.equal(g.weapon.guns.vesper?.mag, 11);
  Object.assign(g.player, { x: -2, z: 8.4 }); for (let k = 0; k < 40; k++) g.step(idle()); assert.equal(g.stage, 1); g.weapon.guns.vesper!.reserve = 0; g.retry(); assert.deepEqual(g.weapon.owned, ['kestrel', 'vesper', 'longshore']); assert.equal(g.weapon.guns.vesper!.reserve, 25);
});
