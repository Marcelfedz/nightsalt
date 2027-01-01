/**
 * Mission 2, Dead Air: the radio station on the hill behind the salt works, on three terraces that climb north.
 * Same map of the island as mission 1, seen from HILL metres higher, so everything below is where it was.
 */
import { builder, type GuardSpec, type Lamp, type Look, type Loot, type Zone } from './build.ts';
const { B, things, rooms, put, fill, glass, boxes, roofs, panes, mounds, add, wall, house, container, crate, barrel, barrier } = builder();
export { things, rooms, glass, boxes, roofs, panes, mounds };
export const BOUNDS = { x0: 8, x1: 84, z0: -194, z1: -98 };
export const LANDING = -105, START = { x: 30, z: -101, yaw: 0 }, SEEDS: [number, number][] = [[30, -101]];
export const pans: Zone[] = [], inPan = () => false; export const lamps: Lamp[] = [];
export const look: Look = { night: true, up: 15, hum: { x: 15.6, z: -132 }, sea: 0.35, tall: 38, open: [44, 2, -108], title: [0.12, 0.13, 0.62] };
/** The mast, and how high its platform is above the top terrace. */
export const MAST = { x: 54, z: -168 }, DECK = 7.04;
const T1 = 1.8, T2 = 3.6, land = { land: true };
add(46, -157, 78, 78, 1.8, 'terrace', 0, land); add(46, -169, 78, 54, 1.8, 'terrace', T1, land);
/** Three steps up to a terrace whose edge is at z. */
const flight = (x: number, z: number, w: number) => { for (let k = 0; k < 3; k++) add(x, z + 0.6 * (2 - k) + 0.3, w, 0.6, 0.45 * (k + 1), 'concrete', 0, land); };
const post = (x: number, z: number, color = 0xffb265, power = 36, range = 18) => lamps.push({ x, y: B.base + 4.4, z, color, power, range, post: true });

// ---- the road and its checkpoint
flight(30, -118, 5); flight(66, -118, 4); wall('x', -98.2, 8, 84, 1.1, 'stone', [], 0.6); add(7.7, -108, 0.6, 20, 1.1, 'stone'); add(84.3, -108, 0.6, 20, 1.1, 'stone');
barrier(26.4, -108, 'x'); barrier(33.6, -109.6, 'x'); container(15, -106.6, 'x', 0x6b7d5a); add(40.6, -110.4, 3, 2.6, 2.5, 'iron'); add(49, -106, 2, 4.4, 1.5, 'car'); crate(21.4, -112.6); crate(20.2, -112.6); crate(20.8, -112.6, 1.1); barrel(37.4, -112.4); add(57, -111.4, 2.8, 1.3, 1.05, 'milcrate'); barrier(66, -107.6, 'x'); crate(73, -112.8); container(77.4, -104.6, 'z', 0x8a4a38); add(46.4, -114.6, 1.2, 2.4, 0.95, 'milcrate'); post(36, -106.2);

// ---- first terrace: the generator to the west, the barracks to the east
B.base = T1; flight(22, -142, 4); flight(46, -142, 5); flight(72, -142, 4); add(7.7, -130, 0.6, 24, 1.1, 'stone'); add(84.3, -130, 0.6, 24, 1.1, 'stone');
for (const [a, b] of [[8, 27.3], [32.7, 63.8], [68.2, 84]]) add((a + b) / 2, -118.3, b - a, 0.4, 0.95, 'stone');
house(12.6, -138.4, 23.4, -127, 3, 'concrete', 'x', 1.4, { s: [[19.8, 1.7, 0, 2.2]], e: [[-134.6, 1.6, 0, 2.2]], w: [[-132, 1.4, 1, 2.1]] }); add(15.6, -132, 2.6, 2.6, 1.5, 'pump'); add(17.4, -137.9, 2.2, 0.42, 1.9, 'panel', 0, { id: 'panel' }); barrel(13.4, -128); barrel(14.1, -127.8); crate(22.4, -130.4); lamps.push({ x: 18, y: T1 + 2.65, z: -133, color: 0xffc98a, power: 18, range: 11, group: 'power' }, { x: 21.6, y: T1 + 2.4, z: -135.8, color: 0xff5a3c, power: 17, range: 13 });
house(56, -138.6, 70, -127.4, 2.9, 'white', 'x', 1.9, { w: [[-133, 1.5, 0, 2.15]], s: [[60, 1.4, 0, 2.15], [66.4, 1.5, 0.95, 2.1]], e: [[-130, 1.4, 0, 2.15]], n: [[63, 1.5, 0.95, 2.1]] }); wall('z', 63.2, -138.45, -127.55, 2.9, 'white', [[-133, 1.4, 0, 2.15]], 0.2); for (const x of [57.4, 60.4, 65.4, 68.4]) put('old_bed_frame', x, -137.35); put('painted_wooden_table', 68.6, -128.6); crate(57, -129); lamps.push({ x: 59.6, y: T1 + 2.55, z: -132.6, color: 0xffc98a, power: 13, range: 9 }, { x: 66.6, y: T1 + 2.55, z: -132.6, color: 0xffc98a, power: 13, range: 9 });
container(38, -130.6, 'x', 0x3e5f73); container(38, -133.2, 'x', 0x8a4a38); barrier(30.6, -126.4, 'z'); crate(46.8, -127.6); crate(46.8, -128.8); add(51.4, -134.6, 1.3, 2.8, 1.05, 'milcrate'); barrier(43, -138.4, 'x'); barrel(27.2, -136.4); barrel(27.8, -136.9); add(76.6, -132, 2.8, 1.3, 1.05, 'milcrate'); crate(78.4, -124.4); add(33, -121.8, 2.8, 1.3, 1.05, 'milcrate'); post(48.4, -123.6); post(27.6, -139.2); post(74.6, -139);

// ---- top terrace: the transmitter, the mast, the tanks
B.base = T2; add(7.7, -168, 0.6, 52, 1.1, 'stone'); add(84.3, -168, 0.6, 52, 1.1, 'stone'); wall('x', -194.2, 8, 84, 1.1, 'stone', [], 0.6);
for (const [a, b] of [[8, 19.8], [24.2, 43.3], [48.7, 69.8], [74.2, 84]]) add((a + b) / 2, -142.3, b - a, 0.4, 0.95, 'stone');
house(27.6, -164.6, 41.4, -151.6, 3.1, 'white', 'x', 2, { s: [[34.6, 1.7, 0, 2.2], [30, 1.5, 0.95, 2.1], [39, 1.5, 0.95, 2.1]], e: [[-158, 1.6, 0, 2.2]], w: [[-156, 1.5, 0.95, 2.1]], n: [[38.4, 1.4, 0, 2.15]] }); put('metal_office_desk', 30.6, -163.8); add(30.6, -163.7, 0.75, 0.42, 0.42, 'radio', 0.71, { id: 'radio' }); add(28.4, -161, 0.9, 2.2, 1.95, 'panel', 0, { id: 'rack' }); add(28.4, -158.4, 0.9, 2.2, 1.95, 'panel', 0, { id: 'rack' }); put('metal_office_desk', 36.6, -156.4, 2); put('desk_lamp_arm_01', 37.2, -156.4, 2, 0.71); put('binder_notebook', 36.1, -156.5, 2, 0.71); crate(40.4, -163.4); lamps.push({ x: 33, y: T2 + 2.75, z: -160, color: 0xffc98a, power: 17, range: 11, group: 'power' }, { x: 38.6, y: T2 + 2.75, z: -155, color: 0xffc98a, power: 14, range: 10, group: 'power' }, { x: 29.4, y: T2 + 2.4, z: -154.4, color: 0xff5a3c, power: 17, range: 14 });
add(20, -153, 2.6, 2.6, 1.5, 'pump'); add(20, -157.4, 2.6, 2.6, 1.5, 'pump'); add(15.4, -160.6, 3, 3, 2.6, 'dish'); add(70.6, -156.4, 3, 3, 2.6, 'dish'); add(74.6, -163, 3, 3, 2.6, 'dish'); container(66, -147.6, 'x', 0x6b7d5a); barrier(46, -148.6, 'x'); barrier(37, -147.4, 'x'); barrier(54.4, -147.4, 'x'); crate(60.2, -156); crate(60.2, -157.2); crate(60.2, -156.6, 1.1); add(47, -157.6, 1.3, 2.8, 1.05, 'milcrate'); add(24.6, -169, 2.8, 1.3, 1.05, 'milcrate'); barrel(44, -165); barrel(44.4, -165.8); container(35, -174, 'x', 0x3e5f73); barrier(66, -174, 'z'); crate(72, -178); add(79.4, -170, 1.3, 2.8, 1.05, 'milcrate'); post(43.8, -150.4); post(62.4, -161.8); post(23.4, -163.4);
// the mast: a concrete foot, and stairs that go round two of its sides up to a deck
add(MAST.x, MAST.z, 5.4, 5.4, 0.7, 'concrete');
/** Where feet go on the way up: the bot follows it, and so can anybody lost. */
export const STAIRS: [number, number][] = [[MAST.x + 4.4, MAST.z + 5.6]];
for (let i = 0; i < 8; i++) { const z = MAST.z + 4.2 - i, y = 0.44 * (i + 1); add(MAST.x + 4.4, z, 1.5, 1.04, 0.14, 'grate', y - 0.14); add(MAST.x + 5.2, z, 0.07, 1.04, 1.05, 'rail', y); }
STAIRS.push([MAST.x + 4.4, MAST.z - 2.8]); add(MAST.x + 4.4, MAST.z - 4.45, 1.5, 1.5, 0.14, 'grate', 3.38); add(MAST.x + 5.2, MAST.z - 4.45, 0.07, 1.5, 1.05, 'rail', 3.52); add(MAST.x + 4.4, MAST.z - 5.2, 1.5, 0.07, 1.05, 'rail', 3.52); STAIRS.push([MAST.x + 4.4, MAST.z - 4.45]);
for (let i = 0; i < 8; i++) { const x = MAST.x + 3.15 - i, y = 3.52 + 0.44 * (i + 1); add(x, MAST.z - 4.45, 1.04, 1.5, 0.14, 'grate', y - 0.14); add(x, MAST.z - 5.2, 1.04, 0.07, 1.05, 'rail', y); }
STAIRS.push([MAST.x - 3.6, MAST.z - 4.45]); add(MAST.x - 1, MAST.z - 0.4, 6.6, 6.6, 0.14, 'grate', DECK - 0.14); for (const [x, z, w, d] of [[-4.3, -1.2, 0.07, 8], [-1, 2.9, 6.6, 0.07], [2.3, -0.4, 0.07, 6.6]]) add(MAST.x + x, MAST.z + z, w, d, 1.05, 'rail', DECK); STAIRS.push([MAST.x - 3.6, MAST.z - 2.4], [MAST.x - 2.4, MAST.z + 0.9]); add(MAST.x - 1.6, MAST.z + 2.6, 0.6, 0.4, 1.4, 'panel', DECK, { id: 'switch' });
B.base = 0;

export const guards: GuardSpec[] = [
  { id: 'road-1', route: [[30, -113.4], [44, -112.6], [30, -115.8]] }, { id: 'road-2', route: [[62, -109.4], [52, -113.6]] },
  { id: 'gen-1', route: [[19.8, -124.6], [26, -131]] }, { id: 'gen-2', route: [[19.8, -130], [20.6, -134.4]] }, { id: 'mid-1', route: [[42.6, -124.4], [49, -138.4], [34, -138.4]] }, { id: 'bar-1', route: [[59.6, -131], [59.6, -135]] }, { id: 'bar-2', route: [[74, -126.4], [74, -137]] },
  { id: 'top-1', route: [[46, -145.6], [30, -148.4]] }, { id: 'top-2', route: [[34.6, -158], [38, -160.6]] }, { id: 'top-3', route: [[62, -152.4], [62, -178], [48, -178]] }, { id: 'top-4', route: [[22, -148], [22, -171]] },
  { id: 'a-1', route: [[29.4, -112.4]], wave: 'a' }, { id: 'a-2', route: [[31.4, -113]], wave: 'a' }, { id: 'a-3', route: [[66, -114.4]], wave: 'a' },
  { id: 'b-1', route: [[78, -134.6]], wave: 'b' }, { id: 'b-2', route: [[79.6, -128.6]], wave: 'b' }, { id: 'b-3', route: [[12, -122]], wave: 'b' },
  { id: 'c-1', route: [[28.6, -114.6]], wave: 'c' }, { id: 'c-2', route: [[80, -186]], wave: 'c' }, { id: 'c-3', route: [[77.6, -188]], wave: 'c' }, { id: 'c-4', route: [[13, -188]], wave: 'c', hp: 160 },
];
export const ammo: [number, number, number][] = [[46.4, 0.95, -114.6], [57, 1.05, -111.4], [33, T1 + 1.05, -121.8], [68.6, T1 + 0.74, -128.6], [51.4, T1 + 1.05, -134.6], [36.6, T2 + 0.71, -156.4], [47, T2 + 1.05, -157.6], [24.6, T2 + 1.05, -169], [79.4, T2 + 1.05, -170], [76.6, T1 + 1.05, -132]];
export const loot: Loot[] = [{ gun: 'longshore', x: 72, y: T2 + 1.1, z: -178, turn: 0.6 }, { gun: 'warden', x: 57.4, y: T1 + 0.6, z: -137.2, turn: 1.4 }];

// ---- what is in the rooms
B.base = T1; fill('work', 12.75, -138.25, 23.25, -127.15, 3, guards, [[17.75, -136.25], [21.8, -134.6]], 1); fill('barracks', 56.15, -138.45, 63.05, -127.55, 2.9, guards, [[59.6, -133]], 1); fill('home', 63.35, -138.45, 69.85, -127.55, 2.9, guards, [[66.4, -133], [68.6, -130]], 2);
B.base = T2; fill('office', 27.75, -164.45, 41.25, -151.75, 3.1, guards, [[30.75, -162.25], [33.75, -158.75], [34.6, -154], [38.4, -162.6], [32.4, -161.4]], 1); B.base = 0;
