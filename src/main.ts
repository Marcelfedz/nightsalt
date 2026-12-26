import * as THREE from 'three';
import '@fontsource/barlow-condensed/500.css'; import '@fontsource/barlow-condensed/700.css'; import '@fontsource/barlow/400.css'; import '@fontsource/barlow/500.css';
import './style.css';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Fx } from './render/fx.ts';
import { Hands } from './render/gun.ts';
import { World } from './render/world.ts';
import { Game, type Event } from './sim/game.ts';
import { inPan, type Box } from './sim/map.ts';
import { eye, idle, newPlayer, type Input } from './sim/player.ts';
import { floorAt } from './sim/space.ts';
import { spread } from './sim/weapon.ts';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!, canvas = $<HTMLCanvasElement>('#view'), menu = $('#menu'), hud = $('#hud');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.info.autoReset = false;
const FOV = 72, camera = new THREE.PerspectiveCamera(FOV, 1, 0.08, 900), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), load = (n: string) => loader.loadAsync(`assets/${n}.glb`), world = new World(), hands = new Hands(), fx = new Fx();
let quality = 1; const fit = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * quality); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = hands.camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); hands.camera.updateProjectionMatrix(); }; addEventListener('resize', fit);

let game = new Game(), manual = false, playing = false, tick = 0, left = 0; const keys = new Set<string>(), mouse = { x: 0, y: 0, fire: false, aim: false };
addEventListener('keydown', (e) => { if (playing && !e.metaKey) e.preventDefault(); if (!e.repeat) keys.add(e.code); }); addEventListener('keyup', (e) => keys.delete(e.code));
const release = () => { keys.clear(); mouse.fire = mouse.aim = false; }; addEventListener('blur', release); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => { if (playing) { mouse.x += e.movementX; mouse.y += e.movementY; } }); addEventListener('mousedown', (e) => { if (!playing) return; if (e.button === 0) mouse.fire = true; if (e.button === 2) mouse.aim = true; }); addEventListener('mouseup', (e) => { if (e.button === 0) mouse.fire = false; if (e.button === 2) mouse.aim = false; });
const play = async () => { try { await canvas.requestPointerLock(); } catch { /* the browser asks for a pause between locks */ } };
menu.addEventListener('click', play); document.addEventListener('pointerlockchange', () => { playing = document.pointerLockElement === canvas; menu.hidden = playing; hud.hidden = !playing; if (!playing) release(); });
const read = (): Input => { const k = (...c: string[]) => c.some((x) => keys.has(x)), s = 0.0021 * (1 - 0.4 * game.player.aim), i = { ...idle(), mx: +k('KeyD', 'ArrowRight') - +k('KeyA', 'ArrowLeft'), mz: +k('KeyW', 'ArrowUp') - +k('KeyS', 'ArrowDown'), yaw: mouse.x * s, pitch: mouse.y * s, jump: k('Space'), crouch: k('KeyC', 'ControlLeft'), sprint: k('ShiftLeft'), fire: mouse.fire, aim: mouse.aim, reload: k('KeyR'), use: k('KeyE') }; mouse.x = mouse.y = 0; return i; };

const material = (b: Box | null, x: number, z: number) => !b ? (inPan(x, z) ? 'water' : z > 47 ? 'sand' : 'stone') : b.skin === 'salt' ? 'salt' : ['iron', 'container', 'rust', 'barrel', 'pump', 'panel', 'tower', 'gate', 'fence'].includes(b.skin) ? 'metal' : ['planks', 'crate', 'milcrate', 'oldcrate'].includes(b.skin) ? 'wood' : 'stone';
const V = (a: readonly number[]) => ({ x: a[0], y: a[1], z: a[2] }), side = new THREE.Vector3(), gunAt = new THREE.Vector3();
/** Where the muzzle of the hands' own scene is in the world. */
const muzzle = () => { const k = Math.tan(camera.fov * Math.PI / 360) / Math.tan(hands.camera.fov * Math.PI / 360); return gunAt.set(hands.muzzle.x * k, hands.muzzle.y * k, hands.muzzle.z).applyMatrix4(camera.matrixWorld); };
function tell(e: Event) {
  if (e.t === 'shot') { hands.shot(); const m = muzzle(); fx.flash(m); fx.tracer(m, V(e.to)); side.set(1, 0, 0).applyQuaternion(camera.quaternion); fx.casing(m.clone().addScaledVector(side, 0.03).add(new THREE.Vector3(0, 0, 0.25).applyQuaternion(camera.quaternion)), side, floorAt(game.player.x, game.player.y + 0.1, game.player.z, 0.2)); const k = material(e.box, e.to[0], e.to[2]); if (e.hit !== 'air') fx.impact(V(e.to), V(e.normal), k, k !== 'water' && k !== 'salt'); shake = 1; }
  if (e.t === 'move' && e.kind === 'land') hands.landed(e.power);
}
let shake = 0, prev = { x: 0, y: 0, z: 0 }; const mark = () => { const p = game.player; prev = { x: p.x, y: eye(p), z: p.z }; }; mark(); const v = new THREE.Vector3(), cross = $('#cross'), ammo = $('#ammo');
function draw(dt: number, a = 1) {
  const p = game.player; for (const e of game.take()) tell(e);
  v.set(prev.x + (p.x - prev.x) * a, prev.y + (eye(p) - prev.y) * a, prev.z + (p.z - prev.z) * a); shake *= Math.exp(-dt * 14); camera.position.copy(v); camera.rotation.set(p.pitch + shake * 0.004, p.yaw, (Math.random() - 0.5) * shake * 0.004, 'YXZ'); const fov = FOV - 20 * p.aim + (p.sprinting ? 4 : 0) + (p.slide > 0 ? 4 : 0); if (Math.abs(fov - camera.fov) > 0.02) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 14); camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
  hands.update(game, Math.max(dt, 1e-3)); fx.update(dt, renderer.domElement.height / Math.tan(camera.fov * Math.PI / 360) / 2); if (world.update(dt, v, tick++)) renderer.shadowMap.needsUpdate = true;
  renderer.info.reset(); renderer.clear(); renderer.render(world.scene, camera); renderer.clearDepth(); renderer.render(hands.scene, hands.camera);
  const w = game.weapon, gap = Math.round(spread(w, p) / Math.tan(camera.fov * Math.PI / 360) * innerHeight / 2) + 3; cross.style.setProperty('--gap', `${gap}px`); cross.style.opacity = p.aim > 0.5 || w.reload > 0 || p.sprinting ? '0' : '1'; const text = `${w.mag}/${w.reserve}`; if (ammo.dataset.v !== text) { ammo.dataset.v = text; ammo.innerHTML = `<b>${w.mag}</b> ${w.reserve}`; ammo.classList.toggle('low', w.mag < 4); }
}
let last = performance.now(), slow = 0; const times: number[] = [];
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000); last = now; times.push(dt); if (times.length > 90) times.shift(); if (manual) return;
  if (playing) { left += dt; let i = read(); while (left >= 1 / 60) { mark(); game.step(i); i = { ...i, yaw: 0, pitch: 0 }; left -= 1 / 60; } }
  draw(dt, playing ? left * 60 : 1);
  if (++slow > 90) { slow = 0; const m = [...times].sort((x, y) => x - y)[45], q = m > 0.0185 ? Math.max(0.55, quality - 0.1) : quality; if (q !== quality) { quality = q; fit(); } }
}
await world.build(renderer, load); await hands.build(load, world.env); world.scene.add(fx.group); fit(); await renderer.compileAsync(world.scene, camera); await renderer.compileAsync(hands.scene, hands.camera); document.body.classList.add('ready'); requestAnimationFrame(frame);
Object.assign(window, { __night: {
  manual: (on: boolean) => { manual = on; }, place: (x: number, z: number, yaw = 0, pitch = 0, y = 0) => { Object.assign(game.player, newPlayer({ x, z, yaw }), { pitch, y }); mark(); draw(0.016); }, draw,
  run: (n: number, i: Partial<Input> = {}) => { for (let k = 0; k < n; k++) { mark(); game.step({ ...idle(), ...i }); draw(1 / 60); } }, game: () => game,
  state: () => { const p = game.player; return { x: p.x, y: p.y, z: p.z, yaw: p.yaw, h: p.h, aim: p.aim, mag: game.weapon.mag, reserve: game.weapon.reserve, playing, quality, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
} });
