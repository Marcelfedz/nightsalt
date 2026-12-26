import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Event } from '../src/sim/game.ts';
import { idle, type Input } from '../src/sim/player.ts';
import { GUNS, spread, SWAP } from '../src/sim/weapon.ts';
const go = (g: Game, n: number, i: Partial<Input> | ((k: number) => Partial<Input>) = {}) => { const out: Event[] = []; for (let k = 0; k < n; k++) { g.step({ ...idle(), ...(typeof i === 'function' ? i(k) : i) }); out.push(...g.take()); } return out; };
const shots = (e: Event[]) => e.filter((x) => x.t === 'shot');
test('one shot per press, however long it is held', () => { const g = new Game(); assert.equal(shots(go(g, 60, { fire: true })).length, 1); assert.equal(g.weapon.mag, GUNS.kestrel.mag - 1); });
test('an early second press is remembered', () => { assert.equal(shots(go(new Game(), 30, (k) => ({ fire: k < 2 || (k > 3 && k < 6) }))).length, 2); });
test('an empty gun reloads by itself and takes the rounds from the reserve', () => { const g = new Game(); assert.equal(shots(go(g, 10 * 12, (k) => ({ fire: k % 12 < 3 }))).length, 10); const e = go(g, 180, (k) => ({ fire: k < 3 })); assert.ok(e.some((x) => x.t === 'loaded')); assert.deepEqual([g.weapon.mag, g.weapon.reserve], [10, 30]); });
test('a reload is heard step by step, and the slide only on an empty gun', () => { for (const [mag, want] of [[4, ['reload', 'out', 'in', 'loaded']], [0, ['reload', 'out', 'in', 'rack', 'loaded']]] as const) { const g = new Game(undefined, 7, []); g.weapon.mag = mag; const e = go(g, 130, (k) => ({ reload: k < 3 })).map((x) => x.t).filter((t) => t !== 'move'); assert.deepEqual(e, want); } });
test('without reserve it only clicks', () => { const g = new Game(); g.weapon.mag = g.weapon.reserve = 0; assert.ok(go(g, 20, (k) => ({ fire: k < 3 })).some((x) => x.t === 'dry')); assert.equal(g.weapon.reload, 0); });
test('aiming is about ten times tighter, moving is worse, and the view comes back after the kick', () => { const g = new Game(); const hip = spread(g.weapon, g.player); go(g, 30, { aim: true }); assert.ok(hip / spread(g.weapon, g.player) > 8); const p0 = g.player.pitch; go(g, 2, { aim: true, fire: true }); const top = g.player.pitch; go(g, 60, { aim: true }); assert.ok(top > p0 + 0.008 && g.player.pitch < top && g.player.pitch - p0 < 0.008); go(g, 30, { mz: 1 }); assert.ok(spread(g.weapon, g.player) > hip); });
test('a shot at the sea wall hits it', () => { const g = new Game({ x: 8, z: 55, yaw: 0 }); const [s] = shots(go(g, 2, { fire: true })); assert.ok(s.t === 'shot' && s.hit === 'wall' && s.box?.skin === 'stone' || s.t === 'shot' && s.to[1] > 1.4); });

test('an automatic gun keeps firing, a changed gun keeps its rounds, and changing takes half a second', () => {
  const g = new Game(undefined, 7, []); g.weapon.take('vesper'); assert.equal(g.weapon.now, 'kestrel'); const e = go(g, Math.ceil(SWAP * 60) + 1); assert.ok(e.some((x) => x.t === 'swap')); assert.equal(g.weapon.now, 'vesper'); assert.equal(shots(go(g, 60, { fire: true })).length, 11);
  const left = g.weapon.mag; go(g, 40, (k) => ({ swap: k ? 0 : 1 })); assert.equal(g.weapon.now, 'kestrel'); go(g, 40, (k) => ({ swap: k ? 0 : 10 })); assert.deepEqual([g.weapon.now, g.weapon.mag], ['vesper', left]); go(g, 40, (k) => ({ swap: k ? 0 : 4 })); assert.equal(g.weapon.now, 'vesper');
});
test('changing guns cancels a reload', () => { const g = new Game(undefined, 7, []); g.weapon.mag = 2; go(g, 20, { reload: true }); g.weapon.take('warden'); go(g, 120); assert.deepEqual([g.weapon.now, g.weapon.guns.kestrel!.mag], ['warden', 2]); });
test('the bolt rifle works its bolt between shots', () => { const g = new Game(undefined, 7, []); g.weapon.take('longshore'); go(g, 40); const e = go(g, 150, (k) => ({ fire: k % 10 < 4 })).map((x) => x.t).filter((t) => t === 'shot' || t === 'rack'); assert.deepEqual(e, ['shot', 'rack', 'shot', 'rack']); });
