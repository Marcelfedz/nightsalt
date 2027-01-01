/**
 * Mission 4, Blackout: the power station, high up in the north. In from the south-west, through the turbine hall to the
 * control room behind it, and out in the dark round the east side, between tanks and transformers, to a gate on the cliff.
 */
import { builder, type GuardSpec, type Lamp, type Look, type Loot, type Zone } from './build.ts';
const { B, things, rooms, put, fill, glass, boxes, roofs, panes, mounds, add, wall, house, container, crate, barrel, barrier } = builder();
export { boxes, glass, mounds, panes, roofs, rooms, things };
export const BOUNDS = { x0: -6, x1: 72, z0: -306, z1: -222 };
export const LANDING = -228, START = { x: 6, z: -224.6, yaw: 0 }, SEEDS: [number, number][] = [[6, -224.6]];
export const pans: Zone[] = [], inPan = () => false; export const lamps: Lamp[] = [];
export const look: Look = { night: true, up: 22, hum: { x: 19, z: -266 }, sea: 0.2, tall: 42, open: [0, 2, -240], title: [-0.35, 0.1, 1.75] };
const post = (x: number, z: number, color = 0xffb265, power = 36, range = 18) => lamps.push({ x, y: 4.4, z, color, power, range, post: true, group: 'power' });
const inside = (x: number, y: number, z: number, power = 18, range = 11, color = 0xffc98a) => lamps.push({ x, y, z, color, power, range, group: 'power' });
// ---- the walls round it
wall('x', -221.8, -6, 72, 3, 'concrete', [[66, 3.4, 0, 2.9]], 0.5); wall('x', -306.2, -6, 72, 3, 'concrete', [], 0.5); wall('z', -6.2, -306, -222, 3, 'concrete', [], 0.5); wall('z', 72.2, -306, -222, 3, 'concrete', [], 0.5); add(66, -221.8, 3.4, 0.3, 2.9, 'gate', 0, { id: 'gate' }); add(69.5, -226.6, 0.7, 0.4, 1.5, 'panel', 0, { id: 'crank' });

// ---- the yard in front
house(14, -237, 23, -229, 2.8, 'concrete', 'x', 1.3, { s: [[17, 1.5, 0, 2.15], [20.8, 1.5, 0.95, 2.1]], w: [[-233, 1.5, 0.95, 2.1]], n: [[20.6, 1.5, 0, 2.15], [16.4, 1.5, 0.95, 2.1]] }); inside(18.5, 2.45, -233, 34, 13);
container(0, -233, 'z', 0x8a4a38); container(1.2, -243, 'x', 0x3e5f73); container(30, -227.4, 'x', 0x6b7d5a); container(37.6, -235, 'z', 0x8a7434); container(28.6, -244.6, 'x', 0x8a4a38); container(28.6, -244.6, 'x', 0x3e5f73, 2.6); barrier(8.4, -232.6, 'x'); barrier(26.4, -236.8, 'z'); barrier(11, -242, 'x'); barrier(36, -247, 'x'); crate(9, -247.6); crate(9, -246.4); crate(9, -247, 1.1); add(18.4, -244.4, 1.3, 2.8, 1.05, 'milcrate'); add(33.6, -231.6, 2.8, 1.3, 1.05, 'milcrate'); add(-3, -238.6, 1.3, 2.8, 1.05, 'milcrate'); barrel(4.4, -237.4); barrel(5, -237.9); barrel(25, -248.6); add(-2.6, -248.8, 2, 4.4, 1.5, 'car'); post(9.6, -229.4); post(2.8, -246.4); post(24.6, -240.6); post(38.6, -243.4);
wall('z', 43, -264, -222, 3, 'fence', [], 0.12);

// ---- the turbine hall: high, with two machines and windows all along
wall('x', -252, 4, 34, 7, 'concrete', [[10, 2.6, 0, 2.8], [17, 2.4, 1.1, 3.4], [22.6, 2.4, 1.1, 3.4], [28.4, 2.4, 1.1, 3.4]], 0.4); wall('z', 4, -284, -252, 7, 'concrete', [[-258, 2.4, 1.1, 3.4], [-266, 2.4, 1.1, 3.4], [-274, 2.4, 1.1, 3.4]], 0.4); wall('z', 34, -284, -252, 7, 'concrete', [[-257, 2.2, 0, 2.6], [-265, 2.4, 1.1, 3.4], [-273, 2.4, 1.1, 3.4]], 0.4); wall('x', -284, 4, 34, 7, 'concrete', [[12, 1.8, 0, 2.3]], 0.4); add(19, -268, 30.9, 32.9, 0.3, 'concrete', 7);
for (const z of [-261, -272.6]) { add(19, z, 13, 3.4, 2.5, 'turbine', 0.3); add(19, z, 14.4, 4.4, 0.3, 'concrete'); add(27.6, z, 2, 2.6, 1.9, 'iron'); } add(19.4, -283.4, 2.2, 0.42, 1.9, 'panel', 0, { id: 'valve' }); add(7, -270, 1.3, 2.8, 1.05, 'milcrate'); crate(31, -279); crate(31, -280.2); add(8.6, -279.6, 2.8, 1.3, 1.05, 'milcrate'); barrel(32.8, -253.6); inside(12, 6, -266.8, 130, 27, 0xdfe8ff); inside(26, 6, -266.8, 130, 27, 0xdfe8ff); inside(10, 5.4, -256, 70, 20, 0xdfe8ff); inside(19, 5.4, -279.6, 80, 20, 0xdfe8ff);
// ---- behind it: control room and store
wall('x', -296, 4, 34, 3.1, 'concrete', [[7.6, 1.8, 1, 2.2], [15.6, 1.8, 1, 2.2], [26, 1.6, 1, 2.2]]); wall('z', 4, -296, -284, 3.1, 'concrete', [[-290, 1.8, 1, 2.2]]); wall('z', 34, -296, -284, 3.1, 'concrete', [[-290, 1.5, 0, 2.15]]); wall('z', 21, -295.85, -284.2, 3.1, 'plaster', [[-290, 1.5, 0, 2.15]], 0.2); add(19, -290.1, 30.6, 12.1, 0.2, 'concrete', 3.1); add(11.6, -295.6, 2.2, 0.42, 1.9, 'panel', 0, { id: 'panel' }); put('metal_office_desk', 9.4, -290.4, 2); put('metal_office_desk', 11.4, -290.4, 2); put('Television_01', 9, -290.4, 2, 0.71); add(11.3, -290.45, 0.75, 0.42, 0.42, 'radio', 0.71, { id: 'radio' }); put('binder_notebook', 10.2, -290.3, 2, 0.71); put('painted_wooden_table', 30.6, -295.1); inside(9, 2.7, -288, 46, 14); inside(16, 2.7, -292, 46, 14); inside(27, 2.7, -290, 44, 14); lamps.push({ x: 19.6, y: 2.6, z: -286.6, color: 0xff4a30, power: 7, range: 8 });

// ---- the way out: chimneys and tanks to the north-east, transformers to the south of them
for (const [x, z] of [[42, -296], [52, -300]]) add(x, z, 3.6, 3.6, 27, 'chimney'); for (const [x, z] of [[46, -281], [57, -285]]) add(x, z, 7, 7, 5.6, 'tank');
container(39.4, -286, 'z', 0x6b7d5a); container(66.6, -297, 'x', 0x8a4a38); container(64.6, -276, 'z', 0x3e5f73); barrier(39, -277.6, 'x'); barrier(51.6, -291.4, 'z'); barrier(51.4, -274, 'x'); crate(60.4, -294.6); crate(60.4, -293.4); crate(68.8, -284.4); add(44.6, -290.2, 2.8, 1.3, 1.05, 'milcrate'); add(69.4, -270.6, 1.3, 2.8, 1.05, 'milcrate'); add(39.2, -269, 1.3, 2.8, 1.05, 'milcrate'); barrel(36.8, -296.4); barrel(36.8, -297.1); barrel(56.4, -276.6); barrier(37.6, -260, 'x'); post(37.6, -291); post(51.4, -278.6); post(67, -290.4); post(60, -269.4);
for (const x of [49, 57, 65]) for (const z of [-258, -247]) add(x, z, 3.6, 2.4, 2.7, 'transformer'); wall('x', -264, 43, 58.6, 3, 'fence', [], 0.12); wall('x', -264, 62.4, 72, 3, 'fence', [], 0.12); barrier(61, -252.6, 'x'); barrier(53, -240.4, 'x'); container(47.4, -234.6, 'z', 0x8a7434); container(56.6, -231, 'x', 0x8a4a38); crate(70.4, -240.6); crate(70.4, -239.4); add(64, -237.2, 2.8, 1.3, 1.05, 'milcrate'); barrel(51.2, -228.4); post(61, -243); post(69.6, -231.6);

export const guards: GuardSpec[] = [
  { id: 'gate-1', route: [[10, -239.6], [22.6, -240], [33, -240]] }, { id: 'gate-2', route: [[5.4, -240], [5.4, -250]] }, { id: 'hut-1', route: [[18.5, -231.4], [20, -234.4]] }, { id: 'yard-1', route: [[32.4, -236], [34, -249.4], [20, -249.4]] }, { id: 'hall-1', route: [[10, -256], [10, -278], [30, -277.4]] }, { id: 'hall-2', route: [[30.6, -256.6], [30.6, -267], [17, -266.8]] }, { id: 'hall-3', route: [[22, -280.6], [12.6, -280.6]] }, { id: 'ctrl-1', route: [[14.4, -287], [14.4, -293.4]] },
  { id: 'out-1', route: [[38.4, -281.6], [38.4, -272], [50, -270.6]] }, { id: 'out-2', route: [[62, -289], [62, -280], [68.4, -279]] }, { id: 'out-3', route: [[53, -252.6], [60, -262], [68.6, -252.6]] }, { id: 'out-4', route: [[60, -235], [68, -234]] },
  { id: 'h-1', route: [[10, -248]], wave: 'hunt' }, { id: 'h-2', route: [[13, -248.6]], wave: 'hunt' }, { id: 'h-3', route: [[20, -298.4]], wave: 'hunt' }, { id: 'h-4', route: [[36.6, -301]], wave: 'hunt' }, { id: 'h-5', route: [[37, -250]], wave: 'hunt' },
  { id: 'l-1', route: [[52.6, -243]], wave: 'last' }, { id: 'l-2', route: [[61, -256]], wave: 'last' }, { id: 'l-3', route: [[46, -240]], wave: 'last', hp: 150 },
];
export const ammo: [number, number, number][] = [[-3, 1.05, -238.6], [18.4, 1.05, -244.4], [33.6, 1.05, -231.6], [7, 1.05, -270], [8.6, 1.05, -279.6], [31.2, 0.74, -295.1], [44.6, 1.05, -290.2], [69.4, 1.05, -270.6], [39.2, 1.05, -269], [64, 1.05, -237.2]];
export const loot: Loot[] = [{ gun: 'warden', x: 18.4, y: 1.1, z: -243.4, turn: 0.4 }, { gun: 'longshore', x: 8.8, y: 1.1, z: -279.6, turn: 1.5 }];
/** The lamp she finds in the store. */
export const LAMP = { x: 30, y: 0.76, z: -295 };

// ---- what is in the rooms
fill('office', 14.15, -236.85, 22.85, -229.15, 2.8, guards, [[17, -231]], 1); fill('office', 4.15, -295.85, 20.9, -284.2, 3.1, guards, [[11.75, -294.25], [10.4, -289], [12, -286], [19, -290]], 2); fill('work', 21.1, -295.85, 33.85, -284.2, 3.1, guards, [[30.25, -293.75], [23, -290], [32, -290]], 3); fill('work', 4.2, -283.8, 33.8, -252.2, 7, guards, [[19.25, -282.25], [10.25, -255]], 1); B.base = 0;
