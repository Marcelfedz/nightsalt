/** Boats, shaped plank by plank: a hull is a row of ribs, each a curve from the gunwale to the keel. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
interface Lines { long: number; wide: number; deep: number; /** How much the bow and the stern rise. */ sheer: number; stern: number; thick: number }
const paint = (g: THREE.BufferGeometry, c: THREE.Color | ((x: number, y: number, z: number) => THREE.Color)) => { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) (typeof c === 'function' ? c(p.getX(i), p.getY(i), p.getZ(i)) : c).toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.index) g = g.toNonIndexed(); return g; };
/** The bow points to -z; y = 0 is the lowest point of the keel. */
function hull(l: Lines, outside: (x: number, y: number, z: number) => THREE.Color, inside: THREE.Color) {
  const N = 30, M = 9, side = (inner: number) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) { const t = i / N, bow = 1 - t, w = l.wide / 2 * Math.min(1, Math.pow(Math.sin(Math.min(1, t * 1.25) * Math.PI / 2), 0.62)) * (1 - (1 - l.stern) * Math.max(0, (t - 0.62) / 0.38) ** 2), rise = l.sheer * (bow ** 3 + 0.35 * t ** 4), keel = l.deep * 0.75 * Math.max(0, bow - 0.78) ** 2 / 0.05 * 0.9, z = -l.long / 2 + t * l.long - bow ** 6 * l.long * 0.03;
      for (let j = -M; j <= M; j++) { const s = Math.abs(j) / M, a = s ** 0.8 * Math.PI / 2, x = Math.sign(j) * Math.max(0, w - inner) * Math.sin(a) ** 0.72, y = keel + inner + (l.deep + rise - keel - inner * (s > 0.99 ? 1 : 1)) * (1 - Math.cos(a) ** 1.15); pos.push(x, y, z); uv.push(z / 1.3, (j / M) * l.deep * 1.25); } }
    const K = M * 2 + 1; for (let i = 0; i < N; i++) for (let j = 0; j < K - 1; j++) { const a = i * K + j, b = a + 1, c = a + K, d = c + 1; idx.push(...(inner ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return { g, pos, K };
  };
  const out = side(0), inn = side(l.thick), rim: number[] = [], ruv: number[] = [], ends: number[] = [], at = (p: number[], k: number) => p.slice(k * 3, k * 3 + 3);
  for (let i = 0; i < N; i++) for (const j of [0, out.K - 1]) { const a = at(out.pos, i * out.K + j), b = at(out.pos, (i + 1) * out.K + j), c = at(inn.pos, i * out.K + j), d = at(inn.pos, (i + 1) * out.K + j), q = j ? [a, b, c, b, d, c] : [a, c, b, b, c, d]; for (const v of q) { rim.push(v[0] * 1.02, v[1] + 0.015, v[2]); ruv.push(v[2] / 1.3, v[0]); } }
  { const i = N * out.K; for (let j = 0; j < out.K - 1; j++) for (const [p, flip] of [[out.pos, false], [inn.pos, true]] as const) { const a = at(p, i + j), b = at(p, i + j + 1), c = [0, at(p, i)[1], a[2]]; ends.push(...(flip ? [...a, ...c, ...b] : [...a, ...b, ...c])); } } // the transom
  const flat = (v: number[], u?: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u ?? v.flatMap((_, k) => k % 3 ? [] : [v[k] / 1.3, v[k + 1]]), 2)); g.computeVertexNormals(); return g; };
  return [paint(out.g, outside), paint(inn.g, inside), paint(flat(rim, ruv), inside.clone().multiplyScalar(0.8)), paint(flat(ends), outside)];
}
const plank = (w: number, h: number, d: number, x: number, y: number, z: number, c: THREE.Color, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(w, d) / 1.3, uv.getY(i) * 0.25); g.rotateZ(rz).rotateY(ry).translate(x, y, z); return paint(g, c); };
const round = (r0: number, r1: number, len: number, x: number, y: number, z: number, c: THREE.Color, rx = 0, rz = 0, n = 10) => paint(new THREE.CylinderGeometry(r1, r0, len, n).rotateX(rx).rotateZ(rz).translate(x, y, z), c);
const C = (h: number) => new THREE.Color(h), wood = C(0xb99c7c), worn = C(0x8d7763);
/** A rowing boat, four metres long. */
export function rowboat(colour = 0x7d9aa3) { const t = C(colour), low = C(0x6b3a30), l = { long: 4, wide: 1.5, deep: 0.5, sheer: 0.26, stern: 0.72, thick: 0.035 }; return mergeGeometries([...hull(l, (_, y) => y < 0.2 ? low : t, wood), ...[-0.65, 0.35, 1.35].map((z) => plank(1.3 - Math.max(0, z - 0.8) * 0.25, 0.035, 0.24, 0, 0.37, z, worn)), plank(0.5, 0.02, 2.6, 0, 0.09, 0.1, worn), ...[-1, 1].flatMap((s) => [round(0.022, 0.022, 2.5, s * 0.3, 0.44, 0.25, wood, Math.PI / 2 - 0.02), plank(0.13, 0.02, 0.55, s * 0.3, 0.47, -1.05, wood), round(0.014, 0.014, 0.12, s * 0.72, 0.58, -0.1, C(0x4a4d50))])])!; }
/** A small fishing boat with a wheelhouse, eight metres long. */
export function trawler(colour = 0x2f5f6b) {
  const t = C(colour), low = C(0x7a3226), white = C(0xd9d3c8), dark = C(0x2a2d31), l = { long: 8.4, wide: 2.9, deep: 1.5, sheer: 0.75, stern: 0.8, thick: 0.07 }, y = 1.12; const glass = C(0x1b242b);
  return mergeGeometries([...hull(l, (_, h) => h < 0.55 ? low : h > 1.5 ? white : t, white), plank(2.45, 0.06, 6.2, 0, y - 0.05, 0.5, worn), plank(1.5, 1.95, 1.7, 0, y + 0.95, 0.6, white), plank(1.8, 0.09, 2.1, 0, y + 1.98, 0.55, t), plank(1.3, 0.62, 0.03, 0, y + 1.42, -0.27, glass), ...[-1, 1].map((s) => plank(0.03, 0.6, 1.2, s * 0.765, y + 1.42, 0.6, glass)), plank(0.7, 1.65, 0.03, 0.2, y + 0.85, 1.465, worn),
    round(0.05, 0.035, 3.4, 0, y + 3.5, 0.9, dark), round(0.03, 0.03, 2.4, 0, y + 2.9, 2, dark, 1.05), plank(0.9, 0.5, 0.6, -0.5, y + 0.25, 2.7, C(0x9a6a3c)), plank(0.7, 0.35, 0.6, 0.65, y + 0.18, 3, C(0x5a7a86)), round(0.28, 0.28, 0.7, 0, y + 0.45, -2, dark, 0, Math.PI / 2, 14), ...[-2.6, -1, 0.8, 2.6].flatMap((z) => [-1, 1].map((s) => paint(new THREE.TorusGeometry(0.24, 0.09, 8, 18).rotateY(Math.PI / 2).translate(s * (z < -2 ? 1.2 : 1.45), 1.12, z), dark)))])!;
}
