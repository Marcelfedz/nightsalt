/** What each later mission has of its own, besides its boxes: the arms of the cranes, the ship alongside, the numbers. */
import * as THREE from 'three';
import type { Box } from '../sim/build.ts';
import type { Pieces } from './town.ts';
import { cranes } from '../sim/level3.ts';
import { PORT, SEA } from '../sim/land.ts';
export const tint = (g: THREE.BufferGeometry, c: number) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
/** A bar between two points. */
export const strut = (a: number[], b: number[], t: number, c: number) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), l = p.distanceTo(q); return tint(new THREE.CylinderGeometry(t, t, l, 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize())).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), c); };
/** Words or numbers painted on something. */
export function sign(text: string, w: number, h: number, ink = '#f2efe6', ground = '') { const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const g = c.getContext('2d')!; if (ground) { g.fillStyle = ground; g.fillRect(0, 0, c.width, c.height); } g.fillStyle = ink; g.font = `700 ${c.height * 0.86}px 'Barlow Condensed', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height * 0.54, c.width * 0.94); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: !ground, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); }

/** Arms of the cranes, the edge of the quay and the freighter tied up at it. */
export function port({ put, bar }: Pieces) {
  const YELLOW = 0xc99a3a, x0 = PORT.x0;
  for (const c of cranes) {
    const y = 10.7, tip = c.x - 27, top = y + 7.5; // the arm reaches out over the water, held by stays from a mast
    for (const s of [-0.9, 0.9]) { put('rust', strut([c.x + 5, y, c.z + s], [tip, y, c.z + s * 0.6], 0.11, YELLOW)); for (let i = 0; i < 12; i++) { const a = c.x + 4 - i * 2.55; put('rust', strut([a, y, c.z + s], [a - 1.27, y + 1.5, c.z], 0.05, YELLOW), strut([a - 1.27, y + 1.5, c.z], [a - 2.55, y, c.z + s], 0.05, YELLOW)); } put('rust', strut([c.x + 1.6, y, c.z + s * 1.6], [c.x, top, c.z], 0.13, YELLOW), strut([c.x - 1.6, y, c.z + s * 1.6], [c.x, top, c.z], 0.13, YELLOW)); }
    put('rust', strut([c.x + 5, y + 1.5, c.z], [tip + 1, y + 1.5, c.z], 0.09, YELLOW), strut([c.x, top, c.z], [tip + 3, y + 1.6, c.z], 0.035, 0x4a4e54), strut([c.x, top, c.z], [c.x - 13, y + 1.6, c.z], 0.035, 0x4a4e54), strut([c.x, top, c.z], [c.x + 5, y + 1.5, c.z], 0.035, 0x4a4e54), bar(c.x + 4.6, y - 0.6, c.z, 2.2, 1.9, 2, 0x5a5d60));
    const hook = c.x - 17; put('rust', bar(hook, y - 0.5, c.z, 1.5, 0.5, 1.7, 0x5a5d60), strut([hook, y - 0.5, c.z - 0.3], [hook, 5.6, c.z - 0.3], 0.025, 0x33363a), strut([hook, y - 0.5, c.z + 0.3], [hook, 5.6, c.z + 0.3], 0.025, 0x33363a), bar(hook, 5, c.z, 0.6, 0.7, 0.9, YELLOW));
    for (const dz of [-3.4, 3.4]) put('rust', strut([c.x - 4, 0.8, c.z + dz], [c.x + 4, 7.4, c.z + dz], 0.09, YELLOW), strut([c.x + 4, 0.8, c.z + dz], [c.x - 4, 7.4, c.z + dz], 0.09, YELLOW)); for (const dx of [-4, 4]) put('rust', bar(c.x + dx, 0, c.z, 0.5, 0.45, 8.4, 0x5a5d60));
    put('rust', strut([c.x + 4.5, 0, c.z - 3.2], [c.x + 4.5, 8.8, c.z - 3.2], 0.03, 0x8a8f94), strut([c.x + 4.5, 0, c.z - 2.7], [c.x + 4.5, 8.8, c.z - 2.7], 0.03, 0x8a8f94)); for (let i = 1; i < 28; i++) put('rust', bar(c.x + 4.5, i * 0.31, c.z - 2.95, 0.03, 0.03, 0.5, 0x8a8f94)); // the ladder
  }
  const mid = (PORT.z0 + PORT.z1) / 2, len = PORT.z1 - PORT.z0; put('concrete', bar(x0 - 0.2, -5, mid, 0.6, 5.02, len), bar(x0 + 0.1, 0, mid, 0.5, 0.22, len));
  for (let z = PORT.z0 + 6; z < PORT.z1; z += 9) put('rust', tint(new THREE.CylinderGeometry(0.17, 0.21, 0.5, 12).translate(x0 + 0.9, 0.25, z), 0x3d4043), tint(new THREE.TorusGeometry(0.55, 0.2, 8, 18).rotateY(Math.PI / 2).translate(x0 - 0.7, -0.5, z + 3), 0x1b1c1e));
  // rails the cranes run on
  for (const x of [-79.4, -71.4]) put('rust', bar(x, 0.004, mid, 0.09, 0.03, len - 2, 0x8b8f94));
}
/** The freighter Halden Grey came in: a hull, hatches, and a white house at the stern. */
export function freighter(hull: THREE.Material, white: THREE.Material, lit: THREE.Material, dark: THREE.Material) {
  const g = new THREE.Group(), L = 62, W = 6.2, line = (k: number) => { const s = new THREE.Shape(); s.moveTo(-L / 2, -W * k); s.lineTo(L / 2 - 11, -W * k); s.quadraticCurveTo(L / 2 - 2, -W * k * 0.9, L / 2 + 1.5, 0); s.quadraticCurveTo(L / 2 - 2, W * k * 0.9, L / 2 - 11, W * k); s.lineTo(-L / 2, W * k); s.closePath(); return s; };
  const body = new THREE.ExtrudeGeometry(line(1), { depth: 7.4, bevelEnabled: false, curveSegments: 14 }).rotateX(-Math.PI / 2).translate(0, -3, 0), p = body.attributes.position, uv = body.attributes.uv; for (let i = 0; i < p.count; i++) { if (p.getY(i) < 0) { p.setZ(i, p.getZ(i) * 0.78); if (p.getX(i) > L / 2 - 12) p.setX(i, p.getX(i) - 3.5); } uv.setXY(i, p.getX(i) / 3, p.getY(i) / 3); } body.computeVertexNormals(); tint(body, 0xffffff); g.add(new THREE.Mesh(body, hull));
  const add = (x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material) => { const b = tint(new THREE.BoxGeometry(w, h, d), 0xffffff), o = new THREE.Mesh(b, m); o.position.set(x, y + h / 2, z); g.add(o); return o; };
  for (const x of [-10, 2, 14]) add(x, 4.4, 0, 9.4, 1.3, 8.4, hull); add(-24.5, 4.4, 0, 10, 3, 11, white); add(-25, 7.4, 0, 8.4, 2.8, 10, white); add(-25.4, 10.2, 0, 6.4, 2.6, 11.6, white); add(-26.6, 12.8, 0, 2.6, 3.4, 2.6, hull); for (const y of [5.4, 8.3]) for (let z = -4; z <= 4; z += 1.6) add(-19.44 + (y > 6 ? -1.3 : 0), y, z, 0.06, 0.8, 0.8, (z * 5 + y * 3) % 3 > 1 ? lit : dark); add(-22.16, 11, 0, 0.06, 1.1, 10.4, lit); for (let x = -28; x < -20; x += 1.8) for (const s of [-1, 1]) add(x, 5.4, s * 5.52, 0.8, 0.8, 0.06, x % 2 ? lit : dark);
  add(8, 4.4, 0, 0.5, 11, 0.5, white); add(25.6, 4.4, 0, 0.35, 7, 0.35, white); g.traverse((o) => { o.castShadow = o.receiveShadow = true; }); g.position.y = SEA; return g;
}

// ---- the power station
const CONE = (r1: number, r0: number, h: number, x: number, y: number, z: number, c: number, n = 24) => tint(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), c);
/** A surface laid out in metres, for round things. */
const wrapped = (g: THREE.BufferGeometry, u: number, v: number) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; };
export function station4({ put, bar }: Pieces, boxes: Box[]) {
  for (const b of boxes) {
    const { x, y, z, w, h, d } = b;
    if (b.skin === 'turbine') { // casing on its side, with rings and bolts, a shaft to the generator at the east end
      const lie = (r: number, l: number, cx: number, c: number) => wrapped(tint(new THREE.CylinderGeometry(r, r, l, 30).rotateZ(Math.PI / 2).translate(cx, y + 1.15, z), c), r * 3, l / 2); put('rust', lie(1.35, 4.4, x - 3.6, 0x7d8f8a), lie(1.05, 2.2, x - 0.4, 0x7d8f8a), lie(0.32, 3, x + 1.6, 0xa9adb0), lie(1.2, 3.8, x + 4.4, 0x8d6a42)); for (const o of [-5.7, -4.3, -2.9, -1.5, 0.65]) put('rust', lie(o > 0 ? 1.15 : o > -1.6 ? 1.2 : 1.47, 0.16, x + o, 0x5b6a66)); for (const o of [2.6, 3.8, 5, 6.2]) put('rust', lie(1.27, 0.12, x + o, 0x6a4d30));
      for (const o of [-4.6, -2.4, 3.4, 5.4]) put('concrete', bar(x + o, y, z, 0.5, 0.7, 2.6)); for (const s of [-1, 1]) put('rust', strut([x - 4.4, y + 2.2, z + s * 0.6], [x - 4.4, 7, z + s * 0.6], 0.24, 0xa04a34), strut([x - 2.4, y + 2.2, z + s * 0.5], [x - 2.4, 7, z + s * 0.5], 0.16, 0x9aa0a4)); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; put('rust', tint(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 6).rotateZ(Math.PI / 2).translate(x - 5.84, y + 1.15 + Math.cos(a) * 1.2, z + Math.sin(a) * 1.2), 0xb9bcbe)); }
    } else if (b.skin === 'chimney') { put('concrete', wrapped(CONE(1.25, 1.95, h, x, y, z, 0xd2ccc8, 28), 4, h / 3)); for (const k of [0.72, 0.84, 0.95]) put('rust', CONE(1.32 + (1 - k) * 0.72, 1.36 + (1 - k) * 0.72, 1.5, x, h * k - 1, z, k === 0.84 ? 0xd8d2ca : 0xa63f2c)); put('concrete', bar(x, 0, z, 4.4, 1.2, 4.4)); for (let i = 3; i < h - 1; i += 0.5) { const r = 1.95 - (i / h) * 0.7 + 0.12; put('rust', bar(x + r, i, z, 0.03, 0.03, 0.5, 0x8a8f94)); } }
    else if (b.skin === 'tank') { put('concrete', CONE(w / 2, w / 2, h, x, y, z, 0xdfe0e2, 40)); put('rust', CONE(w / 2 + 0.06, w / 2 + 0.06, 0.16, x, h - 0.16, z, 0x8a8f94, 40), CONE(w / 2 + 0.05, w / 2 + 0.05, 0.12, x, h * 0.48, z, 0x8a8f94, 40), CONE(w / 2 + 0.3, w / 2 + 0.3, 0.3, x, 0, z, 0x6d6f72, 40), CONE(0.3, w / 2, 0.7, x, h, z, 0xb6b9bb, 40)); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 1.3, r = w / 2 + 0.35; put('rust', bar(x + Math.cos(a) * r, 0.3 + i * 0.27, z + Math.sin(a) * r, 0.62, 0.05, 0.62, 0x777c80)); } }
    else if (b.skin === 'transformer') { put('rust', bar(x, y + 0.25, z, w - 1, h - 0.9, d - 0.7, 0x77857f), bar(x, y, z, w, 0.25, d, 0x565a5d), bar(x + 0.9, h - 0.65, z, 0.7, 0.55, 1.7, 0x6a7771)); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) put('rust', bar(x - 1.1 + i * 0.28, y + 0.45, z + s * (d / 2 - 0.2), 0.07, h - 1.35, 0.36, 0x6a7771)); for (const o of [-0.8, 0, 0.8]) { for (let k = 0; k < 5; k++) put('concrete', CONE(0.13 - k * 0.012, 0.15 - k * 0.012, 0.1, x + o * 0.9 - 0.3, h - 0.65 + k * 0.15, z, 0x8a5a46, 14)); put('rust', CONE(0.03, 0.03, 0.95, x + o * 0.9 - 0.3, h - 0.65, z, 0xb9bcbe, 8)); } }
  }
  // busbars over the transformers, held by portals, and lines that leave towards the island
  for (const z of [-258, -247]) { for (const x of [45, 53, 61, 69]) put('rust', bar(x, 0, z - 2, 0.22, 6.4, 0.22, 0x8d9398)); put('rust', bar(57, 6.3, z - 2, 24.4, 0.22, 0.22, 0x8d9398)); for (const o of [-0.7, 0, 0.7]) { put('rust', strut([45, 5.5, z + o - 1], [69, 5.5, z + o - 1], 0.03, 0xb07a4a)); for (const x of [49, 57, 65]) put('rust', strut([x + o * 0.9 - 0.3, 2.9, z], [x + o * 0.9 - 0.3, 5.5, z + o - 1], 0.018, 0x2a2c2f)); } }
  // pipes from the hall to the tanks, and the overhead crane of the hall
  for (const [y, c] of [[3.9, 0xa04a34], [4.5, 0x9aa0a4]]) { put('rust', strut([34, y, -278], [45, y, -278], 0.2, c), strut([45, y, -278], [45, 1, -278], 0.2, c)); } for (const x of [37, 41.5]) put('rust', bar(x, 0, -278, 0.16, 4.8, 0.16, 0x6d7176)); put('rust', bar(19, 6.1, -266.8, 29.4, 0.5, 0.35, 0xc99a3a), bar(23, 5.5, -266.8, 1.2, 0.6, 1, 0x5a5d60), strut([23, 5.5, -266.8], [23, 3.6, -266.8], 0.02, 0x2a2c2f), bar(23, 3.3, -266.8, 0.3, 0.35, 0.2, 0xc99a3a)); for (const z of [-252.5, -283.5]) put('rust', bar(19, 5.9, z, 29.4, 0.2, 0.3, 0x8d9398)); for (let z = -280; z < -253; z += 5.4) for (const x of [4.35, 33.65]) put('concrete', bar(x, 0, z + 1.2, 0.35, 7, 0.6, 0xe6e2de));
}
