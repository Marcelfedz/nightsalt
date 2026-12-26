/**
 * Mission 1, Low Tide. The whole level is upright boxes: they stop bodies and bullets, and the renderer dresses them.
 * Metres; y is up; the mission runs from the beach (z = 60) towards the gate (z = -70).
 */
export type Skin = 'concrete' | 'plaster' | 'iron' | 'planks' | 'rust' | 'stone' | 'container' | 'salt' | 'fence' | 'crate' | 'milcrate' | 'oldcrate' | 'barrel' | 'barrier' | 'pump' | 'panel' | 'tower' | 'gate' | 'none';
export interface Box { x: number; y: number; z: number; w: number; h: number; d: number; skin: Skin; id?: string; tint?: number; /** the renderer skips it: another model covers it */ ghost?: boolean }
export interface Zone { x: number; z: number; w: number; d: number }
export interface GuardSpec { id: string; route: [number, number][]; wave?: 'light'; hp?: number }

export const BOUNDS = { x0: -31, x1: 31, z0: -76, z1: 61 };
/** The landing: nobody on patrol looks this far, so there is time to listen to the radio. Noise still gives her away. */
export const LANDING = 49.4;
export const START = { x: -3, z: 57, yaw: 0 };
export const boxes: Box[] = [];
export const pans: Zone[] = [];
export const lamps: { x: number; y: number; z: number; color: number; power: number; range: number; group?: 'house' }[] = [];

const add = (x: number, z: number, w: number, d: number, h: number, skin: Skin, y = 0, more: Partial<Box> = {}) => { const b: Box = { x, y, z, w, h, d, skin, ...more }; boxes.push(b); return b; };
/** A wall along x or z with holes: each hole is [centre, width, bottom, top]. */
function wall(ax: 'x' | 'z', at: number, from: number, to: number, h: number, skin: Skin, holes: [number, number, number, number][] = [], t = 0.3) {
  const put = (a: number, b: number, y: number, hh: number) => { if (b - a < 0.02 || hh < 0.02) return; if (ax === 'x') add((a + b) / 2, at, b - a, t, hh, skin, y); else add(at, (a + b) / 2, t, b - a, hh, skin, y); };
  let p = from;
  for (const [c, w, lo, hi] of [...holes].sort((a, b) => a[0] - b[0])) { put(p, c - w / 2, 0, h); put(c - w / 2, c + w / 2, 0, lo); put(c - w / 2, c + w / 2, hi, h - hi); p = c + w / 2; }
  put(p, to, 0, h);
}
const container = (x: number, z: number, along: 'x' | 'z', tint: number, y = 0) => add(x, z, along === 'x' ? 6.1 : 2.44, along === 'x' ? 2.44 : 6.1, 2.6, 'container', y, { tint });
const mound = (x: number, z: number, r: number, h: number) => { add(x, z, r * 1.7, r * 1.7, h * 0.45, 'salt', 0, { ghost: true }); add(x, z, r * 0.95, r * 0.95, h * 0.5, 'salt', h * 0.45, { ghost: true }); mounds.push({ x, z, r, h }); };
export const mounds: { x: number; z: number; r: number; h: number }[] = [];
const crate = (x: number, z: number, y = 0) => add(x, z, 1.1, 1.1, 1.1, 'crate', y);
const barrel = (x: number, z: number) => add(x, z, 0.62, 0.62, 0.92, 'barrel');
const barrier = (x: number, z: number, along: 'x' | 'z') => add(x, z, along === 'x' ? 3 : 0.62, along === 'x' ? 0.62 : 3, 1.02, 'barrier');

// ---- sea walls all around, low enough to see the water
add(-31.6, -8, 1.2, 138, 1.25, 'stone'); add(31.6, -8, 1.2, 138, 1.25, 'stone');
// ---- the beach: a broken sea wall separates it from the pans
wall('x', 48, -31, 31, 1.5, 'stone', [[-3, 5, 0, 1.5], [21, 3, 0, 1.5]], 0.9);
add(-4.6, 51.2, 1.6, 1.1, 0.9, 'oldcrate'); crate(5, 50.5); add(12, 53, 3.2, 2.4, 1.4, 'stone'); add(-15, 54, 4, 2.6, 1.7, 'stone'); add(24, 56, 3, 3, 1.2, 'stone');

// ---- salt pans: three by three basins between low dikes
for (const x of [-30.4, -10, 10, 30.4]) add(x, 29.5, 1.2, 34.2, 0.3, 'stone');
for (const z of [46.4, 35, 24, 12.6]) for (const x of [-20.2, 0, 20.2]) add(x, z, x === 0 ? 18.8 : 19.2, 1.2, 0.3, 'stone');
for (const x of [-20.2, 0, 20.2]) for (const z of [40.7, 29.5, 18.3]) pans.push({ x, z, w: x === 0 ? 18.8 : 19.2, d: 10 });
mound(-4.5, 41, 2.2, 1.9); mound(3.6, 38.6, 1.7, 1.45); mound(-1, 29.4, 2.4, 2.1); mound(5.6, 27.2, 1.7, 1.5); mound(-6.4, 19.6, 2, 1.7); mound(3.4, 17.8, 2.1, 1.9);
mound(-17, 42, 2.4, 2); mound(-24, 38.6, 2, 1.7); mound(-15.5, 30, 2, 1.8); mound(-23, 28, 2.5, 2.2); mound(-17, 18.4, 2.2, 1.9); mound(16, 40, 2.2, 1.9); mound(24.5, 42, 2, 1.7); mound(15, 19.6, 2, 1.7);
crate(-10, 36.6, 0.3); crate(10, 33, 0.3); add(10, 25.6, 0.9, 1.6, 0.9, 'oldcrate', 0.3); crate(-10, 22, 0.3); barrel(-9.8, 25.4);
// the salt workers' shed, solid, with crates to climb
wall('z', 18, 25.6, 33.4, 2.9, 'planks', [[29.5, 1.7, 0, 2.2]]); wall('z', 26, 25.6, 33.4, 2.9, 'planks', [[31, 1.4, 1, 2]]); wall('x', 25.6, 18, 26, 2.9, 'planks', [[22, 1.7, 0, 2.2]]); wall('x', 33.4, 18, 26, 2.9, 'planks', [[21, 1.4, 1, 2]]);
add(22, 29.5, 8.8, 8.6, 0.16, 'iron', 2.9); add(24.6, 29.6, 1, 2.6, 0.95, 'milcrate'); crate(19.4, 32.4);

// ---- pump house: the only way through to the yard
wall('x', 9, -14, 10, 3.6, 'plaster', [[-2, 1.9, 0, 2.3], [-9, 1.8, 1.05, 2.3], [5, 1.8, 1.05, 2.3]]);
wall('x', -5, -14, 10, 3.6, 'plaster', [[5.5, 1.9, 0, 2.3], [-9, 1.8, 1.05, 2.3]]);
wall('z', -14, -5, 9, 3.6, 'plaster', [[2, 1.6, 1.05, 2.3]]); wall('z', 10, -5, 9, 3.6, 'plaster', [[2, 1.6, 1.05, 2.3]]);
wall('z', 1.5, -5, 9, 3.6, 'plaster', [[1.6, 1.9, 0, 2.3]], 0.24);
add(-2, 2, 24.8, 14.8, 0.22, 'concrete', 3.6);
add(5.5, -5, 1.9, 0.14, 2.3, 'gate', 0, { id: 'backdoor' });
add(-5, 0.4, 2.6, 2.6, 1.5, 'pump'); add(-9.6, 0.4, 2.6, 2.6, 1.5, 'pump'); add(-12.6, 6.6, 1.2, 1.6, 1.1, 'milcrate'); crate(-3, 5.6); barrel(0.7, 7.9); barrel(0.2, -4.1);
add(-6.5, -4.6, 2.2, 0.42, 1.9, 'panel', 0, { id: 'panel' }); add(4.4, 5.6, 2.4, 1, 0.9, 'planks'); add(8.9, -3, 1, 2.4, 1.05, 'milcrate'); crate(8.8, 7.8);
// what closes the sides of the house
wall('x', 6, -31, -14.1, 3, 'fence', [], 0.12); wall('x', 6, 10.1, 31, 3, 'fence', [], 0.12); container(-18, 9.2, 'x', 0x6b7d5a); container(20, 9.4, 'x', 0x8a4a38); barrier(-6, 11, 'x'); barrel(1.2, 10); barrel(1.9, 10.3);

// ---- the yard
container(-7, -12, 'x', 0x3e5f73); container(-7, -14.6, 'x', 0x8a4a38); container(-7, -13.2, 'x', 0x6b7d5a, 2.6); container(-26, -10, 'z', 0x8a7434); barrier(2, -13, 'x'); crate(10.8, -9.4); crate(12, -9.4); crate(11.4, -9.4, 1.1); barrel(4.2, -18.6); barrel(4.9, -18.9);
container(-14, -24, 'z', 0x8a7434); barrier(-6, -23, 'z'); add(-1, -26, 1.4, 2.8, 1.05, 'milcrate'); crate(3.4, -29); crate(3.4, -30.2); container(-10, -37, 'x', 0x3e5f73); barrier(1.4, -37, 'x'); barrel(-3.4, -33); barrel(-3, -33.8);
// harbour light: a small tower on a solid base
add(-23, -28, 4.4, 4.4, 2.8, 'stone'); add(-23, -28, 2.4, 2.4, 8.4, 'tower', 2.8);
// warehouse, open at both ends
wall('z', 9, -52, -24, 5.4, 'iron', [[-38, 2.2, 0, 2.4]], 0.24); wall('z', 28, -52, -24, 5.4, 'iron', [], 0.24); wall('x', -24, 9, 28, 5.4, 'iron', [[18.5, 5, 0, 3.6]], 0.24); wall('x', -52, 9, 28, 5.4, 'iron', [[14, 4, 0, 3.4]], 0.24);
add(18.5, -38, 19.6, 28.6, 0.2, 'iron', 5.4);
for (const z of [-30, -36.4, -43.4]) { add(23.6, z, 4.2, 1.3, 2.3, 'milcrate'); add(14.2, z - 1.6, 2.8, 1.3, 1.15, 'milcrate'); } crate(18.6, -33.4); crate(18.6, -47.2); crate(19.8, -47.2); crate(19.2, -47.2, 1.1); barrel(11, -49.6); barrel(26.8, -26);
// loading platform by the sea
add(-23.5, -57, 13, 11, 0.9, 'concrete'); add(-16.5, -57, 1, 3, 0.45, 'concrete'); add(-25, -50.9, 3, 1.2, 0.45, 'concrete'); container(-26.4, -58.4, 'x', 0x8a4a38, 0.9); crate(-19.4, -53.4, 0.9); crate(-19.4, -60, 0.9); add(-22, -54.6, 2.8, 1.2, 1.1, 'milcrate', 0.9);
container(-8, -47, 'z', 0x6b7d5a); barrier(0.6, -47.6, 'x'); crate(5.4, -54); crate(5.4, -55.2); crate(5.4, -54.6, 1.1); barrier(-5.6, -58.6, 'x'); barrier(8.6, -61, 'x'); add(0.8, -59.6, 2.8, 1.3, 1.05, 'milcrate'); barrel(12.6, -57.6); container(18, -59.6, 'x', 0x3e5f73); barrier(-12, -64.6, 'z');
// the gate
wall('x', -70, -31, 31, 4.2, 'concrete', [[1, 5, 0, 3.4]], 0.6); add(1, -70, 5, 0.3, 3.4, 'gate', 0, { id: 'gate' }); add(4.4, -69.4, 0.6, 0.4, 1.5, 'panel', 0, { id: 'crank' });

lamps.push({ x: -2, y: 3, z: 9.6, color: 0xffb265, power: 26, range: 15 }, { x: -7, y: 3.2, z: 2.4, color: 0xffc98a, power: 22, range: 13, group: 'house' }, { x: 5.6, y: 3.2, z: 2, color: 0xffc98a, power: 18, range: 11, group: 'house' }, { x: 18.5, y: 4.9, z: -34, color: 0xcfe0ff, power: 40, range: 20 }, { x: 18.5, y: 4.9, z: -46, color: 0xcfe0ff, power: 34, range: 18 }, { x: 1, y: 4.6, z: -68.9, color: 0xffb265, power: 40, range: 20 }, { x: -7, y: 5.7, z: -16.2, color: 0xffb265, power: 32, range: 19 });

export const guards: GuardSpec[] = [
  { id: 'pan-1', route: [[-1, 35], [-9, 35], [-10, 28], [-10, 35]] }, { id: 'pan-2', route: [[10, 24], [10, 35], [3, 35]] }, { id: 'pan-3', route: [[-8, 13], [6, 13]] },
  { id: 'house-1', route: [[-11, 4.5], [-2, 4.2], [-2, 7.4]] }, { id: 'house-2', route: [[4, -2], [6.6, 3.6]] },
  { id: 'yard-1', route: [[0, -16], [0, -33], [6, -33]] }, { id: 'yard-2', route: [[-17, -34], [-17, -16]] }, { id: 'ware-1', route: [[18.6, -28], [18.6, -44], [12, -44]] }, { id: 'ware-2', route: [[12, -50], [12, -56], [4, -50]] },
  { id: 'light-1', route: [[0, -44]], wave: 'light' }, { id: 'light-2', route: [[-13, -41]], wave: 'light' }, 
  { id: 'gate-1', route: [[1, -66]] }, { id: 'gate-2', route: [[-9, -66]] }, { id: 'gate-3', route: [[12, -66]] }, { id: 'gate-4', route: [[-24, -64]], hp: 160 },
];
export const ammo: [number, number, number][] = [[-10, 0.3, 39.5], [23, 0, 27], [-12.6, 1.1, 6.6], [8.9, 1.05, -3], [-1, 1.05, -26], [14.2, 1.15, -38], [-22, 2, -54.6], [0.8, 1.05, -59.6]];
/** Guns lying about. The guards who fall leave theirs too. */
export const loot: { gun: 'warden' | 'longshore'; x: number; y: number; z: number; turn: number }[] = [{ gun: 'longshore', x: 24.6, y: 0.95, z: 29.6, turn: 1.5 }, { gun: 'warden', x: 14.2, y: 1.15, z: -31.6, turn: 0.15 }];
export const inPan = (x: number, z: number) => pans.some((p) => Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2);
