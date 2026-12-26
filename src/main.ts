import * as THREE from 'three';
import '@fontsource/barlow-condensed/500.css'; import '@fontsource/barlow-condensed/700.css'; import '@fontsource/barlow/400.css'; import '@fontsource/barlow/500.css';
import './style.css';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { World } from './render/world.ts';
import { eye, idle, newPlayer, walk, type Input } from './sim/player.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!, menu = document.querySelector<HTMLElement>('#menu')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 900), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), load = (n: string) => loader.loadAsync(`assets/${n}.glb`), world = new World();
let quality = 1; const fit = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * quality); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', fit);

let player = newPlayer(), manual = false, playing = false, tick = 0, left = 0; const keys = new Set<string>(), mouse = { x: 0, y: 0, fire: false, aim: false };
addEventListener('keydown', (e) => { if (playing && ['Space', 'Tab', 'ControlLeft', 'KeyS', 'KeyD', 'KeyW'].includes(e.code)) e.preventDefault(); if (!e.repeat) keys.add(e.code); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { mouse.x += e.movementX; mouse.y += e.movementY; } });
const play = async () => { try { await canvas.requestPointerLock(); } catch { /* the browser asks for a pause between locks */ } };
menu.addEventListener('click', play); document.addEventListener('pointerlockchange', () => { playing = document.pointerLockElement === canvas; menu.hidden = playing; if (!playing) keys.clear(); });
const read = (): Input => { const k = (...c: string[]) => c.some((x) => keys.has(x)), s = 0.0021, i = { ...idle(), mx: +k('KeyD', 'ArrowRight') - +k('KeyA', 'ArrowLeft'), mz: +k('KeyW', 'ArrowUp') - +k('KeyS', 'ArrowDown'), yaw: mouse.x * s, pitch: mouse.y * s, jump: k('Space'), crouch: k('KeyC', 'ControlLeft'), sprint: k('ShiftLeft') }; mouse.x = mouse.y = 0; return i; };

const step = (i: Input) => walk(player, i, 1 / 60, () => {}), v = new THREE.Vector3(); let prev = { x: player.x, y: eye(player), z: player.z };
function draw(dt: number, a = 1) { v.set(prev.x + (player.x - prev.x) * a, prev.y + (eye(player) - prev.y) * a, prev.z + (player.z - prev.z) * a); camera.position.copy(v); camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ'); if (world.update(dt, v, tick++)) renderer.shadowMap.needsUpdate = true; renderer.render(world.scene, camera); }
let last = performance.now(), slow = 0; const times: number[] = [];
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000); last = now; times.push(dt); if (times.length > 90) times.shift(); if (manual) return;
  if (playing) { left += dt; let i = read(); while (left >= 1 / 60) { prev = { x: player.x, y: eye(player), z: player.z }; step(i); i = { ...i, yaw: 0, pitch: 0 }; left -= 1 / 60; } }
  draw(dt, left * 60);
  if (++slow > 90) { slow = 0; const m = [...times].sort((x, y) => x - y)[45], q = m > 0.0185 ? Math.max(0.55, quality - 0.1) : quality; if (q !== quality) { quality = q; fit(); } }
}
await world.build(renderer, load); fit(); await renderer.compileAsync(world.scene, camera); document.body.classList.add('ready'); requestAnimationFrame(frame);
Object.assign(window, { __night: { manual: (on: boolean) => { manual = on; }, place: (x: number, z: number, yaw = 0, pitch = 0, y = 0) => { Object.assign(player, newPlayer({ x, z, yaw }), { pitch, y }); prev = { x, y: eye(player), z }; draw(0.016); }, state: () => ({ x: player.x, y: player.y, z: player.z, yaw: player.yaw, h: player.h, playing, quality, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }), draw } });
