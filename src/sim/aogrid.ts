import { BOUNDS, look, MISSION } from './map.ts';
/** The grid of the baked sky visibility. Shared by scripts/bake.mjs and the renderer. */
const cell = 0.3, x = BOUNDS.x0 - 1.4, z = BOUNDS.z0 - 1;
export const AO_FILE = MISSION === 1 ? 'ao' : `ao${MISSION}`;
export const AO = { cell, x, z, nx: Math.ceil((BOUNDS.x1 + 1.4 - x) / cell), ny: look.tall, nz: Math.ceil((BOUNDS.z1 + 1 - z) / cell) };
