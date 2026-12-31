/** The level being played. It is chosen once, when the page (or the test) starts: `?mission=2`, or NIGHTSALT_MISSION=2. */
import * as one from './level1.ts';
import * as two from './level2.ts';
export * from './build.ts';
const asked = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('mission') : (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.NIGHTSALT_MISSION;
export const MISSION = asked === '2' ? 2 : 1;
export const { BOUNDS, LANDING, START, SEEDS, things, rooms, glass, boxes, pans, lamps, roofs, panes, mounds, guards, ammo, loot, inPan } = MISSION === 2 ? two : one;
/** The first level is also what can be seen from the rest of the island. */
export const island = one;
