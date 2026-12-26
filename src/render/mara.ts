/** Mara, seen from outside: on the title and for a few seconds when she lands. */
import * as THREE from 'three';
import type { Load } from './world.ts';
import { patch, weave } from './patch.ts';
export class Mara {
  group = new THREE.Group(); private mixer!: THREE.AnimationMixer; private hand: THREE.Object3D | null = null; private gun = new THREE.Group(); private v = new THREE.Vector3();
  async build(load: Load) {
    const [m, g] = await Promise.all([load('mara'), load('service_pistol')]), linen = await new THREE.TextureLoader().loadAsync('assets/tex/linen.webp'); linen.wrapS = linen.wrapT = THREE.RepeatWrapping; const tint: Record<string, number> = { Skin: 0xb98a6e, Hair_Brown: 0x2c1f1a, Brown: 0x2c1f1a, Black: 0x24252b, Swat: 0x39414a, Grey: 0x4a4d55 };
    m.scene.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const a = o.material as THREE.MeshStandardMaterial, b = new THREE.MeshStandardMaterial({ color: tint[a.name.replace(/\.\d+$/, '')] ?? 0x444850, roughness: 0.85 }); if (/Skin/.test(a.name) && !/036/.test(o.name + (o.parent?.name ?? '')) && o.geometry.index!.count > 1500) b.color.setHex(0x3f4a3e); /* long sleeves, as in first person */ if (/Skin|Hair|Brown/.test(a.name)) b.roughness = 0.6; if (!/Hair|Brown/.test(a.name)) { o.geometry.computeBoundingBox(); const s = o.geometry.boundingBox!.getSize(new THREE.Vector3()); patch(b, weave(linen, 7 / Math.max(s.x, s.y, s.z), 0.01)); } o.material = b; });
    const box = new THREE.Box3().setFromObject(m.scene, true); m.scene.scale.multiplyScalar(1.74 / box.max.y); m.scene.rotation.y = Math.PI; this.group.add(m.scene); this.mixer = new THREE.AnimationMixer(m.scene); this.mixer.clipAction(m.animations.find((a) => a.name === 'idle')!).play(); this.mixer.update(0.8); m.scene.traverse((o) => { if (/RightHand$/.test(o.name)) this.hand = o; });
    for (const n of ['pistol_a', 'slide_a', 'hammer_a', 'trigger_a']) { const p = g.scene.getObjectByName(`service_pistol_${n}`); if (p) { p.castShadow = true; this.gun.add(p); } } this.gun.scale.setScalar(1.1); this.group.add(this.gun); this.group.visible = false;
  }
  place(x: number, y: number, z: number, yaw: number) { this.group.visible = true; this.group.position.set(x, y, z); this.group.rotation.y = yaw; }
  hide() { this.group.visible = false; }
  update(dt: number) { if (!this.group.visible) return; this.mixer.update(dt); if (!this.hand) return; this.group.updateMatrixWorld(true); this.hand.getWorldPosition(this.v); this.group.worldToLocal(this.v); this.gun.position.copy(this.v).add(new THREE.Vector3(0, -0.05, -0.03)); this.gun.rotation.set(0, Math.PI / 2, -1.25, 'YXZ'); }
}
/** The landing: from beside the boat, round her shoulder and into her eyes. `t` in seconds; `at` is where she stands, looking to -z. */
export const LAND = 7;
export function landing(t: number, at: THREE.Vector3, eyes: number) {
  const e = (a: number, b: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * k * (k * (k * 6 - 15) + 10); }, turn = e(0, 5.6), into = e(4.6, LAND), ang = 1.02 * (1 - turn) + 0.32 * turn, far = (4.3 - 1.9 * turn) * (1 - into), h = 0.95 + (1.62 - 0.95) * turn, p = new THREE.Vector3(at.x + Math.sin(ang) * far, at.y + h * (1 - into) + eyes * into, at.z + Math.cos(ang) * far), look = new THREE.Vector3(at.x - 1.5 * (1 - into) * (1 - turn * 0.5), at.y + 1.35 + (eyes - 1.35) * into, at.z - 3 - 40 * into - 8 * turn);
  return { p, look, fov: 46 + 26 * into, in: into };
}
