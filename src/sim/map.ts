/** The level being played. It is chosen once, when the page (or the test) starts: `?mission=2`, or NIGHTSALT_MISSION=2. */
import * as one from './level1.ts';
import * as two from './level2.ts';
import * as three from './level3.ts';
import * as four from './level4.ts';
export * from './build.ts';
const asked = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('mission') : (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.NIGHTSALT_MISSION;
const LEVELS = [one, two, three, four];
export const MISSION = Math.min(LEVELS.length, Math.max(1, Math.floor(Number(asked)) || 1));
export const { BOUNDS, LANDING, START, SEEDS, things, rooms, glass, boxes, pans, lamps, roofs, panes, mounds, guards, ammo, loot, inPan, look } = LEVELS[MISSION - 1] as typeof one;
/** The first level is also what can be seen from the rest of the island. */
export const island = one;
