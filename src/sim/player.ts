/** How Mara moves: walk, sprint, crouch, slide, jump. */
import { inPan, START } from './map.ts';
import { free, ground, move, type Body } from './space.ts';
export interface Input { mx: number; mz: number; yaw: number; pitch: number; jump: boolean; crouch: boolean; sprint: boolean; fire: boolean; aim: boolean; reload: boolean; use: boolean; /** her lamp, on or off */ lamp: boolean; /** 1 to 4 draws that slot, 10 and -10 the next and the previous. */ swap: number }
export const idle = (): Input => ({ mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, crouch: false, sprint: false, fire: false, aim: false, reload: false, use: false, lamp: false, swap: 0 });
export const RADIUS = 0.34, TALL = 1.78, LOW = 1.1, WALK = 4.1, SPRINT = 6.5, CROUCH = 2.1, AIMING = 2.7;
export interface Player extends Body { /** How much the gun in hand slows her down. */ load: number; yaw: number; pitch: number; vx: number; vz: number; h: number; sprinting: boolean; slide: number; stride: number; air: number; hp: number; hurtAt: number; aim: number }
export const newPlayer = (at: { x: number; z: number; yaw: number } = START): Player => ({ x: at.x, y: ground(at.x, at.z), z: at.z, vy: 0, load: 1, ground: true, yaw: at.yaw, pitch: 0, vx: 0, vz: 0, h: TALL, sprinting: false, slide: 0, stride: 0, air: 0, hp: 100, hurtAt: -99, aim: 0 });
export const eye = (p: Player) => p.y + p.h - 0.14;
export type Step = { kind: 'step' | 'land' | 'jump' | 'slide'; power: number; surface: 'sand' | 'stone' | 'water' };
export const surfaceAt = (x: number, y: number, z: number): Step['surface'] => y < 0.05 && inPan(x, z) ? 'water' : y < 0.05 && z > 47 ? 'sand' : 'stone';

export function walk(p: Player, i: Input, dt: number, say: (s: Step) => void) {
  p.yaw -= i.yaw; p.pitch = Math.max(-1.45, Math.min(1.45, p.pitch - i.pitch));
  const n = Math.hypot(i.mx, i.mz), mx = n > 1 ? i.mx / n : i.mx, mz = n > 1 ? i.mz / n : i.mz, s = Math.sin(p.yaw), c = Math.cos(p.yaw), surface = surfaceAt(p.x, p.y, p.z);
  const wasSprint = p.sprinting; p.sprinting = i.sprint && i.mz > 0.3 && !i.crouch && !i.aim && !i.fire && p.h > TALL - 0.2;
  if (i.crouch && wasSprint && p.ground && p.slide <= 0 && surface !== 'water') { p.slide = 0.75; const k = 8.4 / (Math.hypot(p.vx, p.vz) || 1); p.vx *= k; p.vz *= k; say({ kind: 'slide', power: 1, surface }); }
  if (!i.crouch) p.slide = 0;
  const want = i.crouch ? LOW : TALL; if (want < p.h) p.h = Math.max(want, p.h - dt * 5); else if (want > p.h) { const h = Math.min(want, p.h + dt * 5); if (free(p.x, p.y + 0.01, p.z, RADIUS, h)) p.h = h; }
  if (p.slide > 0) { p.slide -= dt; const k = Math.exp(-1.5 * dt); p.vx *= k; p.vz *= k; }
  else {
    const top = (p.h < TALL - 0.25 ? CROUCH : i.aim ? AIMING : p.sprinting ? SPRINT : WALK) * (surface === 'water' ? 0.78 : 1) * p.load, k = 1 - Math.exp(-(p.ground ? 12 : 2.4) * dt);
    p.vx += ((c * mx - s * mz) * top - p.vx) * k; p.vz += ((-s * mx - c * mz) * top - p.vz) * k;
  }
  p.air = p.ground ? 0 : p.air + dt;
  if (i.jump && p.air < 0.09 && p.vy <= 0 && p.h > TALL - 0.35) { p.vy = 5.3; p.ground = false; p.air = 1; say({ kind: 'jump', power: 0.6, surface }); }
  const x = p.x, z = p.z, hit = move(p, p.vx * dt, p.vz * dt, dt, RADIUS, p.h);
  const v = Math.hypot(p.x - x, p.z - z) / dt; if (v < Math.hypot(p.vx, p.vz) * 0.98) { p.vx = (p.x - x) / dt; p.vz = (p.z - z) / dt; }
  if (hit > 2.2) say({ kind: 'land', power: Math.min(1, hit / 9), surface });
  if (p.ground && p.slide <= 0 && v > 0.6) { p.stride += v * dt; const len = p.sprinting ? 2.3 : p.h < TALL - 0.25 ? 1.5 : 1.75; if (p.stride > len) { p.stride -= len; say({ kind: 'step', power: p.sprinting ? 1 : p.h < TALL - 0.25 ? 0.25 : 0.55, surface }); } }
}
