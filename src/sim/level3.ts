/**
 * Mission 3, Crane Nine: the port, west of the radio hill and at the water's edge. Containers make lanes from south to
 * north, and riflemen look down on them from a crane, a roof and a stack. The end of the quay is shut by a container
 * that only crane nine can lift.
 */
import { builder, type GuardSpec, type Lamp, type Look, type Loot, type Zone } from './build.ts';
const { B, things, rooms, put, fill, glass, boxes, roofs, panes, mounds, add, wall, house, container, crate, barrel, barrier } = builder();
export { boxes, glass, mounds, panes, roofs, rooms, things };
export const BOUNDS = { x0: -85.6, x1: -14, z0: -192, z1: -100 };
export const LANDING = -106, START = { x: -23, z: -103.4, yaw: 0 }, SEEDS: [number, number][] = [[-23, -103.4], [-60, -180]];
export const pans: Zone[] = [], inPan = () => false; export const lamps: Lamp[] = [];
export const look: Look = { night: true, up: 0, hum: { x: -75, z: -180 }, sea: 1, tall: 40, open: [-60, 2, -148], title: [0.5, 0.07, -0.25] };
const post = (x: number, z: number, color = 0xffb265, power = 36, range = 18) => lamps.push({ x, y: 4.4, z, color, power, range, post: true, group: 'power' });
/** Portal cranes: four legs, a deck where a rifleman fits, a cab. `n` is painted on it. The arm is drawn in the renderer. */
export const cranes: { x: number; z: number; n: number }[] = [];
const DECK = 8;
function crane(x: number, z: number, n: number) {
  cranes.push({ x, z, n }); for (const dx of [-4, 4]) for (const dz of [-3.4, 3.4]) add(x + dx, z + dz, 0.8, 0.8, DECK - 0.3, 'rust'); add(x, z, 9.4, 8.2, 0.3, 'grate', DECK - 0.3); add(x - 2.6, z, 2.8, 3, 2.7, 'iron', DECK);
  for (const s of [-1, 1]) { add(x, z + s * 4, 9.4, 0.07, 1.05, 'rail', DECK, { soft: true }); add(x + s * 4.65, z, 0.07, 8, 1.05, 'rail', DECK, { soft: true }); }
}
// ---- what closes the port: the gate she came through, the cliff, the far wall
wall('x', -100.2, -86, -14, 3, 'concrete', [], 0.5); wall('x', -192.2, -86, -14, 3, 'concrete', [], 0.5); wall('z', -13.8, -192, -100, 3.4, 'stone', [], 0.6);
for (let z = -190; z <= -102; z += 11) add(-85.3, z, 0.6, 0.6, 0.7, 'rust');

// ---- the lookout, where the rifle is
house(-28, -118, -20, -110, 2.9, 'planks', 'z', 1.6, { s: [[-24, 1.5, 0, 2.15]], n: [[-21.6, 1.4, 0, 2.15], [-25.6, 1.6, 0.95, 2.1]], w: [[-114, 1.7, 0.95, 2.1]] });
put('painted_wooden_table', -24.6, -117.3); container(-33.4, -106.4, 'x', 0x8a4a38); container(-41, -106.4, 'x', 0x3e5f73); crate(-17, -107); crate(-17, -108.2); crate(-17, -107.6, 1.1); barrel(-29.4, -109.4); barrel(-29.6, -110.2); add(-53, -108, 2, 4.4, 1.5, 'car'); barrier(-61, -106.6, 'x'); add(-70, -107, 2.8, 1.3, 1.05, 'milcrate'); container(-79, -106, 'x', 0x6b7d5a); post(-17.6, -104.4); lamps.push({ x: -24, y: 2.5, z: -114, color: 0xffc98a, power: 13, range: 9 });

// ---- the lanes
container(-79, -121, 'x', 0x3e5f73); container(-70.4, -121, 'x', 0x8a7434); container(-59, -124, 'z', 0x8a4a38); container(-50.4, -120, 'x', 0x6b7d5a); container(-43, -126, 'z', 0x3e5f73); container(-34, -124.6, 'x', 0x8a7434); container(-34, -124.6, 'x', 0x8a4a38, 2.6);
container(-81.6, -140, 'z', 0x8a4a38); container(-66, -139, 'x', 0x6b7d5a); container(-66, -139, 'x', 0x3e5f73, 2.6); container(-58, -145, 'z', 0x8a7434); container(-30.6, -137, 'x', 0x3e5f73); container(-21, -130, 'z', 0x6b7d5a); container(-21.4, -146, 'z', 0x8a4a38);
barrier(-54, -131, 'x'); barrier(-72, -130, 'z'); barrier(-38, -132, 'x'); barrier(-49, -136, 'z'); barrier(-28, -118.8 - 3, 'x'); crate(-64, -129.6); crate(-65.2, -129.6); crate(-64.6, -129.6, 1.1); add(-46.8, -131.4, 1.3, 2.8, 1.05, 'milcrate'); add(-26, -142.6, 2.8, 1.3, 1.05, 'milcrate'); add(-74, -146.6, 1.3, 2.8, 1.05, 'milcrate'); barrel(-52.6, -140.6); barrel(-52, -141); barrel(-79.4, -131.6); crate(-70, -150.8); barrier(-64, -153, 'x'); post(-55.6, -117.6); post(-68, -133.4); post(-38.4, -138.6); post(-79.6, -151); post(-24.4, -151.6);
crane(-75, -131.6, 7);
// ---- harbour office
house(-50, -153, -38, -142, 3, 'white', 'x', 1.8, { s: [[-44, 1.6, 0, 2.2], [-47.8, 1.5, 0.95, 2.1], [-40.4, 1.4, 0.95, 2.1]], w: [[-147, 1.5, 0, 2.15]], e: [[-149.4, 1.4, 0, 2.15], [-145, 1.5, 0.95, 2.1]], n: [[-42.6, 1.6, 0.95, 2.1]] });
put('metal_office_desk', -47, -152.2); put('desk_lamp_arm_01', -47.7, -152.3, 0, 0.71); put('binder_notebook', -46.9, -152.1, 0, 0.71); put('clipboard', -46.4, -152.1, 0, 0.71); lamps.push({ x: -45.6, y: 2.65, z: -149.6, color: 0xffc98a, power: 24, range: 12 }, { x: -40.4, y: 2.65, z: -145, color: 0xffc98a, power: 17, range: 10 });
// ---- the stack with the third rifleman, and what is round it
for (const [k, t] of [0x8a4a38, 0x3e5f73, 0x6b7d5a].entries()) container(-57, -161, 'x', t, 2.6 * k); container(-70.6, -160, 'z', 0x8a7434); container(-80, -160.4, 'x', 0x3e5f73); container(-44.6, -161.6, 'x', 0x8a7434); barrier(-64.8, -161, 'z'); crate(-50.4, -157); crate(-37.4, -158); crate(-37.4, -159.2); add(-76, -154.6, 2.8, 1.3, 1.05, 'milcrate'); barrel(-52.2, -165.8); barrel(-61.6, -165.4); post(-66, -163.8);
// ---- the warehouse with the second one on its roof
wall('z', -33, -178, -156, 5.4, 'iron', [], 0.24); wall('z', -17, -178, -156, 5.4, 'iron', [], 0.24); wall('x', -156, -33, -17, 5.4, 'iron', [[-25, 4, 0, 3.4]], 0.24); wall('x', -178, -33, -17, 5.4, 'iron', [], 0.24); add(-25, -167, 16.6, 22.6, 0.2, 'iron', 5.4); add(-15.5, -160, 3.2, 0.5, 4, 'concrete'); for (const z of [-162, -168.4, -174]) add(-29.4, z, 4.2, 1.3, 2.3, 'milcrate'); add(-20.4, -166, 1.3, 2.8, 1.15, 'milcrate'); crate(-20.6, -172); crate(-20.6, -173.2); lamps.push({ x: -25, y: 4.7, z: -162, color: 0xcfe0ff, power: 30, range: 17 }, { x: -25, y: 4.7, z: -172, color: 0xcfe0ff, power: 26, range: 16 });
// ---- the fence, and the container in its only gap
wall('x', -168, -86, -69.1, 3, 'fence', [], 0.12); wall('x', -168, -63, -33.1, 3, 'fence', [], 0.12); add(-66.05, -168, 6.1, 2.44, 2.6, 'container', 0, { id: 'stack', tint: 0xb8862f }); add(-75, -167.5, 0.8, 0.4, 1.5, 'panel', 0, { id: 'winch' });
// ---- the end of the quay
crane(-76, -180, 9); container(-60, -175.4, 'z', 0x8a4a38); container(-49, -178, 'x', 0x6b7d5a); container(-51, -186.6, 'x', 0x3e5f73); barrier(-66, -178, 'x'); barrier(-56, -181.8, 'x'); crate(-43.6, -173.6); crate(-43.6, -172.4); crate(-43.6, -173, 1.1); add(-64, -187.4, 2.8, 1.3, 1.05, 'milcrate'); barrier(-44, -183, 'z'); barrel(-68.6, -188.6); barrel(-46.6, -174); post(-62.6, -183.4); post(-46, -188.6);
house(-40, -190, -31, -182, 2.9, 'concrete', 'x', 1.4, { s: [[-37, 1.6, 0, 2.2]], w: [[-186, 1.5, 1, 2.1]], e: [[-185, 1.4, 0, 2.15]] }); add(-35, -189.6, 2.2, 0.42, 1.9, 'panel', 0, { id: 'panel' }); lamps.push({ x: -35.4, y: 2.55, z: -186, color: 0xffc98a, power: 14, range: 10, group: 'power' }, { x: -32.2, y: 2.3, z: -183.4, color: 0xff5a3c, power: 10, range: 9 });

export const guards: GuardSpec[] = [
  { id: 'crane-7', route: [[-71.6, -129], [-50, -110], [-40, -130]], perch: DECK }, { id: 'roof', route: [[-27, -157.6], [-40, -130], [-22, -120]], perch: 5.6 }, { id: 'stack-3', route: [[-55.6, -160.8], [-60, -120], [-40, -120]], perch: 7.8 },
  { id: 'lane-1', route: [[-46, -114.6], [-64, -114.6]] }, { id: 'lane-2', route: [[-54, -127.6], [-49, -127.6], [-49, -139]] }, { id: 'lane-3', route: [[-74.6, -138], [-74.6, -126]] }, { id: 'lane-4', route: [[-27, -128], [-37, -129]] }, { id: 'off-1', route: [[-44, -139.4], [-34.6, -145]] }, { id: 'off-2', route: [[-44, -147], [-41, -147.4]] }, { id: 'back-1', route: [[-62, -156], [-76, -157.4]] }, { id: 'ware-1', route: [[-25, -160], [-25, -176]] },
  { id: 'w-1', route: [[-24, -154.4]], wave: 'winch' }, { id: 'w-2', route: [[-34.4, -154.4]], wave: 'winch' }, { id: 'w-3', route: [[-83, -146]], wave: 'winch' }, { id: 'w-4', route: [[-36, -140.6]], wave: 'winch' },
  { id: 'nine', route: [[-72.6, -178], [-66, -170], [-50, -180]], perch: DECK, wave: 'winch' }, { id: 'end-1', route: [[-56, -178.8], [-56, -185]], wave: 'winch' }, { id: 'end-2', route: [[-41.6, -178.4], [-41.6, -188]], wave: 'winch' }, { id: 'end-3', route: [[-35.4, -184.6]], wave: 'winch', hp: 150 },
];
export const ammo: [number, number, number][] = [[-24.1, 0.74, -117.3], [-70, 1.05, -107], [-46.8, 1.05, -131.4], [-26, 1.05, -142.6], [-74, 1.05, -146.6], [-46.4, 0.71, -152.3], [-76, 1.05, -154.6], [-20.4, 1.15, -166], [-64, 1.05, -187.4], [-43.6, 1.1, -172.4]];
export const loot: Loot[] = [{ gun: 'longshore', x: -24.9, y: 0.78, z: -117.3, turn: 1.5 }, { gun: 'warden', x: -46.8, y: 1.1, z: -130.4, turn: 0.3 }];

// ---- what is in the rooms
fill('quay', -27.85, -117.85, -20.15, -110.15, 2.9, guards, [[-24.6, -115.6], [-26.6, -114], [-25.6, -116.4]], 1); fill('office', -49.85, -152.85, -38.15, -142.15, 3, guards, [[-47.25, -150.25], [-44, -144]], 2); fill('work', -39.85, -189.85, -31.15, -182.15, 2.9, guards, [[-35.25, -188.25], [-37, -184]], 1); fill('work', -32.85, -177.85, -17.15, -156.15, 5.4, guards, [], 2); B.base = 0;
