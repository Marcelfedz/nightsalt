import * as THREE from 'three';
import '@fontsource/barlow-condensed/500.css'; import '@fontsource/barlow-condensed/700.css'; import '@fontsource/barlow/400.css'; import '@fontsource/barlow/500.css';
import './style.css';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Sound } from './audio.ts';
import { Eye } from './render/eye.ts';
import { FALL, fallPose, type Pose } from './render/fall.ts';
import { Fx } from './render/fx.ts';
import { Hands, HOLD } from './render/gun.ts';
import { LAND, landing, Mara } from './render/mara.ts';
import { Quality } from './render/quality.ts';
import { Soldiers } from './render/soldiers.ts';
import { Threat } from './render/threat.ts';
import { Volume } from './render/volume.ts';
import { SUN, World } from './render/world.ts';
import { Game, type Event } from './sim/game.ts';
import { inPan, look, MISSION, START, type Box } from './sim/map.ts';
import { ending, silence, slug } from './sim/mission.ts';
import { SPOKEN } from './sim/spoken.ts';
import { eye, idle, newPlayer, surfaceAt, type Input } from './sim/player.ts';
import { floorAt, isGone, ray } from './sim/space.ts';
import { GUNS, spread } from './sim/weapon.ts';
import { settings, Ui } from './ui.ts';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!, canvas = $<HTMLCanvasElement>('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.info.autoReset = false;
const FOV = 72, camera = new THREE.PerspectiveCamera(FOV, 1, 0.08, 900), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), load = (n: string) => loader.loadAsync(`assets/${n}.glb`), world = new World(), hands = new Hands(), fx = new Fx(), soldiers = new Soldiers(), sound = new Sound(), mara = new Mara(), threat = new Threat();
const sight = new Eye(); let cut = true, volume: Volume | null = null;
/** The world, with light in the air unless the player has turned it off. */
const paint = () => { world.glow.value = volume && settings.air ? 1.9 : 1; if (volume && settings.air) volume.render(renderer, world.scene, camera, world.sun, world.lights, tick); else renderer.render(world.scene, camera); };
const quality = new Quality(), fit = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * quality.value); renderer.setSize(innerWidth, innerHeight, false); volume?.size(renderer.domElement.width, renderer.domElement.height); camera.aspect = hands.camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); hands.camera.updateProjectionMatrix(); }; addEventListener('resize', fit);

/** A new game. In the second mission she brings the guns she had, with the magazines full. */
const begin = () => { const g = new Game(); if (MISSION > 1 && settings.kit) { for (const id of Object.keys(settings.kit) as (keyof typeof GUNS)[]) if (GUNS[id]) g.weapon.take(id, GUNS[id].mag, GUNS[id].full); g.arm(); } return g; };
let game = begin(), manual = false, playing = false, tick = 0, left = 0; const keys = new Set<string>(), mouse = { x: 0, y: 0, fire: false, aim: false, wheel: 0 }; let pick = 0, /** F was pressed, however briefly */ flick = false;
addEventListener('keydown', (e) => { if (playing && !e.metaKey) e.preventDefault(); if (e.repeat) return; if (intro > 0.4 && playing) { land(); return; } keys.add(e.code); if (e.code === 'KeyF') flick = true; const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (n && playing) pick = +n[1]; }); addEventListener('wheel', (e) => { if (playing && Math.abs(e.deltaY) > 3 && performance.now() - mouse.wheel > 160) { mouse.wheel = performance.now(); pick = e.deltaY > 0 ? 10 : -10; } }, { passive: true }); addEventListener('keyup', (e) => keys.delete(e.code));
const release = () => { keys.clear(); mouse.fire = mouse.aim = false; }; addEventListener('blur', release); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => { if (playing) { mouse.x += e.movementX; mouse.y += e.movementY; } }); addEventListener('mousedown', (e) => { if (!playing) return; if (intro > 0.4) { land(); return; } if (dying && dying.t > 1.6) over = Math.min(over, 0.05); if (e.button === 0) mouse.fire = true; if (e.button === 2) mouse.aim = true; }); addEventListener('mouseup', (e) => { if (e.button === 0) mouse.fire = false; if (e.button === 2) mouse.aim = false; });
const play = async () => { void sound.start(); try { await canvas.requestPointerLock(); } catch { /* the browser asks for a pause between locks */ } };
const fresh = () => { intro = -1; rise(); sound.quiet(); cut = true; game = begin(); world.panes.mend(); lit(); doors.backdoor = doors.gate = doors.stack = 0; soldiers.reset(); fx.ammo(game.taken); fx.loot(game.looted); ui.clear(); mark(); };
const ui = new Ui({ play: () => { intro = 0; play(); }, volume: () => sound.volume(), again: () => { fresh(); play(); }, resume: () => { if (ui.screen === 'down') { cut = true; rise(); game.retry(); soldiers.reset(); fx.ammo(game.taken); fx.loot(game.looted); lit(); ui.clear(); mark(); } play(); } });
document.addEventListener('pointerlockchange', () => { playing = document.pointerLockElement === canvas; if (playing) { void sound.start(); ui.show('game'); } else { sound.stop(); release(); if (ui.screen === 'game' && !over) ui.show('pause'); } });
/** What is lit at this point of the story. */
const lit = () => { world.lightOn = MISSION === 2 ? !game.has('lightOut') : MISSION > 2 || game.stage < 2; world.powered = MISSION === 1 || (MISSION === 2 ? game.has('power') : !game.has('lightOut') && !game.has('blackout')); sound.hum = world.powered && !game.has('stop'); };
const doors: Record<string, number> = { backdoor: 0, gate: 0, stack: 0 }; let over = 0;
const read = (): Input => { const k = (...c: string[]) => c.some((x) => keys.has(x)), s = 0.0021 * settings.look * (1 - (game.weapon.spec.zoom > 40 ? 0.78 : 0.4) * game.player.aim), i = { ...idle(), mx: +k('KeyD', 'ArrowRight') - +k('KeyA', 'ArrowLeft'), mz: +k('KeyW', 'ArrowUp') - +k('KeyS', 'ArrowDown'), yaw: mouse.x * s, pitch: mouse.y * s * (settings.invert ? -1 : 1), jump: k('Space'), crouch: k('KeyC', 'ControlLeft'), sprint: k('ShiftLeft'), fire: mouse.fire, aim: mouse.aim, reload: k('KeyR'), use: k('KeyE'), lamp: flick || k('KeyF'), swap: pick }; mouse.x = mouse.y = pick = 0; flick = false; return i; };

const material = (b: Box | null, x: number, z: number) => !b ? (inPan(x, z) ? 'water' : z > 47 && MISSION === 1 ? 'sand' : 'stone') : b.skin === 'salt' ? 'salt' : ['iron', 'container', 'rust', 'barrel', 'pump', 'panel', 'tower', 'gate', 'fence', 'grate', 'rail', 'radio', 'dish'].includes(b.skin) ? 'metal' : ['planks', 'crate', 'milcrate', 'oldcrate'].includes(b.skin) ? 'wood' : 'stone';
const V = (a: readonly number[]) => ({ x: a[0], y: a[1], z: a[2] }), side = new THREE.Vector3(), gunAt = new THREE.Vector3();
/** Where the muzzle of the hands' own scene is in the world. */
const muzzle = () => { const k = Math.tan(camera.fov * Math.PI / 360) / Math.tan(hands.camera.fov * Math.PI / 360); return gunAt.set(hands.muzzle.x * k, hands.muzzle.y * k, hands.muzzle.z).applyMatrix4(camera.matrixWorld); };
const whereIs = (id: string) => { const g = game.squad.guards.find((q) => q.id === id); return g ? { x: g.x, y: g.y + 1.6, z: g.z } : null; };
/** Another guard in the fight, near enough to have seen it. */
const mateOf = (id: string) => { const d = whereIs(id); return (d && game.squad.guards.find((q) => q.id !== id && q.mood === 'fight' && Math.hypot(q.x - d.x, q.z - d.z) < 22)?.id) ?? null; };
function tell(e: Event) {
  ui.tell(e); sound.tell(e, camera.position, surfaceAt, whereIs, mateOf); if (e.t === 'lightOut' && MISSION < 3) world.lightOn = false; if ((e.t === 'lightOut' && MISSION === 3) || e.t === 'blackout') { world.powered = false; sound.hum = false; } if (e.t === 'glass') world.panes.smash(e.i, e.dx, e.dz); if (e.t === 'power') world.powered = true; if (e.t === 'stop') sound.hum = false; if (e.t === 'pickup') fx.ammo(game.taken); if (e.t === 'won') over = ending.reduce((s, l) => s + (SPOKEN[slug(l[1])] ?? l[2]) + 0.4, 2.2); if (e.t === 'hurt') wounder = { x: e.x, z: e.z }; if (e.t === 'fallen') die();
  if (e.t === 'shot') { hands.shot(e.gun); const m = muzzle(); fx.flash(m); fx.tracer(m, V(e.to)); side.set(1, 0, 0).applyQuaternion(camera.quaternion); fx.casing(m.clone().addScaledVector(side, 0.03).add(new THREE.Vector3(0, 0, 0.25).applyQuaternion(camera.quaternion)), side, floorAt(game.player.x, game.player.y + 0.1, game.player.z, 0.2)); const k = material(e.box, e.to[0], e.to[2]); if (e.hit === 'guard') fx.impact(V(e.to), V(e.normal), 'stone', false); else if (e.hit !== 'air') { fx.impact(V(e.to), V(e.normal), k, k !== 'water' && k !== 'salt'); sound.impact(k, V(e.to)); } shake = 1; }
  if (e.t === 'guardShot') { soldiers.shot(e.id); const m = soldiers.muzzle(e.id, new THREE.Vector3()) ?? V(e.from); fx.flash(m, 9); fx.puff(m.x, m.y, m.z, { x: 0, y: 0, z: 0 }, { life: 0.05, size: 0.5, c: [1, 0.8, 0.45, 1] }); fx.tracer(m, V(e.to), 0xffc27a); if (!e.hit && (e.normal[0] || e.normal[1] || e.normal[2])) { fx.impact(V(e.to), V(e.normal), 'stone'); if (Math.hypot(e.to[0] - game.player.x, e.to[2] - game.player.z) < 9) sound.impact('stone', V(e.to)); } }
  if (e.t === 'rack' && e.gun === 'longshore') hands.rack(); if (e.t === 'taken') fx.loot(game.looted);
  if (e.t === 'guardHit') marker(e.dead, e.head);
  if (e.t === 'hurt') pain(e.x, e.z);
  if (e.t === 'move' && e.kind === 'land') hands.landed(e.power);
}
const hit = $('#hit'), wound = $('#wound'), arcs = $('#arcs');
function marker(dead: boolean, head: boolean) { hit.className = ''; void hit.offsetWidth; hit.className = `on${dead ? ' dead' : ''}${head ? ' head' : ''}`; }
/** A wedge around the crosshair that points at whoever fired. */
function pain(x: number, z: number) { shake = Math.max(shake, 2.2); const p = game.player, i = document.createElement('i'); i.style.rotate = `${p.yaw - Math.atan2(-(x - p.x), -(z - p.z))}rad`; arcs.append(i); setTimeout(() => i.remove(), 1100); while (arcs.childElementCount > 5) arcs.firstElementChild!.remove(); }
const lids = $('#lids'), said = { n: 0 }; let wounder = { x: 0, z: 0 }, dying: { t: number; from: number; yaw: number; pitch: number; side: number; called: boolean } | null = null, pose: Pose | null = null;
/** She has been shot down: everything that follows is seen from the ground. */
function die() {
  const p = game.player, side = Math.random() < 0.5 ? -1 : 1; dying = { t: 0, from: p.h - 0.14, yaw: p.yaw, pitch: p.pitch, side, called: false }; over = FALL; document.body.dataset.dying = '1'; const at = Math.atan2(-(wounder.x - p.x), -(wounder.z - p.z)), d = Math.hypot(wounder.x - p.x, wounder.z - p.z); $('#cause').textContent = `Shot by a guard from ${Math.max(1, Math.round(d))} metres.`;
  const f = floorAt(p.x, p.y + 0.1, p.z, 0.2), out = ray(p.x, p.y + 0.3, p.z, -Math.sin(at), 0, -Math.cos(at), 1.3).d < 1.2 ? 0.45 : 0.95; fx.letGo(game.weapon.now, camera.position.clone().add(new THREE.Vector3(-Math.sin(p.yaw) * 0.35, -0.35, -Math.cos(p.yaw) * 0.35)), new THREE.Vector3(p.x - Math.sin(at + side * 0.22) * out, f + 0.04, p.z - Math.cos(at + side * 0.22) * out));
}
/** Moves the camera, the lids and the picture for this instant of the fall. */
function falling(dt: number) {
  if (!dying) { if (pose) { pose = null; canvas.style.filter = ''; lids.style.setProperty('--shut', '0'); hands.gone = 0; } return; }
  dying.t += dt; const q = pose = fallPose(dying.t, dying.from, dying.side), p = game.player, to = Math.atan2(-(wounder.x - p.x), -(wounder.z - p.z)), turn = Math.atan2(Math.sin(to - dying.yaw), Math.cos(to - dying.yaw)); camera.position.y = p.y + q.height; camera.rotation.set(dying.pitch * (1 - q.turn) + q.pitch + 0.05 * q.turn, dying.yaw + turn * q.turn, q.roll, 'YXZ'); hands.gone = q.hands; canvas.style.filter = `grayscale(${q.grey.toFixed(2)}) brightness(${(1 - q.grey * 0.35).toFixed(2)}) blur(${(q.blur * 7).toFixed(1)}px)`; lids.style.setProperty('--shut', q.lids.toFixed(3));
  if (!dying.called && dying.t > 2) { dying.called = true; const l = silence[said.n++ % silence.length]; sound.call(slug(l[1])); ui.tell({ t: 'radio', line: l }); }
}
/** Up again, or a new game. */
const rise = () => { dying = null; falling(0); fx.pickUp(); delete document.body.dataset.dying; };
/** Seconds into the landing, or -1 when it is not playing. */
let intro = -1; const introCard = $('#intro'), here = new THREE.Vector3();
function arrive(dt: number) {
  const p = game.player; intro += dt; here.set(p.x, p.y, p.z); const q = landing(intro, here, p.h - 0.14); mara.place(p.x, p.y, p.z, 0); mara.group.visible = q.in < 0.72; mara.update(dt); camera.position.copy(q.p); camera.lookAt(q.look); if (Math.abs(camera.fov - q.fov) > 0.01) { camera.fov = q.fov; camera.updateProjectionMatrix(); } introCard.hidden = intro > 5.4; $('#hud').style.opacity = '0'; if (intro >= LAND) land(); camera.updateMatrixWorld();
}
/** The landing is over, or somebody would rather play. */
const land = () => { intro = -1; mara.hide(); introCard.hidden = true; $('#hud').style.opacity = ''; };
let bagOpen = false, bot: import('./sim/bot.ts').Bot | null = null, shake = 0, prev = { x: 0, y: 0, z: 0 }; const mark = () => { const p = game.player; prev = { x: p.x, y: eye(p), z: p.z }; }; mark(); const v = new THREE.Vector3(), ahead = new THREE.Vector3(0, 0, -1), spot = new THREE.Vector3(), cross = $('#cross'), scope = $('#scope'), ammo = $('#ammo');
function draw(dt: number, a = 1) {
  if (intro < 0) mara.hide();
  const p = game.player; for (const e of game.take()) tell(e); world.ferry.visible = MISSION === 2 && game.stage > 4;
  v.set(prev.x + (p.x - prev.x) * a, prev.y + (eye(p) - prev.y) * a, prev.z + (p.z - prev.z) * a); shake *= Math.exp(-dt * 14); camera.position.copy(v); camera.rotation.set(p.pitch + shake * 0.004, p.yaw, (Math.random() - 0.5) * shake * 0.004, 'YXZ'); const fov = FOV - game.weapon.spec.zoom * p.aim + (p.sprinting ? 4 : 0) + (p.slide > 0 ? 4 : 0); if (Math.abs(fov - camera.fov) > 0.02) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 14); camera.updateProjectionMatrix(); } falling(dt); camera.updateMatrixWorld();
  soldiers.update(game, dt, v, ahead.set(0, 0, -1).applyQuaternion(camera.quaternion)); const open = world.sky.at(p.x, eye(p), p.z); if (cut) { sight.jump(open); cut = false; } renderer.toneMappingExposure = sight.look(open, dt); hands.light(open, ray(p.x, eye(p), p.z, SUN.x, SUN.y, SUN.z, 60).d < Infinity ? 0.06 : 1, dt); hands.update(game, Math.max(dt, 1e-3)); threat.update(game, v, game.has('blackout')); fx.update(dt, renderer.domElement.height / Math.tan(camera.fov * Math.PI / 360) / 2, (at) => sound.casing(at)); sound.update(dt, v, p.yaw, p.hp, game.squad.fighting, ray(p.x, eye(p), p.z, 0, 1, 0, 9).d < 9); world.torch = game.lamp; world.taken = game.has('lamp'); if (world.update(dt, v, tick++, ahead)) renderer.shadowMap.needsUpdate = true;
  for (const id of ['backdoor', 'gate', 'stack']) { const want = isGone(id) ? 1 : 0; if (doors[id] !== want) { doors[id] = want ? Math.min(1, doors[id] + dt * (id === 'gate' ? 0.35 : id === 'stack' ? 0.22 : 1.4)) : 0; } world.setDoor(id, doors[id]); }
  const o = game.aim; if (o) { spot.set(o.x, o.y, o.z).applyMatrix4(camera.matrixWorldInverse); const front = spot.z < 0, far = Math.hypot(o.x - p.x, o.z - p.z); spot.applyMatrix4(camera.projectionMatrix); ui.update(game, { x: spot.x / 2 + 0.5, y: 0.5 - spot.y / 2, front, far }); } else ui.update(game, null);
  renderer.info.reset(); renderer.clear(); paint(); renderer.clearDepth(); renderer.render(hands.scene, hands.camera);
  wound.style.opacity = String(Math.min(1, (1 - p.hp / 100) * 1.15)); const w = game.weapon, gap = Math.round(spread(w, p) / Math.tan(camera.fov * Math.PI / 360) * innerHeight / 2) + 3; cross.style.setProperty('--gap', `${gap}px`); cross.style.opacity = p.aim > 0.5 || w.reload > 0 || w.swap > 0 || p.sprinting ? '0' : '1'; const text = `${w.mag}/${w.reserve}`; ui.arms(game, keys.has('Tab') || bagOpen); scope.hidden = !hands.scoped;  if (ammo.dataset.v !== text) { ammo.dataset.v = text; ammo.innerHTML = `<b>${w.mag}</b> ${w.reserve}`; ammo.classList.toggle('low', w.mag < w.spec.mag * 0.35); }
}
/** Behind the title: the lighthouse from the pans, drifting slowly. */
function title(t: number, dt: number) { const [turn, tilt, side] = look.title; v.set(START.x + 0.3 + Math.sin(t * 0.09) * 0.16, 1.3, START.z + 2.7); camera.position.copy(v); camera.rotation.set(tilt, turn + Math.sin(t * 0.07) * 0.012, 0, 'YXZ'); if (camera.fov !== 44) { camera.fov = 44; camera.updateProjectionMatrix(); } mara.place(START.x + side, 0, START.z - 0.3, 0.3); mara.update(dt); scene(dt); }
/** The world from wherever the camera is, without hands: title, landing and end. */
function scene(dt: number) { renderer.toneMappingExposure = 1; v.copy(camera.position); camera.updateMatrixWorld(); soldiers.update(game, dt, v, ahead.set(0, 0, -1).applyQuaternion(camera.quaternion)); fx.update(dt, renderer.domElement.height / Math.tan(camera.fov * Math.PI / 360) / 2); if (world.update(dt, v, tick++)) renderer.shadowMap.needsUpdate = true; renderer.info.reset(); renderer.clear(); paint(); }
let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame); const before = last, dt = Math.min(0.1, (now - last) / 1000); last = now; if (manual) return;
  if (playing && intro < 0) { left += dt * (pose?.pace ?? 1); let i = left >= 1 / 60 ? read() : idle(); /* a frame without a step must not swallow a key or the mouse */ while (left >= 1 / 60) { mark(); game.step(i); i = { ...i, yaw: 0, pitch: 0, swap: 0 }; left -= 1 / 60; } }
  if (over && playing && (over -= dt) <= 0) { over = 0; if (game.won) ui.end(game); else ui.show('down'); document.exitPointerLock(); }
  if (ui.screen === 'title' || ui.screen === 'end') title(now / 1000, dt); else if (intro >= 0) { arrive(playing ? dt : 0); if (intro >= 0) scene(dt); } else draw(dt, playing ? left * 60 : 1);
  if (quality.frame((now - before) / 1000)) fit();
}
await world.build(renderer, load); await Promise.all([hands.build(load, world.env), soldiers.build(load), fx.build(load), fx.arms(load), fx.spares(load), mara.build(load)]); ui.bag(hands.portraits(renderer)); world.scene.add(threat.group, fx.group, soldiers.group, mara.group); soldiers.update(game, 0, new THREE.Vector3(0, 0, 0), ahead); world.shade(); volume = new Volume(world.sky.map, world.sky.open); fit(); await renderer.compileAsync(world.scene, camera); await renderer.compileAsync(hands.scene, hands.camera); document.body.classList.add('ready'); requestAnimationFrame(frame);
lit(); Object.assign(window, { __night: {
  manual: (on: boolean) => { manual = on; }, place: (x: number, z: number, yaw = 0, pitch = 0, y = 0) => { cut = true; Object.assign(game.player, newPlayer({ x, z, yaw }), { pitch, y }); mark(); draw(0.016); }, draw,
  run: (n: number, i: Partial<Input> = {}) => { for (let k = 0; k < n; k++) { mark(); game.step({ ...idle(), ...i }); draw(1 / 60); } }, game: () => game, hands, HOLD, air: (on: boolean) => { settings.air = on; }, bag: (on: boolean) => { bagOpen = on; }, level: () => sound.level(), hush: () => sound.quiet(), show: () => { ui.show('game'); }, over: () => { over = 0.1; }, fresh, dying: () => dying?.t ?? -1, world, renderer, soldiers, fx, res: (q: number) => { quality.value = q; fit(); }, intro: (t?: number) => { if (t !== undefined) { intro = t; arrive(0.016); scene(0.016); } return intro; },
  /** Lets the test bot play n steps, or until something of this kind happens. */
  /** Sends the bot up the stairs, once. */
  climb: () => { const c = game.objective?.climb; if (c && bot && !bot.trail.length) bot.trail = c.map(([x, z]) => ({ x, z })); },
  bot: async (n: number, x: number, z: number, until = '', use = false, every = 1) => { const { Bot, GOOD } = await import('./sim/bot.ts'); bot ??= new Bot(GOOD); bot.go(x, z); bot.use = use; for (let k = 0; k < n; k++) { mark(); const i = bot.input(game), o = game.objective; if (i.use && o) i.yaw = -Math.max(-0.1, Math.min(0.1, Math.atan2(Math.sin(Math.atan2(-(o.at.x - game.player.x), -(o.at.z - game.player.z)) - game.player.yaw), Math.cos(Math.atan2(-(o.at.x - game.player.x), -(o.at.z - game.player.z)) - game.player.yaw)))); game.step(i); const hit = until && game.events.some((e) => e.t === until); if (hit || k % every === every - 1) draw(every / 60); if (hit) return true; } return false; },
  state: () => { const p = game.player; return { x: p.x, y: p.y, z: p.z, yaw: p.yaw, h: p.h, aim: p.aim, hp: p.hp, moods: game.squad.guards.map((g) => g.mood), screen: ui.screen, played: { ...sound.played }, stage: game.stage, won: game.won, time: game.time, mag: game.weapon.mag, reserve: game.weapon.reserve, gun: game.weapon.now, owned: game.weapon.owned, playing, quality: quality.value, exposure: renderer.toneMappingExposure, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
} });
