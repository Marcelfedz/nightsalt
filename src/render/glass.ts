/** Windows: whole panes, what is left in the frame when they break, and the pieces that fall. */
import * as THREE from 'three';
import type { builder, Glass } from '../sim/build.ts';
import { floorAt } from '../sim/space.ts';
import type { Pieces } from './town.ts';
const SHARDS = 260, UP = new THREE.Vector3(0, 1, 0), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
const dice = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** The teeth that stay in the frame, on a square of side 1. */
function teeth() {
  const r = dice(77), p: number[] = []; for (const [ax, ay, bx, by] of [[-0.5, -0.5, 0.5, -0.5], [0.5, -0.5, 0.5, 0.5], [0.5, 0.5, -0.5, 0.5], [-0.5, 0.5, -0.5, -0.5]]) { let t = 0; while (t < 0.98) { const u = Math.min(1, t + 0.1 + r() * 0.2), deep = r() < 0.2 ? 0.03 : 0.07 + r() * 0.26, m = (t + u) / 2 + (r() - 0.5) * 0.1, nx = -(by - ay), ny = bx - ax; for (const [k, d] of [[t, 0], [u, 0], [m, deep]]) p.push(ax + (bx - ax) * k + nx * d, ay + (by - ay) * k + ny * d, 0); t = u; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
/** Frames of the windows that really open into a room. */
export function frames({ put, bar }: Pieces, glass: Glass[]) {
  for (const g of glass) {
    if (g.blind !== undefined) continue; const s = g.along === 'x', b = (a: number, y: number, w: number, h: number, d: number, c = 0xcfc6ba) => put('planks', s ? bar(g.x + a, y, g.z, w, h, d, c) : bar(g.x, y, g.z + a, d, h, w, c));
    for (const k of [-1, 1]) b(k * (g.w / 2 - 0.03), g.y, 0.06, g.h, 0.12); b(0, g.y + g.h - 0.06, g.w, 0.06, 0.12); b(0, g.y, g.w, 0.05, 0.12); b(0, g.y - 0.03, g.w + 0.16, 0.04, 0.46); b(0, g.y, 0.035, g.h, 0.05); if (g.h > 0.9) b(0, g.y + g.h * 0.62, g.w, 0.035, 0.05);
  }
}
export class Panes {
  group = new THREE.Group(); private at: { mesh: THREE.InstancedMesh; n: number; m: THREE.Matrix4 }[] = []; private left: THREE.InstancedMesh; private rain: THREE.InstancedMesh; private s = Array.from({ length: SHARDS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), a: new THREE.Vector3(1, 0, 0), r: 0, w: 0, k: 1, floor: 0, t: 9 })); private next = 0; private busy = false; private q = new THREE.Quaternion(); private m = new THREE.Matrix4();
  private glass: Glass[];
  constructor(glass: Glass[], panes: ReturnType<typeof builder>['panes']) {
    this.glass = glass; const kind = (g: Glass) => g.blind === undefined ? 0 : panes[g.blind].lit ? 1 : 2, square = new THREE.BoxGeometry(1, 1, 0.01);
    const mats = [new THREE.MeshStandardMaterial({ color: 0x9fb4bc, transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0, envMapIntensity: 2.6, depthWrite: false }), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.15, 0.5) }), new THREE.MeshStandardMaterial({ color: 0x20262c, roughness: 0.08, metalness: 0.1, envMapIntensity: 1.6 })];
    const meshes = mats.map((mat, k) => { const o = new THREE.InstancedMesh(square, mat, Math.max(1, glass.filter((g) => kind(g) === k).length)); o.count = 0; o.frustumCulled = false; if (k === 0) o.renderOrder = 2; this.group.add(o); return o; });
    for (const g of glass) { const mesh = meshes[kind(g)], n = mesh.count++, m = new THREE.Matrix4().compose(new THREE.Vector3(g.x, g.y + g.h / 2, g.z), new THREE.Quaternion().setFromAxisAngle(UP, g.along === 'x' ? 0 : Math.PI / 2), new THREE.Vector3(g.w, g.h, 1)); mesh.setMatrixAt(n, m); this.at.push({ mesh, n, m }); }
    const bits = new THREE.MeshStandardMaterial({ color: 0xc4d6da, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0, envMapIntensity: 2.6, side: THREE.DoubleSide });
    this.left = new THREE.InstancedMesh(teeth(), bits, Math.max(1, glass.length)); const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.35, 0, 0.5, -0.2, 0, 0.05, 0.6, 0], 3)); tri.computeVertexNormals(); this.rain = new THREE.InstancedMesh(tri, bits, SHARDS); for (const o of [this.left, this.rain]) { o.frustumCulled = false; for (let i = 0; i < o.count; i++) o.setMatrixAt(i, NONE); this.group.add(o); }
  }
  /** Every window whole again. */
  mend() { this.at.forEach(({ mesh, n, m }, i) => { mesh.setMatrixAt(n, m); mesh.instanceMatrix.needsUpdate = true; this.left.setMatrixAt(i, NONE); }); this.left.instanceMatrix.needsUpdate = true; for (let i = 0; i < SHARDS; i++) { this.rain.setMatrixAt(i, NONE); this.s[i].t = 9; } this.rain.instanceMatrix.needsUpdate = true; }
  /** The window `i` breaks, hit in the direction dx, dz. */
  smash(i: number, dx: number, dz: number) {
    const g = this.glass[i], { mesh, n, m } = this.at[i], R = () => Math.random() - 0.5, side = g.along === 'x', way = Math.sign(side ? dz : dx) || 1; mesh.setMatrixAt(n, NONE); mesh.instanceMatrix.needsUpdate = true; this.left.setMatrixAt(i, m); this.left.instanceMatrix.needsUpdate = true;
    const many = Math.round(18 + g.w * g.h * 16); for (let k = 0; k < many; k++) { const s = this.s[this.next]; this.next = (this.next + 1) % SHARDS; const a = R() * g.w * 0.9, out = (g.blind === undefined ? (Math.random() < 0.7 ? way : -way) : -way) * (0.4 + Math.random() * 2.2); s.p.set(g.x + (side ? a : 0), g.y + g.h * (0.5 + R() * 0.9), g.z + (side ? 0 : a)); s.v.set(side ? R() * 1.6 : out, R() * 1.6 + 0.4, side ? out : R() * 1.6); s.a.set(R(), R(), R()).normalize(); s.r = Math.random() * 6; s.w = 6 + Math.random() * 14; s.k = 0.03 + Math.random() ** 2 * 0.15; s.t = 0; s.floor = floorAt(s.p.x + (side ? 0 : Math.sign(out) * 0.5), s.p.y, s.p.z + (side ? Math.sign(out) * 0.5 : 0), 0.02) + 0.012; } this.busy = true;
  }
  update(dt: number) {
    if (!this.busy) return; this.busy = false; const size = new THREE.Vector3(), flat = new THREE.Vector3(1, 0, 0);
    this.s.forEach((s, i) => { if (s.t > 4) return; this.busy = true; s.t += dt; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.r += s.w * dt; if (s.p.y < s.floor) { s.p.y = s.floor; if (s.v.y < -1 && s.t < 2) s.v.set(s.v.x * 0.45, -s.v.y * 0.22, s.v.z * 0.45); else { s.t = 9; s.a.copy(flat); s.r = Math.PI / 2; } s.w *= 0.5; } this.m.compose(s.p, this.q.setFromAxisAngle(s.a, s.r), size.setScalar(s.k)); this.rain.setMatrixAt(i, this.m); });
    this.rain.instanceMatrix.needsUpdate = true;
  }
}
