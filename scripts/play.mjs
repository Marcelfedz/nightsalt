#!/usr/bin/env node
/**
 * Opens the built game in the installed Chrome.
 *   --at=x:z:yaw[:pitch[:y]],...   a still from each spot, into shots/
 *   --gun                          stills of the pistol: hip, aimed, firing, reloading, running
 *   --fps=x:z:yaw,...              median frame rate over four seconds at each spot
 *   --keys                         real keyboard and mouse
 *   --size=1600x900 --nobuild --headed
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
mkdirSync('shots', { recursive: true }); if (!args.nobuild) await build({ logLevel: 'error' });
const server = await preview({ logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } }), url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ headless: !args.headed, channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
setTimeout(() => { console.log('time limit'); browser.close().finally(() => process.exit(1)); }, 90000).unref();
let bad = false; const said = new Set(); const ok = (n, c, more = '') => { console.log(c ? 'ok  ' : 'FAIL', n, more); if (!c) bad = true; }, [w, h] = String(args.size ?? '1600x900').split('x').map(Number);
const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage(); page.setDefaultTimeout(8000);
page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /THREE|WebGL/.test(m.text()) && !/X4122/.test(m.text()))) { bad ||= m.type() === 'error'; const k = m.text().slice(0, 60); if (said.has(k)) return; said.add(k); console.log(m.type(), m.text().slice(0, 600)); } }); page.on('pageerror', (e) => { bad = true; console.log('pageerror', e.message, e.stack?.split('\n')[1]); });
const t0 = Date.now(); await page.goto(url); await page.waitForFunction(() => window.__night, null, { timeout: 60000 }); console.log('load ms', Date.now() - t0);
const state = () => page.evaluate(() => window.__night.state()), spots = (s) => String(s ?? '').split(',').filter(Boolean).map((p) => p.split(':').map(Number));
if (args.at) { await page.evaluate(() => { document.querySelector('#menu').hidden = true; window.__night.manual(true); }); for (const p of spots(args.at)) { await page.evaluate((p) => { window.__night.place(...p); window.__night.draw(0.5); window.__night.draw(0.016); }, p); await page.waitForTimeout(80); const f = `shots/at_${p.slice(0, 3).join('_')}.png`; await page.screenshot({ path: f }); const s = await state(); console.log(f, 'calls', s.calls, 'tris', Math.round(s.tris / 1000) + 'k'); } await page.evaluate(() => { window.__night.manual(false); document.querySelector('#menu').hidden = false; }); }
if (args.fps) for (const p of spots(args.fps)) { const r = await page.evaluate((p) => new Promise((done) => { window.__night.place(...p); const t = []; let l = performance.now(), n = 0; const f = (x) => { t.push(x - l); l = x; if (++n < 240) requestAnimationFrame(f); else { t.sort((a, b) => a - b); done([1000 / t[120], 1000 / t[228]]); } }; requestAnimationFrame(f); }), p); const s = await state(); console.log(`fps at ${p.slice(0, 3).join(',')}: median ${r[0].toFixed(0)}, worst 5% ${r[1].toFixed(0)}, resolution ${s.quality.toFixed(2)}`); }
if (args.gun) { await page.evaluate(() => { document.querySelector('#menu').hidden = true; document.querySelector('#hud').hidden = false; window.__night.manual(true); window.__night.place(-3, 57); }); for (const [name, n, i] of [['hip', 30, {}], ['shot', 2, { fire: true }], ['aim', 40, { aim: true }], ['aimshot', 2, { aim: true, fire: true }], ['back', 30, {}], ['reload1', 16, { reload: true }], ['reload2', 20, {}], ['reload3', 26, {}], ['run', 70, { mz: 1, sprint: true }]]) { await page.evaluate(([n, i]) => window.__night.run(n, i), [n, i]); await page.waitForTimeout(60); await page.screenshot({ path: `shots/gun_${name}.png` }); } await page.evaluate(() => { window.__night.manual(false); document.querySelector('#menu').hidden = false; }); }
if (args.keys) {
  await page.evaluate(() => window.__night.place(-3, 57)); await page.click('#menu'); await page.waitForTimeout(400); let s = await state(); ok('a click captures the mouse', s.playing); const a = s; await page.keyboard.down('KeyW'); await page.waitForTimeout(700); s = await state(); ok('W walks', a.z - s.z > 1.5, (a.z - s.z).toFixed(2)); await page.keyboard.down('ShiftLeft'); const b = await state(); await page.waitForTimeout(500); s = await state(); ok('Shift sprints', b.z - s.z > 1.9, (b.z - s.z).toFixed(2)); await page.keyboard.up('ShiftLeft'); await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyC'); await page.waitForTimeout(400); s = await state(); ok('C crouches', s.h < 1.2); await page.keyboard.up('KeyC'); await page.waitForTimeout(400); await page.mouse.move(700, 450); await page.mouse.move(900, 450, { steps: 5 }); await page.waitForTimeout(100); ok('the mouse turns', (await state()).yaw !== s.yaw);
  s = await state(); await page.mouse.down(); await page.waitForTimeout(60); await page.mouse.up(); await page.waitForTimeout(80); ok('the left button fires', (await state()).mag === s.mag - 1); await page.mouse.down({ button: 'right' }); await page.waitForTimeout(350); ok('the right button aims', (await state()).aim > 0.95); await page.mouse.up({ button: 'right' }); await page.keyboard.press('KeyR', { delay: 60 }); await page.waitForTimeout(2300); s = await state(); ok('R reloads', s.mag === 10 && s.reserve === 39, `${s.mag}/${s.reserve}`);
}
await browser.close(); await server.close?.(); process.exit(bad ? 1 : 0);
