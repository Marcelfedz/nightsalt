/** What each later mission has of its own, besides its boxes: the arms of the cranes, the ship alongside, the numbers. */
import * as THREE from 'three';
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
