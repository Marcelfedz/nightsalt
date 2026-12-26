#!/usr/bin/env node
/**
 * Works out how much sky each point of the level sees and stores it as a small 3D picture, public/assets/ao.webp:
 * corners, rooms and the gaps behind crates get darker, and the renderer only has to look it up.
 * Run it again after changing src/sim/map.ts.    node scripts/bake.mjs    (NIGHTSALT_MISSION=2 for the second mission)
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { AO, AO_FILE } from '../src/sim/aogrid.ts';
import { boxes } from '../src/sim/map.ts';
import { free, ray, setGone } from '../src/sim/space.ts';
const RAYS = 40, REACH = 9, dirs = Array.from({ length: RAYS }, (_, i) => { const y = 1 - 2 * (i + 0.5) / RAYS, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
/** Open sky counts in full, open sideways a little less, and the ground gives some light back. */
function visible(x, y, z) { let s = 0, t = 0; for (const [dx, dy, dz] of dirs) { const w = dy > 0 ? 0.55 + 0.45 * dy : 0.28 * (1 + dy) + 0.06; t += w; const h = ray(x, y, z, dx, dy, dz, dy < 0 ? 4 : 40); if (h.d === Infinity) s += w; else s += w * Math.min(1, h.d / REACH) ** 1.3 * (dy < 0 ? 0.9 : 0.42); } return s / t; }
if (!isMainThread) { setGone([]); for (const b of boxes) if (b.ghost) b.h = 0; /* the salt heaps are cones: their boxes would darken their own skin */ const { from, to } = workerData, out = new Uint8Array((to - from) * AO.nx * AO.ny); for (let k = from; k < to; k++) for (let j = 0; j < AO.ny; j++) for (let i = 0; i < AO.nx; i++) { const x = AO.x + (i + 0.5) * AO.cell, y = (j + 0.5) * AO.cell, z = AO.z + (k + 0.5) * AO.cell; out[((k - from) * AO.ny + j) * AO.nx + i] = free(x, y - AO.cell / 2, z, AO.cell / 2, AO.cell) ? Math.max(1, Math.round(visible(x, y, z) * 255)) : 0; } parentPort.postMessage(out, [out.buffer]); }
else {
  const t = Date.now(), n = Math.max(2, Math.min(6, availableParallelism() - 3)), step = Math.ceil(AO.nz / n), all = new Uint8Array(AO.nx * AO.ny * AO.nz);
  await Promise.all(Array.from({ length: n }, (_, w) => new Promise((ok, no) => { const from = w * step, to = Math.min(AO.nz, from + step); if (from >= to) return ok(); new Worker(fileURLToPath(import.meta.url), { workerData: { from, to } }).on('message', (m) => { all.set(m, from * AO.nx * AO.ny); ok(); }).on('error', no); })));
  // a cell that touches something solid (0) takes the darkest of its free neighbours, so daylight cannot leak through a thin wall
  const at = (i, j, k) => i < 0 || j < 0 || k < 0 || i >= AO.nx || j >= AO.ny || k >= AO.nz ? 0 : all[(k * AO.ny + j) * AO.nx + i], out = all.slice(); for (let k = 0; k < AO.nz; k++) for (let j = 0; j < AO.ny; j++) for (let i = 0; i < AO.nx; i++) if (!at(i, j, k)) { let s = 256; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) { const v = at(i + a, j + b, k + d); if (v) s = Math.min(s, v); } out[(k * AO.ny + j) * AO.nx + i] = s > 255 ? 40 : s; }
  await sharp(out, { raw: { width: AO.nx, height: AO.ny * AO.nz, channels: 1 } }).webp({ lossless: true, effort: 6 }).toFile(`public/assets/${AO_FILE}.webp`); console.log(`${AO.nx}x${AO.ny}x${AO.nz} in ${((Date.now() - t) / 1000).toFixed(1)} s with ${n} workers`);
}
