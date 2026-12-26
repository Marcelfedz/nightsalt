import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Eye } from '../src/render/eye.ts';
const time = (e: Eye, sky: number, near: number) => { let t = 0; while (Math.abs(e.exposure - Eye.want(sky)) > near && t < 20) { e.look(sky, 1 / 60); t += 1 / 60; } return t; };
test('outdoors the exposure is 1 and a closed room about doubles it', () => { assert.equal(Eye.want(1), 1); assert.ok(Eye.want(0) > 2 && Eye.want(0) < 2.3); });
test('getting used to the dark takes seconds, to the light less than half of that', () => { const e = new Eye(), dark = time(e, 0, 0.1), light = time(e, 1, 0.1); assert.ok(dark > 1.8 && dark < 4, `${dark}`); assert.ok(light < dark / 2, `${light}`); });
test('it does not depend on the frame rate', () => { const a = new Eye(), b = new Eye(); for (let i = 0; i < 60; i++) a.look(0, 1 / 60); for (let i = 0; i < 10; i++) b.look(0, 0.1); assert.ok(Math.abs(a.exposure - b.exposure) < 1e-6); });
