/** The village and the quay: roofs, windows, doors, chimneys, posts and wires, and what floats alongside. The walls themselves are the level's boxes. */
import * as THREE from 'three';
import type { Box, builder, Lamp, Skin } from '../sim/build.ts';
type Made = ReturnType<typeof builder>;
type Level = { boxes: Box[]; lamps: Lamp[]; roofs: Made['roofs']; panes: Made['panes'] };
import { land, SEA } from '../sim/land.ts';
type Bar = (x: number, y: number, z: number, w: number, h: number, d: number, tint?: number) => THREE.BufferGeometry;
const white = (g: THREE.BufferGeometry, c = 0xffffff) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const quad = (p: number[][], scale: number, c = 0xffffff) => { const [a, b, d, e] = p.map((q) => new THREE.Vector3(...q)), g = new THREE.BufferGeometry(), v = [a, b, d, a, d, e], u = b.clone().sub(a), l = u.length(), t = e.clone().sub(a).length(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap((q) => q.toArray()), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, l, 0, l, t, 0, 0, l, t, 0, t].map((n) => n / scale), 2)); g.computeVertexNormals(); g.setIndex([0, 1, 2, 3, 4, 5]); return white(g, c); };
const tri = (p: number[][], scale: number) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap(([x, y, z]) => [(x + z) / scale, y / scale]), 2)); g.computeVertexNormals(); g.setIndex([0, 1, 2]); return white(g); };
export interface Pieces { put: (skin: Skin, ...g: THREE.BufferGeometry[]) => void; bar: Bar }

function roof({ put, bar }: Pieces, r: Level['roofs'][number]) {
  const o = 0.38, e = 0.42, half = (r.along === 'z' ? r.w : r.d) / 2, len = (r.along === 'z' ? r.d : r.w) / 2, drop = r.rise * o / half, at = (s: number, y: number, l: number) => r.along === 'z' ? [r.x + s, y, r.z + l] : [r.x + l, y, r.z - s], y = r.y, top = y + r.rise;
  for (const s of [-1, 1]) { const low = s * (half + o), a = [at(low, y - drop, s * (len + e)), at(low, y - drop, -s * (len + e)), at(0, top, -s * (len + e)), at(0, top, s * (len + e))]; put('tiles', quad(a, 2.2)); put('planks', quad([a[3], a[2], a[1], a[0]].map((q) => [q[0], q[1] - 0.09, q[2]]), 2, 0x8d8078)); for (const l of [-1, 1]) { const t = at(low, y - drop, l * (len + e)), u = at(0, top, l * (len + e)); put('planks', quad(s * l > 0 ? [t, u, [u[0], u[1] - 0.17, u[2]], [t[0], t[1] - 0.17, t[2]]] : [u, t, [t[0], t[1] - 0.17, t[2]], [u[0], u[1] - 0.17, u[2]]], 1.2, 0x9a8a80)); } } // the ends of the roof
  for (const l of [-1, 1]) { const g = [at(-half, y, l * len), at(half, y, l * len), at(0, top, l * len)]; put(r.skin, tri(l > 0 ? g : [g[1], g[0], g[2]], 3)); }
  const ridge = at(0, top - 0.03, 0); put('tiles', r.along === 'z' ? bar(ridge[0], ridge[1], ridge[2], 0.24, 0.11, len * 2 + e * 2, 0xd8c8bc) : bar(ridge[0], ridge[1], ridge[2], len * 2 + e * 2, 0.11, 0.24, 0xd8c8bc)); if (half < 6 && r.skin !== 'planks') { const c = at(half * 0.45, y + r.rise * 0.3, len * 0.55); put('white', bar(c[0], c[1], c[2], 0.62, r.rise * 0.7 + 0.75, 0.62)); put('concrete', bar(c[0], c[1] + r.rise * 0.7 + 0.75, c[2], 0.76, 0.1, 0.76)); }
}
/** Frames, sills and shutters; the lit panes glow and are returned apart. */
function openings({ put, bar }: Pieces, panes: Level['panes'], glass: { lit: THREE.BufferGeometry[]; dark: THREE.BufferGeometry[] }) {
  for (const [k, p] of panes.entries()) {
    const side = p.face === 'n' || p.face === 's', s = p.face === 's' || p.face === 'e' ? 1 : -1, box = (a: number, y: number, out: number, w: number, h: number, d: number, c: number) => side ? bar(p.x + a, y, p.z + s * out, w, h, d, c) : bar(p.x + s * out, y, p.z + a, d, h, w, c), low = p.y - p.h / 2, colour = p.door ? 0x7b5a45 : [0x4f6f78, 0x6b7d5a, 0x7a4a3c][Math.floor(p.z / 11 + 9) % 3];
    if (p.door) { put('planks', box(0, low, 0.03, p.w, p.h, 0.07, colour)); put('concrete', box(0, low - 0.02, 0.28, p.w + 0.5, 0.14, 0.6, 0xffffff)); put('rust', box(p.w * 0.36, low + p.h * 0.45, 0.09, 0.05, 0.12, 0.05, 0xd8c080)); } else { (p.lit ? glass.lit : glass.dark).push(box(0, low, 0.012, p.w, p.h, 0.03, 0xffffff)); put('planks', box(0, low + p.h / 2 - 0.02, 0.04, p.w, 0.04, 0.05, 0xd9d0c4), box(0, low, 0.04, 0.045, p.h, 0.05, 0xd9d0c4)); for (const a of [-1, 1]) if ((k + a) % 5) put('planks', box(a * (p.w * 0.78), low, 0.05, p.w * 0.5, p.h, 0.05, colour)); }
    for (const a of [-1, 1]) put('planks', box(a * p.w / 2, low, 0.05, 0.07, p.h + 0.06, 0.1, 0xcfc6ba)); put('planks', box(0, low + p.h, 0.05, p.w + 0.14, 0.08, 0.11, 0xcfc6ba)); if (!p.door) put('concrete', box(0, low - 0.08, 0.08, p.w + 0.24, 0.08, 0.2, 0xffffff));
  }
}
/** Houses on the slope, only to be seen: the village goes on. */
const UPHILL: [number, number, number, number, number, Skin][] = [[74, 34, 8, 6, 0.3, 'white'], [79, 18, 7, 9, -0.2, 'ochre'], [90, 40, 9, 7, 0.5, 'white'], [96, 24, 7, 7, 0.1, 'white'], [72, -4, 9, 7, 0.4, 'ochre'], [88, 2, 8, 8, -0.3, 'white'], [106, 12, 9, 7, 0.2, 'ochre'], [112, 34, 7, 8, 0.7, 'white']];
/** A post with an arm for a lamp out in the open, standing on `foot`. */
function hang({ put, bar }: Pieces, l: Lamp, s: number, foot: number) { const h = l.y - foot + 0.55; put('rust', white(new THREE.CylinderGeometry(0.055, 0.085, h, 10).translate(l.x + s * 0.85, foot + h / 2, l.z), 0x3b4045), bar(l.x + s * 0.42, l.y + 0.42, l.z, 0.95, 0.06, 0.06, 0x3b4045), bar(l.x, l.y + 0.26, l.z, 0.04, 0.2, 0.04, 0x3b4045), white(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 10).translate(l.x + s * 0.85, foot + 0.15, l.z), 0x3b4045)); }
/** `village` adds what only the salt works have: the houses uphill, the quay, the crane and the wires. */
export function town(p: Pieces, { boxes, lamps, panes, roofs }: Level, village: boolean) {
  const glass = { lit: [] as THREE.BufferGeometry[], dark: [] as THREE.BufferGeometry[] }; roofs.forEach((r) => roof(p, r)); openings(p, panes, glass);
  for (const l of lamps) if (l.post) hang(p, l, 1, l.y - 4.4);
  if (!village) return glass;
  for (const [k, [x, z, w, d, turn, skin]] of UPHILL.entries()) {
    const y = Math.min(land(x - w / 2, z), land(x + w / 2, z)) - 0.3, h = 3.6 + (k % 3) * 0.9, m = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(turn)), local: Pieces = { put: (s, ...g) => p.put(s, ...g.map((q) => q.applyMatrix4(m))), bar: p.bar }; local.put(skin, p.bar(0, y, 0, w, h, d)); roof(local, { x: 0, z: 0, w, d, y: y + h, rise: 1.9, along: k % 2 ? 'x' : 'z', skin });
    for (const a of [-0.28, 0.28]) { const g = p.bar(-w / 2 - 0.02, y + 1.5 + (k % 3) * 0.3, a * d, 0.06, 1.2, 0.95).applyMatrix4(m); ((k * 2 + (a > 0 ? 1 : 0)) % 3 ? glass.lit : glass.dark).push(g); }
  }
  // the quay: a wall down into the water, a kerb, bollards, and tyres for the boats to lean on
  p.put('concrete', p.bar(-43.95, -4, -15.5, 0.5, 4.02, 125)); p.put('concrete', p.bar(-43.8, 0, -15.5, 0.42, 0.24, 125)); for (let z = -72; z < 46; z += 7.5) p.put('rust', white(new THREE.CylinderGeometry(0.15, 0.19, 0.5, 12).translate(-43, 0.25, z), 0x6d7074), white(new THREE.CylinderGeometry(0.23, 0.2, 0.12, 12).translate(-43, 0.52, z), 0x6d7074));
  // tyres left on the quay
  for (const b of boxes) if (b.skin === 'tyre') p.put('rust', white(new THREE.TorusGeometry(0.33, 0.14, 10, 22).rotateX(Math.PI / 2).translate(b.x, b.y + 0.15, b.z), 0x1d1e21));
  // every lamp out in the open hangs from something: a post with an arm
  for (const l of lamps) if (l.y > 4 && !(l.x > 9 && l.x < 28 && l.z < -24) && !(l.x < -34 && l.z < -20) && !(Math.abs(l.x - 1) < 3 && l.z < -60)) hang(p, l, l.x > 41.8 ? 1 : -1, 0);
  // the crane: braces, a trolley and its hook
  for (const x of [-42.4, -34.4]) for (const s of [-1, 1]) p.put('rust', p.bar(0, 0, 0, 0.18, 6.6, 0.18).translate(0, -3.3, 0).rotateX(s * 0.8).translate(x, 5.2, -27)); p.put('rust', p.bar(-38.4, 8.55, -27, 9.6, 0.5, 0.8, 0xd0a040), p.bar(-46.5, 8.6, -27, 9, 0.4, 0.5, 0xd0a040), p.bar(-46, 7.9, -27, 1.4, 0.7, 1.6, 0x8a8f92), p.bar(-46, 3.4, -27, 0.05, 4.6, 0.05, 0x55585c), p.bar(-46, 2.9, -27, 0.4, 0.55, 0.3, 0xb8862f), p.bar(-34.4, 6.4, -27, 1.7, 1.9, 1.9, 0x8d9a92));
  // electricity comes down the street
  const poles: [number, number][] = [[31.2, 45.4], [31.2, 27], [31.2, 9.6], [57.6, 20], [64, -8]]; const heads = poles.map(([x, z]) => { const y = x > 57 ? land(x, z) : 0; p.put('planks', white(new THREE.CylinderGeometry(0.1, 0.15, 7.4, 9).translate(x, y + 3.7, z), 0x8d7d70), p.bar(x, y + 6.7, z, 1.7, 0.12, 0.12, 0x8d7d70)); return new THREE.Vector3(x, y + 6.9, z); }); for (let i = 0; i + 1 < heads.length; i++) for (const o of [-0.7, 0.7]) { const a = heads[i], b = heads[i + 1], c = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((t) => new THREE.Vector3(a.x + (b.x - a.x) * t + o, a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * 0.8, a.z + (b.z - a.z) * t))); p.put('rust', white(new THREE.TubeGeometry(c, 14, 0.014, 4), 0x222428)); }
  return glass;
}
/** Where boats lie: [kind, x, z, turn]. */
export const MOORED: ['trawler' | 'rowboat', number, number, number, number][] = [['trawler', -46.6, 26, 0.03, 0x2f5f6b], ['rowboat', -45.8, 38, 0.2, 0x7d9aa3], ['rowboat', -46, 15.6, -0.15, 0x9a6f55], ['trawler', -46.7, -7, 3.1, 0x7a3a30], ['trawler', -46.6, -42, -0.02, 0x59704f], ['rowboat', -45.9, -56, 0.3, 0x8a8f70]];
export const FLOAT = SEA;
