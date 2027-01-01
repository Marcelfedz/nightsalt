/** Bodies, rays and routes against the level's boxes. Bodies are upright boxes that slide along walls and climb small steps. */
import { BOUNDS, boxes, glass, SEEDS, type Box } from './map.ts';
export const STEP = 0.46;
const gone = new Set<string>();
export let revision = 0;
export const isGone = (id: string) => gone.has(id);
export function setGone(ids: string[]) { gone.clear(); ids.forEach((i) => gone.add(i)); revision++; fillGrid(); }
export const solid = (b: Box) => !(b.id && gone.has(b.id));

// every box is filed in the 4 m cells it touches
const CELL = 4, NX = Math.ceil((BOUNDS.x1 - BOUNDS.x0 + 8) / CELL), NZ = Math.ceil((BOUNDS.z1 - BOUNDS.z0 + 8) / CELL);
const cells: Box[][] = Array.from({ length: NX * NZ }, () => []);
const cx = (x: number) => Math.min(NX - 1, Math.max(0, Math.floor((x - BOUNDS.x0 + 4) / CELL))), cz = (z: number) => Math.min(NZ - 1, Math.max(0, Math.floor((z - BOUNDS.z0 + 4) / CELL)));
for (const b of boxes) if (!b.soft) for (let i = cx(b.x - b.w / 2); i <= cx(b.x + b.w / 2); i++) for (let j = cz(b.z - b.d / 2); j <= cz(b.z + b.d / 2); j++) cells[j * NX + i].push(b);

// ---- windows
const broken = new Set<number>(), real = glass.map((g, i) => ({ g, i })).filter(({ g }) => g.blind === undefined);
export const isBroken = (i: number) => broken.has(i);
export const mend = () => broken.clear();
/** Whole windows that a shot of length `max` goes through; they are broken from now on. */
export function shatter(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number) {
  const out: number[] = []; for (const [i, g] of glass.entries()) { if (broken.has(i)) continue; const side = g.along === 'x', v = side ? dz : dx; if (Math.abs(v) < 1e-6) continue; const t = (side ? g.z - z : g.x - x) / v; if (t < 0 || t > max + 0.08) continue; const a = side ? x + dx * t - g.x : z + dz * t - g.z, h = y + dy * t; if (Math.abs(a) < g.w / 2 && h > g.y && h < g.y + g.h) { broken.add(i); out.push(i); } }
  return out;
}
/** Is there a whole window in the way of a body? */
const paned = (x: number, y: number, z: number, r: number, h: number) => real.some(({ g, i }) => !broken.has(i) && Math.abs(x - g.x) < (g.along === 'x' ? g.w / 2 : 0.05) + r && Math.abs(z - g.z) < (g.along === 'x' ? 0.05 : g.w / 2) + r && y < g.y + g.h && y + h > g.y);

function hits(x: number, y: number, z: number, r: number, h: number, fn: (b: Box) => void) {
  const i0 = cx(x - r), i1 = cx(x + r), j0 = cz(z - r), j1 = cz(z + r);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const b of cells[j * NX + i])
    if (solid(b) && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r && y < b.y + b.h - 1e-4 && y + h > b.y + 1e-4) fn(b);
}
export const free = (x: number, y: number, z: number, r: number, h: number) => { let ok = true; hits(x, y, z, r, h, () => { ok = false; }); return ok; };
/** The highest floor under the body that is not above `y`. */
export function floorAt(x: number, y: number, z: number, r: number) { let f = 0; hits(x, -1, z, r, 200, (b) => { const t = b.y + b.h; if (t <= y + 1e-3 && t > f) f = t; }); return f; }

export interface Body { x: number; y: number; z: number; vy: number; ground: boolean }
/** Moves by dx, dz (sliding) and by gravity; returns the landing speed when the body has just landed, else 0. */
export function move(b: Body, dx: number, dz: number, dt: number, r: number, h: number, gravity = 15) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
  for (let i = 0; i < n; i++) for (const [ax, az] of [[dx / n, 0], [0, dz / n]]) {
    if (!ax && !az) continue;
    const x = Math.min(BOUNDS.x1 - r, Math.max(BOUNDS.x0 + r, b.x + ax)), z = Math.min(BOUNDS.z1 - r, Math.max(BOUNDS.z0 + r, b.z + az));
    if (paned(x, b.y, z, r, h)) continue;
    if (free(x, b.y, z, r, h)) { b.x = x; b.z = z; continue; }
    const top = floorAt(x, b.y + STEP, z, r);
    if ((b.ground || b.vy <= 0) && top > b.y && free(x, top, z, r, h)) { b.x = x; b.z = z; b.y = top; }
  }
  b.vy -= gravity * dt; let y = b.y + b.vy * dt, landed = 0; const f = floorAt(b.x, b.y, b.z, r);
  if (b.vy > 0) { if (!free(b.x, y, b.z, r, h)) { y = b.y; b.vy = 0; } b.ground = false; }
  else if (y <= f || (b.ground && b.y - f < STEP)) { if (!b.ground) landed = -b.vy; y = f; b.vy = 0; b.ground = true; }
  else b.ground = false;
  b.y = y; return landed;
}

export interface Hit { d: number; box: Box | null; nx: number; ny: number; nz: number }
/** First box (or the ground) along a ray; d is Infinity when it flies away. */
export function ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, max = 200): Hit {
  const out: Hit = { d: Infinity, box: null, nx: 0, ny: 1, nz: 0 };
  if (dy < -1e-6) { const d = -y / dy; if (d >= 0 && d < max) out.d = d; }
  const lim = () => Math.min(max, out.d);
  let i = cx(x), j = cz(z); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ox = BOUNDS.x0 - 4, oz = BOUNDS.z0 - 4;
  let tx = dx ? ((i + (dx > 0 ? 1 : 0)) * CELL + ox - x) / dx : Infinity, tz = dz ? ((j + (dz > 0 ? 1 : 0)) * CELL + oz - z) / dz : Infinity;
  for (;;) {
    for (const b of cells[j * NX + i]) {
      if (!solid(b)) continue;
      let lo = 0, hi = lim(), ax = -1, ok = true;
      for (let k = 0; k < 3; k++) {
        const o = k === 0 ? x : k === 1 ? y : z, d = k === 0 ? dx : k === 1 ? dy : dz, a = k === 0 ? b.x - b.w / 2 : k === 1 ? b.y : b.z - b.d / 2, c = k === 0 ? b.x + b.w / 2 : k === 1 ? b.y + b.h : b.z + b.d / 2;
        if (Math.abs(d) < 1e-9) { if (o < a || o > c) { ok = false; break; } continue; }
        let t0 = (a - o) / d, t1 = (c - o) / d; if (t0 > t1) [t0, t1] = [t1, t0];
        if (t0 > lo) { lo = t0; ax = k; } if (t1 < hi) hi = t1; if (lo > hi) { ok = false; break; }
      }
      if (ok && lo < out.d && ax >= 0) { out.d = lo; out.box = b; out.nx = ax === 0 ? -Math.sign(dx) : 0; out.ny = ax === 1 ? -Math.sign(dy) : 0; out.nz = ax === 2 ? -Math.sign(dz) : 0; }
    }
    if (Math.min(tx, tz) > lim()) break;
    if (tx < tz) { i += sx; tx += CELL / Math.abs(dx); } else { j += sz; tz += CELL / Math.abs(dz); }
    if (i < 0 || j < 0 || i >= NX || j >= NZ) break;
  }
  return out;
}
export function sees(ax: number, ay: number, az: number, bx: number, by: number, bz: number) { const dx = bx - ax, dy = by - ay, dz = bz - az, n = Math.hypot(dx, dy, dz); return n < 0.05 || ray(ax, ay, az, dx / n, dy / n, dz / n, n).d >= n - 0.03; }

// ---- routes for guards: a half-metre grid of the ground, A* with eight neighbours
const G = 0.5, GX = Math.round((BOUNDS.x1 - BOUNDS.x0) / G), GZ = Math.round((BOUNDS.z1 - BOUNDS.z0) / G);
const floor = new Float32Array(GX * GZ), open = new Uint8Array(GX * GZ);
const gx = (i: number) => BOUNDS.x0 + (i % GX + 0.5) * G, gz = (i: number) => BOUNDS.z0 + (Math.floor(i / GX) + 0.5) * G;
const lands = boxes.filter((b) => b.land);
/** The height of the terrain: the highest terrace or step under a point. */
export const ground = (x: number, z: number) => { let g = 0; for (const b of lands) if (b.y + b.h > g && Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2) g = b.y + b.h; return g; };
export function fillGrid() {
  for (let i = 0; i < floor.length; i++) { const x = gx(i), z = gz(i); const base = ground(x, z); let f = floorAt(x, base + STEP, z, 0.05); if (!free(x, f, z, 0.38, 1.75)) { const up = floorAt(x, base + 0.95, z, 0.38); open[i] = up > f && free(x, up, z, 0.38, 1.75) ? 1 : 0; f = up; } else open[i] = 1; floor[i] = f; }
  // keep only what can be walked to: the tops of crates and salt heaps are not places to start a route from
  const seen = new Uint8Array(open.length), todo: number[] = []; for (const [x, z] of SEEDS) { const k = Math.floor((z - BOUNDS.z0) / G) * GX + Math.floor((x - BOUNDS.x0) / G); if (open[k] && !seen[k]) { seen[k] = 1; todo.push(k); } }
  while (todo.length) { const k = todo.pop()!, i = k % GX; for (const m of [i > 0 ? k - 1 : -1, i < GX - 1 ? k + 1 : -1, k - GX, k + GX]) if (m >= 0 && m < open.length && open[m] && !seen[m] && Math.abs(floor[m] - floor[k]) <= STEP) { seen[m] = 1; todo.push(m); } }
  open.set(seen);
}
fillGrid();
const near = (x: number, z: number) => {
  const i = Math.min(GX - 1, Math.max(0, Math.floor((x - BOUNDS.x0) / G))), j = Math.min(GZ - 1, Math.max(0, Math.floor((z - BOUNDS.z0) / G)));
  let best = -1, bd = Infinity;
  for (let r = 0; r < 6 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= GX || q >= GZ) continue; const k = q * GX + p; if (!open[k]) continue; const d = (gx(k) - x) ** 2 + (gz(k) - z) ** 2; if (d < bd) { bd = d; best = k; } }
  return best;
};
const cost = new Float32Array(GX * GZ), from = new Int32Array(GX * GZ), stamp = new Uint32Array(GX * GZ), shut = new Uint32Array(GX * GZ); let run = 0;
export type Point = { x: number; z: number };
export const walkable = (x: number, z: number) => { const i = Math.floor((x - BOUNDS.x0) / G), j = Math.floor((z - BOUNDS.z0) / G); return i >= 0 && j >= 0 && i < GX && j < GZ && !!open[j * GX + i]; };
/** Can a body walk the straight line? */
export function clear(ax: number, az: number, bx: number, bz: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25)); let f = -1;
  for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (!walkable(x, z)) return false; const g = floor[Math.floor((z - BOUNDS.z0) / G) * GX + Math.floor((x - BOUNDS.x0) / G)]; if (f >= 0 && Math.abs(g - f) > STEP) return false; f = g; }
  return true;
}
export function path(ax: number, az: number, bx: number, bz: number): Point[] {
  const s = near(ax, az), e = near(bx, bz); if (s < 0 || e < 0) return [];
  run++; const heap: [number, number][] = [[0, s]]; cost[s] = 0; stamp[s] = run; from[s] = -1; const ex = e % GX, ez = Math.floor(e / GX);
  const push = (v: [number, number]) => { let i = heap.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= v[0]) break; heap[i] = heap[p]; i = p; } heap[i] = v; };
  const pop = () => { const top = heap[0], v = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= v[0]) break; heap[i] = heap[c]; i = c; } heap[i] = v; } return top; };
  while (heap.length) {
    const k = pop()[1]; if (k === e) break; if (shut[k] === run) continue; shut[k] = run; const i = k % GX, j = Math.floor(k / GX);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue; const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= GX || q >= GZ) continue; const m = q * GX + p;
      if (!open[m] || shut[m] === run || Math.abs(floor[m] - floor[k]) > STEP || (a && b && !(open[j * GX + p] && open[q * GX + i]))) continue;
      const c = cost[k] + (a && b ? 1.414 : 1); if (stamp[m] === run && c >= cost[m]) continue; cost[m] = c; stamp[m] = run; from[m] = k; const hx = Math.abs(p - ex), hz = Math.abs(q - ez); push([c + Math.max(hx, hz) + 0.414 * Math.min(hx, hz), m]);
    }
  }
  if (s !== e && (stamp[e] !== run || shut[e] === undefined)) return [];
  const raw: Point[] = []; for (let k = e; k >= 0 && raw.length < 2000; k = from[k]) raw.push({ x: gx(k), z: gz(k) }); raw.reverse();
  const out: Point[] = []; let at = raw[0]; for (let i = 1; i < raw.length; i++) if (i === raw.length - 1 || !clear(at.x, at.z, raw[i + 1].x, raw[i + 1].z)) { out.push(raw[i]); at = raw[i]; }
  if (out.length && !clear(ax, az, out[0].x, out[0].z)) out.unshift(raw[0]); // brushing against a barrel: first step to the middle of a free square
  return out;
}
