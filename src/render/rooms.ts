/** What fills the rooms: furniture, beams, skirting boards, rugs and the lamps that hang from the ceiling. Each room is only drawn from near. */
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Lamp } from '../sim/build.ts';
import { MODELS, type Model, type Room, type Thing } from '../sim/rooms.ts';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { one } from './soldiers.ts';
import type { Load } from './world.ts';
import type { Pieces } from './town.ts';
/** Beams and boards, in with the rest of the walls. */
export function shell({ put, bar }: Pieces, rooms: Room[]) {
  for (const { x0, z0, x1, z1, y, h, kind } of rooms) {
    const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, wide = w > d, wood = kind === 'home' || kind === 'barracks' || kind === 'quay', n = Math.max(2, Math.round((wide ? w : d) / 1.9));
    if (h < 4) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (wood) put('planks', wide ? bar(x0 + w * t, y + h - 0.17, z, 0.14, 0.17, d, 0xa08c7c) : bar(x, y + h - 0.17, z0 + d * t, w, 0.17, 0.14, 0xa08c7c)); else if (i % 2 === 0) put('rust', wide ? bar(x0 + w * t, y + h - 0.1, z, 0.09, 0.09, d, 0x8b9196) : bar(x, y + h - 0.1, z0 + d * t, w, 0.09, 0.09, 0x8b9196)); }
    if (!wood && h < 4) { put('rust', bar(x0 + 0.12, y + h - 0.42, z, 0.08, 0.08, d, 0x9b5a44), bar(x0 + 0.24, y + h - 0.42, z, 0.05, 0.05, d, 0x8b9196)); } // pipes under the ceiling
  }
}
/** Pictures for the frames: a chart of the strait, the lighthouse, and the ferry. */
function painting(n: number) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 192; const g = c.getContext('2d')!, sky = g.createLinearGradient(0, 0, 0, 130); if (n === 0) { g.fillStyle = '#cdbf98'; g.fillRect(0, 0, 128, 192); g.strokeStyle = '#6f7f78'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(60, 90, 18 + i * 9, 26 + i * 12, 0.3, 0, 7); g.stroke(); } g.fillStyle = '#8d8453'; g.beginPath(); g.ellipse(60, 90, 16, 24, 0.3, 0, 7); g.fill(); g.strokeStyle = '#a0402c'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(0, 170); g.quadraticCurveTo(90, 160, 128, 20); g.stroke(); return new THREE.CanvasTexture(c); }
  sky.addColorStop(0, n === 1 ? '#6f8fa6' : '#c98f6d'); sky.addColorStop(1, '#e6d3b4'); g.fillStyle = sky; g.fillRect(0, 0, 128, 192); g.fillStyle = '#4d6b78'; g.fillRect(0, 122, 128, 70); g.fillStyle = '#ffffff30'; for (let i = 0; i < 26; i++) g.fillRect((i * 37) % 120, 126 + (i * 23) % 62, 16, 1.5);
  if (n === 1) { g.fillStyle = '#4a463f'; g.beginPath(); g.moveTo(30, 192); g.quadraticCurveTo(60, 108, 128, 120); g.lineTo(128, 192); g.fill(); g.fillStyle = '#ece5d6'; g.beginPath(); g.moveTo(74, 122); g.lineTo(79, 50); g.lineTo(91, 50); g.lineTo(96, 122); g.fill(); g.fillStyle = '#a33d2a'; g.fillRect(78, 38, 14, 12); g.fillRect(76, 78, 18, 12); } else { g.fillStyle = '#f0ece2'; g.fillRect(34, 100, 62, 16); g.fillRect(48, 88, 38, 12); g.fillStyle = '#31475a'; g.beginPath(); g.moveTo(20, 116); g.lineTo(110, 116); g.lineTo(100, 134); g.lineTo(28, 134); g.fill(); g.fillStyle = '#b3462f'; g.fillRect(66, 72, 11, 16); }
  return new THREE.CanvasTexture(c);
}
interface Lot { o: THREE.Object3D; /** what is too small to be seen from outside */ few: THREE.Object3D; x: number; z: number; r: number }
/** A box with rounded edges, for a mattress or a pillow. */
const soft = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 3, Math.min(h * 0.45, 0.07));
export class Rooms {
  group = new THREE.Group(); private lots: Lot[] = []; private near: { o: THREE.Object3D; x: number; z: number }[] = [];
  async build(load: Load, things: Thing[], rooms: Room[], lamps: Lamp[]) {
    await MeshoptSimplifier.ready; const thin = new Map<Model, THREE.BufferGeometry>(), art = [0, 1, 2].map((n) => { const t = painting(n); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }); }), cloth = new THREE.TextureLoader().load('assets/tex/linen.webp'); cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping; const linen = [0xb9b2a4, 0x6a4038, 0x3c5262, 0x59603f].map((color) => new THREE.MeshStandardMaterial({ map: cloth, color, roughness: 1 }));
    const kinds = [...new Set(things.map((t) => t.model))], hang = lamps.filter((l) => !l.post && rooms.some((r) => l.x > r.x0 && l.x < r.x1 && l.z > r.z0 && l.z < r.z1 && l.y < r.y + r.h && r.h < 4)), models = new Map<Model | 'lamp', THREE.Mesh[]>();
    await Promise.all([...kinds, ...(hang.length ? ['lamp' as const] : [])].map(async (k) => {
      const root = one((await load(k === 'lamp' ? 'hanging_industrial_lamp' : k)).scene), box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), want = k === 'lamp' ? null : MODELS[k], wall = k !== 'lamp' && /frame_01|clock|power|lamp|lifebuoy|life_j/.test(k) && k !== 'vintage_oil_lamp' && k !== 'desk_lamp_arm_01' && k !== 'old_bed_frame', out: THREE.Mesh[] = [];
      const m = want ? new THREE.Matrix4().makeScale(want[0] / size.x, want[1] / size.y, want[2] / size.z).multiply(new THREE.Matrix4().makeTranslation(-mid.x, wall ? -mid.y : -box.min.y, wall ? -box.min.z : -mid.z)) : new THREE.Matrix4().makeScale(0.42, 0.42, 0.42).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z));
      root.updateMatrixWorld(true); root.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(m, o.matrixWorld)), a = o.material as THREE.MeshStandardMaterial; a.envMapIntensity = 0.7; if (a.transparent) { a.transparent = false; a.alphaTest = 0.4; a.depthWrite = true; } /* see-through materials are drawn twice */ out.push(new THREE.Mesh(g, a)); }); models.set(k, out);
      // a lighter copy, only to throw shadows
      if (k !== 'lamp' && MODELS[k][3]) thin.set(k, mergeGeometries(out.map((o) => { const g = new THREE.BufferGeometry(), a = o.geometry.attributes.position, d = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) d.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); g.setAttribute('position', new THREE.BufferAttribute(d, 3)); g.setIndex([...MeshoptSimplifier.simplifySloppy(new Uint32Array(o.geometry.index!.array), d, 3, null, Math.min(o.geometry.index!.count, Math.max(36, Math.ceil(150 / out.length) * 3)), 0.2)[0]]); return g; }))!);
    }));
    const place = (list: { m: THREE.Matrix4 }[], parts: THREE.Mesh[], to: THREE.Object3D) => { for (const p of parts) { const o = new THREE.InstancedMesh(p.geometry, p.material, list.length); list.forEach((t, i) => o.setMatrixAt(i, t.m)); o.castShadow = false; o.receiveShadow = true; o.frustumCulled = true; o.computeBoundingSphere(); to.add(o); } };
    const up = new THREE.Vector3(0, 1, 0), rugs = new THREE.TextureLoader().load('assets/tex/linen.webp'); rugs.wrapS = rugs.wrapT = THREE.RepeatWrapping; rugs.repeat.set(3, 3);
    for (const [n, r] of rooms.entries()) {
      const g = new THREE.Group(), few = new THREE.Group(), mine = things.filter((t) => t.x > r.x0 && t.x < r.x1 && t.z > r.z0 && t.z < r.z1 && Math.abs(t.y - r.y - 1.5) < 2.5);
      // small things in squares of nine metres, so only the near ones are drawn
      const squares = new Map<string, THREE.Group>(), square = (t: Thing) => `${Math.floor((t.x - r.x0) / 9)},${Math.floor((t.z - r.z0) / 9)}`; for (const q of new Set(mine.map(square))) { const s = new THREE.Group(), [i, j] = q.split(',').map(Number); squares.set(q, s); few.add(s); this.near.push({ o: s, x: r.x0 + i * 9 + 4.5, z: r.z0 + j * 9 + 4.5 }); }
      for (const k of kinds) for (const q of MODELS[k][3] || MODELS[k][1] > 0.6 ? [''] : squares.keys()) { const list = mine.filter((t) => t.model === k && (!q || square(t) === q)).map((t) => ({ m: k === 'old_tyre' ? new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.22, t.turn, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)) : new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion().setFromAxisAngle(up, t.turn), new THREE.Vector3(1, 1, 1)) })); if (list.length) place(list, models.get(k)!, q ? squares.get(q)! : g); }
      const here = hang.filter((l) => l.x > r.x0 && l.x < r.x1 && l.z > r.z0 && l.z < r.z1); if (here.length) place(here.map((l) => ({ m: new THREE.Matrix4().makeTranslation(l.x, l.y + 0.1, l.z) })), models.get('lamp')!, g);
      const dark = mine.filter((t) => thin.has(t.model)).map((t) => thin.get(t.model)!.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion().setFromAxisAngle(up, t.turn), new THREE.Vector3(1, 1, 1)))); if (dark.length) { const o = new THREE.Mesh(mergeGeometries(dark)!, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); o.castShadow = true; g.add(o); }
      // bedding, and pictures in the frames
      for (const [i, t] of mine.entries()) { const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo.translate(x, y, z), m); o.position.set(t.x, t.y, t.z); o.rotation.y = t.turn; o.receiveShadow = true; g.add(o); }; if (t.model === 'old_bed_frame') { add(soft(0.84, 0.17, 1.86), linen[0], 0, 0.5, 0); add(soft(0.9, 0.12, 1.15), linen[1 + i % 3], 0, 0.565, 0.32); add(soft(0.56, 0.12, 0.34), linen[0], 0.02, 0.63, -0.7); } if (t.model === 'hanging_picture_frame_01') add(new THREE.PlaneGeometry(0.47, 0.72), art[(i + n) % 3], 0, 0, 0.032); }
      const table = mine.find((t) => t.model === 'painted_wooden_table'); if (r.kind === 'home' || r.kind === 'barracks') { const c = table ?? { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, turn: 0 }, q = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rugs, color: [0x8a4238, 0x3f5a6b, 0x6b5a34][n % 3], roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 })); q.position.set(c.x, r.y + 0.028, c.z); q.rotation.y = c.turn; q.receiveShadow = true; g.add(q); }
      this.group.add(g, few); this.lots.push({ o: g, few, x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, r: Math.hypot(r.x1 - r.x0, r.z1 - r.z0) / 2 });
    }
    return hang;
  }
  update(eye: THREE.Vector3) { for (const l of this.lots) { const d = Math.hypot(eye.x - l.x, eye.z - l.z) - l.r; l.o.visible = d < 20; l.few.visible = d < 7; } for (const s of this.near) s.o.visible = Math.hypot(eye.x - s.x, eye.z - s.z) < 19; }
}
