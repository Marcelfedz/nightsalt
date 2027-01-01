/** What a level is made of, and the small vocabulary to write one. Everything is upright boxes in metres; y is up. */
import { furnisher, type Door } from './rooms.ts';
export type Skin = 'concrete' | 'plaster' | 'iron' | 'planks' | 'rust' | 'stone' | 'container' | 'salt' | 'fence' | 'crate' | 'milcrate' | 'oldcrate' | 'barrel' | 'barrier' | 'pump' | 'panel' | 'tower' | 'gate' | 'none' | 'white' | 'ochre' | 'slate' | 'car' | 'bench' | 'tyre' | 'utility' | 'tiles' | 'terrace' | 'grate' | 'rail' | 'turbine' | 'chimney' | 'tank' | 'transformer' | 'radio' | 'dish';
export interface Box { x: number; y: number; z: number; w: number; h: number; d: number; skin: Skin; id?: string; tint?: number; /** the renderer skips it: another model covers it */ ghost?: boolean; /** ground: guards walk on it as on the floor */ land?: boolean; /** only to be seen: nothing stops at it */ soft?: boolean }
export interface Zone { x: number; z: number; w: number; d: number }
export interface GuardSpec { id: string; route: [number, number][]; wave?: string; hp?: number; /** a rifleman up on something this high: he never leaves it, and a red line shows where he aims */ perch?: number }
/** How a level looks and sounds, besides its boxes. */
export interface Look { night: boolean; /** metres above the salt works */ up: number; /** the engine that hums */ hum: { x: number; z: number }; /** how loud the sea is */ sea: number; /** height of the baked shade, in cells, and a spot under the open sky */ tall: number; open: [number, number, number]; /** the title page: camera turn and tilt, and Mara's place */ title: [yaw: number, tilt: number, side: number] }

export interface Lamp { x: number; y: number; z: number; color: number; power: number; range: number; group?: string; /** hangs from a post */ post?: boolean }
export interface Loot { gun: 'warden' | 'longshore'; x: number; y: number; z: number; turn: number }
export type Way = { x: number; z: number; yaw: number };
/** A window. Bullets break it and fly on; bodies stop at it while it is whole; eyes go through. `blind` ones have a wall behind and are only looked at. */
export interface Glass { x: number; y: number; z: number; w: number; h: number; /** the wall runs along */ along: 'x' | 'z'; blind?: number }
export function builder() {
  const glass: Glass[] = [], doors: Door[] = [];
  /** Added to every height: set it to the top of a terrace to build on it. */
  const B = { base: 0 }, boxes: Box[] = [];
  const add = (x: number, z: number, w: number, d: number, h: number, skin: Skin, y = 0, more: Partial<Box> = {}) => { const b: Box = { x, y: y + B.base, z, w, h, d, skin, ...more }; boxes.push(b); return b; };
/** A wall along x or z with holes: each hole is [centre, width, bottom, top]. */
function wall(ax: 'x' | 'z', at: number, from: number, to: number, h: number, skin: Skin, holes: [number, number, number, number][] = [], t = 0.3) {
  const put = (a: number, b: number, y: number, hh: number) => { if (b - a < 0.02 || hh < 0.02) return; if (ax === 'x') add((a + b) / 2, at, b - a, t, hh, skin, y); else add(at, (a + b) / 2, t, b - a, hh, skin, y); };
  let p = from;
  for (const [c, w, lo, hi] of [...holes].sort((a, b) => a[0] - b[0])) { if (lo < 0.4 && w < 3.7) doors.push(ax === 'x' ? { x: c, z: at, w, along: ax } : { x: at, z: c, w, along: ax }); if (lo > 0.4) glass.push(ax === 'x' ? { x: c, y: lo + B.base, z: at, w, h: hi - lo, along: ax } : { x: at, y: lo + B.base, z: c, w, h: hi - lo, along: ax }); put(p, c - w / 2, 0, h); put(c - w / 2, c + w / 2, 0, lo); put(c - w / 2, c + w / 2, hi, h - hi); p = c + w / 2; }
  put(p, to, 0, h);
}
/** Gabled roofs, windows and doors that are only looked at. `lit` windows have somebody's lamp behind them. */
const roofs: { x: number; z: number; w: number; d: number; y: number; rise: number; along: 'x' | 'z'; skin: Skin }[] = [];
const panes: { x: number; y: number; z: number; w: number; h: number; face: 'n' | 's' | 'e' | 'w'; lit: boolean; door?: boolean }[] = [];
type Holes = Partial<Record<'n' | 's' | 'e' | 'w', [number, number, number, number][]>>;
/** Four walls, a ceiling and a gabled roof. Holes are [centre, width, bottom, top] along each wall; a house without holes is solid. */
function house(x0: number, z0: number, x1: number, z1: number, h: number, skin: Skin, along: 'x' | 'z', rise: number, holes: Holes | null, y = 0) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; if (holes) { wall('x', z0, x0, x1, h, skin, holes.n); wall('x', z1, x0, x1, h, skin, holes.s); wall('z', x0, z0, z1, h, skin, holes.w); wall('z', x1, z0, z1, h, skin, holes.e); add(x, z, w + 0.3, d + 0.3, 0.16, 'planks', h); } else add(x, z, w, d, h, skin, y); roofs.push({ x, z, w: w + (holes ? 0.3 : 0), d: d + (holes ? 0.3 : 0), y: y + B.base + h + (holes ? 0.16 : 0), rise, along, skin });
}
/** Windows along one side of a solid house, on each floor. */
function windows(face: 'n' | 's' | 'e' | 'w', at: number, from: number, to: number, n: number, floors: number[], lit: number[], y = 0) { let k = 0; for (const f of floors) for (let i = 0; i < n; i++, k++) { const c = from + (to - from) * (i + 0.5) / n, side = face === 'n' || face === 's', out = (face === 's' || face === 'e' ? 1 : -1) * 0.03; glass.push({ x: side ? c : at + out, y: y + B.base + f - 0.625, z: side ? at + out : c, w: 0.95, h: 1.25, along: side ? 'x' : 'z', blind: panes.length }); panes.push(face === 'n' || face === 's' ? { x: c, y: y + B.base + f, z: at, w: 0.95, h: 1.25, face, lit: lit.includes(k) } : { x: at, y: y + B.base + f, z: c, w: 0.95, h: 1.25, face, lit: lit.includes(k) }); } }
const container = (x: number, z: number, along: 'x' | 'z', tint: number, y = 0) => add(x, z, along === 'x' ? 6.1 : 2.44, along === 'x' ? 2.44 : 6.1, 2.6, 'container', y, { tint });
const mound = (x: number, z: number, r: number, h: number) => { add(x, z, r * 1.7, r * 1.7, h * 0.45, 'salt', 0, { ghost: true }); add(x, z, r * 0.95, r * 0.95, h * 0.5, 'salt', h * 0.45, { ghost: true }); mounds.push({ x, z, r, h }); };
const mounds: { x: number; z: number; r: number; h: number }[] = [];
const crate = (x: number, z: number, y = 0) => add(x, z, 1.1, 1.1, 1.1, 'crate', y);
const barrel = (x: number, z: number) => add(x, z, 0.62, 0.62, 0.92, 'barrel');
const barrier = (x: number, z: number, along: 'x' | 'z') => add(x, z, along === 'x' ? 3 : 0.62, along === 'x' ? 0.62 : 3, 1.02, 'barrier');

  const { things, rooms, put, fill } = furnisher(boxes, doors, glass, () => B.base);
  return { B, things, rooms, put, fill, glass, boxes, roofs, panes, mounds, add, wall, house, windows, container, mound, crate, barrel, barrier };
}
