/**
 * Mission 1, Low Tide. The whole level is upright boxes: they stop bodies and bullets, and the renderer dresses them.
 * Metres; y is up; the mission runs from the beach (z = 60) towards the gate (z = -70).
 */
import { builder, type GuardSpec, type Lamp, type Look, type Loot, type Zone } from './build.ts';
const { things, rooms, put, fill, glass, boxes, roofs, panes, mounds, add, wall, house, windows, container, mound, crate, barrel, barrier } = builder();
export { things, rooms, glass, boxes, roofs, panes, mounds };
export const BOUNDS = { x0: -43.6, x1: 57, z0: -76, z1: 61 };
/** The landing: nobody on patrol looks this far, so there is time to listen to the radio. Noise still gives her away. */
export const LANDING = 49.4;
export const START = { x: -3, z: 57, yaw: 0 }, SEEDS: [number, number][] = [[-3, 57], [0, 0], [0, -20]];
export const look: Look = { night: false, up: 0, hum: { x: -7, z: 0.4 }, sea: 1, tall: 22, open: [0, 1, -20], title: [0.52, 0.045, -0.15] };
export const pans: Zone[] = [];
export const lamps: Lamp[] = [];

// ---- a low wall between the pans and the quay, with two ways through; a taller garden wall on the village side
wall('z', -31.8, 12.4, 46.6, 1.12, 'stone', [[41, 3.4, 0, 1.12], [23.4, 3, 0, 1.12]], 0.7); wall('z', 31.8, 12.4, 47.6, 1.9, 'stone', [[41.6, 3.2, 0, 1.9], [21.4, 3, 0, 1.9]], 0.5);
// the yard is a walled compound to the east and open to the quay to the west
add(31.6, -35, 0.6, 82, 3.4, 'concrete');
// ---- the beach: a broken sea wall separates it from the pans
wall('x', 48, -43.8, 57.2, 1.5, 'stone', [[-37.6, 5, 0, 1.5], [-3, 5, 0, 1.5], [21, 3, 0, 1.5], [41.6, 5.4, 0, 1.5]], 0.9);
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
add(-6.5, -4.6, 2.2, 0.42, 1.9, 'panel', 0, { id: 'panel' }); put('metal_office_desk', 4.4, 5.6, 2); put('desk_lamp_arm_01', 3.8, 5.6, 2, 0.71); put('clipboard', 4.7, 5.6, 2, 0.71); add(8.9, -3, 1, 2.4, 1.05, 'milcrate'); crate(8.8, 7.8);
// what closes the sides of the house
wall('x', 6, -43.8, -14.1, 3, 'fence', [], 0.12); wall('x', 6, 10.1, 31.6, 3, 'fence', [], 0.12); container(-18, 9.2, 'x', 0x6b7d5a); container(20, 9.4, 'x', 0x8a4a38); barrier(-6, 11, 'x'); barrel(1.2, 10); barrel(1.9, 10.3);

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
wall('x', -70, -43.8, 31.6, 4.2, 'concrete', [[1, 5, 0, 3.4]], 0.6); add(1, -70, 5, 0.3, 3.4, 'gate', 0, { id: 'gate' }); add(4.4, -69.4, 0.6, 0.4, 1.5, 'panel', 0, { id: 'crank' });

// ---- the quay: a boathouse, nets and crates, boats tied up alongside
house(-42.6, 28.6, -35.6, 38.4, 3.1, 'planks', 'z', 1.7, { n: [[-39.1, 2.6, 0, 2.5]], s: [[-39.1, 2.6, 0, 2.5]], e: [[33.4, 1.5, 0, 2.15]] });
crate(-41.6, 36.4); crate(-41.5, 35.2); crate(-41.6, 36.4, 1.1); add(-36.8, 30.6, 1.2, 2.4, 0.95, 'milcrate'); barrel(-36.4, 36.9); add(-34.4, 25.4, 2.4, 1.1, 1.05, 'milcrate'); crate(-42.4, 19.4); crate(-42.3, 18.2); barrier(-36.6, 16.4, 'x'); container(-39.6, 11.2, 'x', 0x3e5f73); barrel(-34, 44.6); barrel(-33.4, 44.3); add(-41.2, 43.6, 0.95, 0.95, 0.32, 'tyre'); add(-40.2, 44.1, 0.95, 0.95, 0.32, 'tyre'); add(-41.2, 43.6, 0.95, 0.95, 0.32, 'tyre', 0.32); crate(-37.4, 24);
container(-39.8, -12, 'z', 0x8a4a38); crate(-35.6, -20); crate(-35.6, -21.2); barrier(-37, -33, 'z'); add(-41, -44, 1.3, 2.8, 1.05, 'milcrate'); container(-38, -66, 'x', 0x6b7d5a); crate(-34.4, -48.6);
// a portal crane over the quay: four legs to hide behind and a landmark from everywhere
for (const x of [-42.4, -34.4]) for (const z of [-24.6, -29.4]) add(x, z, 0.7, 0.7, 9, 'rust'); add(-38.4, -24.6, 8.7, 0.5, 0.7, 'rust', 9); add(-38.4, -29.4, 8.7, 0.5, 0.7, 'rust', 9);

// ---- the village: one street from the beach to the chapel, with houses to cross on both sides
house(33.4, 26.4, 38.2, 34.4, 2.9, 'white', 'z', 1.7, { w: [[32.2, 1.3, 0, 2.15], [28.4, 1.3, 0.95, 2.1]], e: [[28.2, 1.3, 0, 2.15], [32.2, 1.4, 0.95, 2.1]], n: [], s: [[35.8, 1.3, 0.95, 2.1]] });
house(33.6, 12.6, 38.2, 18.4, 3, 'ochre', 'z', 1.8, null); windows('e', 38.2, 12.6, 18.4, 2, [1.55], [1]);
house(45.6, 36.4, 54.6, 45.6, 3, 'ochre', 'x', 2, { w: [[42.8, 1.35, 0, 2.15], [38.8, 1.5, 0.95, 2.1]], s: [[50, 1.35, 0, 2.15]], n: [[52, 1.35, 0, 2.15], [48, 1.4, 0.95, 2.1]], e: [[41, 1.4, 0.95, 2.1]] }); wall('x', 41.2, 49.6, 54.45, 3, 'ochre', [[51, 1.3, 0, 2.15]], 0.2);
house(45.6, 23.4, 53.6, 32.6, 5.6, 'white', 'z', 2.1, null); windows('w', 45.6, 23.4, 32.6, 3, [1.6, 4.1], [1, 3]); windows('s', 32.6, 45.6, 53.6, 2, [1.6, 4.1], [2]); windows('n', 23.4, 45.6, 53.6, 2, [4.1], [0]);
house(45.6, 11.4, 52.6, 20.2, 3.1, 'white', 'z', 1.8, null); windows('w', 45.6, 11.4, 20.2, 2, [1.55], [0]); windows('s', 20.2, 45.6, 52.6, 2, [1.55], []);
panes.push({ x: 38.2, y: 1.08, z: 15.5, w: 1.05, h: 2.16, face: 'e', lit: false, door: true }, { x: 45.6, y: 1.08, z: 28, w: 1.1, h: 2.16, face: 'w', lit: false, door: true }, { x: 45.6, y: 1.08, z: 15.8, w: 1.05, h: 2.16, face: 'w', lit: false, door: true });
// the chapel closes the street
house(37.4, -6, 46.2, 7.6, 5.4, 'white', 'z', 3, null); add(41.8, 6.2, 3.4, 3.4, 11.5, 'white', 0); panes.push({ x: 41.8, y: 1.3, z: 7.9, w: 1.6, h: 2.6, face: 's', lit: false, door: true }, { x: 41.8, y: 5.6, z: 7.9, w: 0.9, h: 1.5, face: 's', lit: true }, { x: 41.8, y: 9.7, z: 7.9, w: 1.3, h: 1.6, face: 's', lit: false }); wall('x', 7.4, 31.8, 37.4, 2.6, 'stone', [], 0.5); wall('x', 7.4, 46.2, 57.2, 2.6, 'stone', [], 0.5); wall('z', 57, 7.4, 48, 2.2, 'stone', [], 0.5);
add(43.9, 21.4, 2, 4.4, 1.5, 'car'); add(39, 21.6, 0.6, 1.7, 0.85, 'bench'); add(39.4, 37.6, 0.8, 0.5, 1.15, 'utility'); barrier(41.8, 34.6, 'x'); crate(44.6, 34.4); crate(39.2, 44.4); add(47, 34.4, 1.2, 1, 0.9, 'oldcrate'); barrel(55.4, 34.6); barrel(38.9, 12); add(42.2, 14.4, 2.6, 1.1, 1.05, 'milcrate'); add(52.2, 44.3, 2.2, 0.95, 0.8, 'planks'); add(47, 37.3, 1.9, 0.9, 0.55, 'planks'); add(37, 33.2, 1.6, 0.8, 0.8, 'planks'); crate(50.2, 40.2); add(55.6, 26, 1.1, 2.6, 1, 'milcrate'); crate(55.4, 14.6); barrier(35.6, 21.6, 'z'); crate(34.6, 39.4);

lamps.push({ x: 39.9, y: 4.5, z: 24.4, color: 0xffb265, power: 38, range: 19 }, { x: 44, y: 4.5, z: 46.4, color: 0xffb265, power: 36, range: 18 }, { x: 50.6, y: 2.6, z: 38.6, color: 0xffc98a, power: 13, range: 9 }, { x: 35.8, y: 2.55, z: 30.2, color: 0xffc98a, power: 11, range: 8 }, { x: -39.1, y: 2.8, z: 33.4, color: 0xffc98a, power: 17, range: 11 }, { x: -34.4, y: 5.4, z: -27, color: 0xcfe0ff, power: 40, range: 20 });
lamps.push({ x: -2, y: 3, z: 9.6, color: 0xffb265, power: 26, range: 15 }, { x: -7, y: 3.2, z: 2.4, color: 0xffc98a, power: 22, range: 13, group: 'house' }, { x: 5.6, y: 3.2, z: 2, color: 0xffc98a, power: 18, range: 11, group: 'house' }, { x: 18.5, y: 4.9, z: -34, color: 0xcfe0ff, power: 40, range: 20 }, { x: 18.5, y: 4.9, z: -46, color: 0xcfe0ff, power: 34, range: 18 }, { x: 1, y: 4.6, z: -68.9, color: 0xffb265, power: 40, range: 20 }, { x: -7, y: 5.7, z: -16.2, color: 0xffb265, power: 32, range: 19 });

export const guards: GuardSpec[] = [
  { id: 'pan-1', route: [[-1, 35], [-9, 35], [-10, 28], [-10, 35]] }, { id: 'pan-2', route: [[10, 24], [10, 35], [3, 35]] }, { id: 'pan-3', route: [[-8, 13], [6, 13]] },
  { id: 'quay-1', route: [[-38, 42], [-34, 27], [-38, 20]] }, { id: 'quay-2', route: [[-39, 34], [-39, 26]] }, { id: 'village-1', route: [[42, 43], [42, 24.5], [42, 12]] }, { id: 'village-2', route: [[48, 43], [52, 39], [55.6, 30]] }, { id: 'quay-3', route: [[-37, -16], [-38, -40], [-33, -47]] },
  { id: 'house-1', route: [[-11, 4.5], [-2, 4.2], [-2, 7.4]] }, { id: 'house-2', route: [[4, -2], [6.6, 3.6]] },
  { id: 'yard-1', route: [[0, -16], [0, -33], [6, -33]] }, { id: 'yard-2', route: [[-17, -34], [-17, -16]] }, { id: 'ware-1', route: [[18.6, -28], [18.6, -44], [12, -44]] }, { id: 'ware-2', route: [[12, -50], [12, -56], [4, -50]] },
  { id: 'light-1', route: [[0, -44]], wave: 'light' }, { id: 'light-2', route: [[-13, -41]], wave: 'light' }, 
  { id: 'gate-1', route: [[1, -66]] }, { id: 'gate-2', route: [[-9, -66]] }, { id: 'gate-3', route: [[12, -66]] }, { id: 'gate-4', route: [[-24, -64]], hp: 160 },
];
export const ammo: [number, number, number][] = [[-10, 0.3, 39.5], [23, 0, 27], [-12.6, 1.1, 6.6], [8.9, 1.05, -3], [-1, 1.05, -26], [14.2, 1.15, -38], [-22, 2, -54.6], [0.8, 1.05, -59.6], [-36.8, 0.95, 30.6], [52.2, 0.8, 44.3], [37, 0.8, 33.2], [42.2, 1.05, 14.4], [-41, 1.05, -44]];
/** Guns lying about. The guards who fall leave theirs too. */
export const loot: Loot[] = [{ gun: 'longshore', x: 24.6, y: 0.95, z: 29.6, turn: 1.5 }, { gun: 'warden', x: 14.2, y: 1.15, z: -31.6, turn: 0.15 }];
export const inPan = (x: number, z: number) => pans.some((p) => Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2);

// ---- what is in the rooms
fill('work', 1.65, -4.85, 9.85, 8.85, 3.6, guards, [[5.5, -4]], 2); fill('work', -13.85, -4.85, 1.35, 8.85, 3.6, guards, [[-6.25, -3.25], [-2, 6]], 1);
fill('home', 33.55, 26.55, 38.05, 34.25, 2.9, guards, [], 1); fill('home', 45.75, 36.55, 54.45, 41.05, 3, guards, [], 2); fill('barracks', 45.75, 41.35, 54.45, 45.45, 3, guards, [], 1);
fill('quay', -42.45, 28.75, -35.75, 38.25, 3.1, guards, [], 1); fill('quay', 18.15, 25.75, 25.85, 33.25, 2.9, guards, [[24.6, 28]], 2); fill('work', 9.15, -51.85, 27.85, -24.15, 5.4, guards, [], 3);
