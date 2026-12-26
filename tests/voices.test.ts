import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { atGate, ending, slug, spotted, stages } from '../src/sim/mission.ts';
import { SPOKEN } from '../src/sim/spoken.ts';
const lines = [...stages.flatMap((s) => s.say), ...ending, ...spotted, ...atGate];
test('every line of the script has its recording and its length', () => { for (const [who, text] of lines) { const id = slug(text); assert.ok(existsSync(`public/assets/voice/${id}.ogg`), `${who}: ${text}`); assert.ok(SPOKEN[id] > 0.6 && SPOKEN[id] < 8, `${id} ${SPOKEN[id]}`); } });
test('no two lines share a file', () => assert.equal(new Set(lines.map((l) => slug(l[1]))).size, lines.length));
