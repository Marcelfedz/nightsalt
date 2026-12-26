/** Bodies for the guards: one skinned mesh each, animated from what the simulation says they are doing. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { patch, weave } from './patch.ts';
import type { Game } from '../sim/game.ts';
import type { Guard } from '../sim/guard.ts';
import { glow, type Load } from './world.ts';
interface Body { root: THREE.Group; skin: THREE.Object3D; mixer: THREE.AnimationMixer; acts: Map<string, THREE.AnimationAction>; now: string; hand: THREE.Object3D; gun: THREE.Object3D; muzzle: THREE.Object3D; aim: number; spine: THREE.Object3D; kick: number; hurt: number; lamp: THREE.Sprite; under: THREE.Mesh }
const LOOP_ONCE = new Set(['death', 'hit', 'reload']), SCALE = 0.92;
/** Plain float attributes, so pieces stored in different compact formats can be joined. */
const plain = (g: THREE.BufferGeometry) => { const out = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) { const a = g.attributes[n], k = a.itemSize, d = n === 'skinIndex' ? new Uint16Array(a.count * k) : new Float32Array(a.count * k); for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) d[i * k + j] = a.getComponent(i, j); out.setAttribute(n, new THREE.BufferAttribute(d, k)); } out.setIndex(Array.from(g.index!.array)); return out; };
export class Soldiers {
  group = new THREE.Group(); private bodies = new Map<string, Body>(); private model!: THREE.Object3D; private clips: THREE.AnimationClip[] = []; private smg!: THREE.Group; private v = new THREE.Vector3(); private q = new THREE.Quaternion(); private dot = glow(); private blob = new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2).translate(0, 0.025, 0); private dark = new THREE.MeshBasicMaterial({ map: this.dot, color: 0, transparent: true, depthWrite: false, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  async build(load: Load) {
    const [s, w] = await Promise.all([load('soldier'), load('smg')]); this.model = s.scene; this.clips = s.animations; const parts: THREE.SkinnedMesh[] = []; s.scene.traverse((o) => { if (o instanceof THREE.SkinnedMesh) parts.push(o); });
    const first = parts[0], mat = first.material as THREE.MeshStandardMaterial; mat.color.setHex(0xc4c2cc); mat.envMapIntensity = 0.8; const linen = new THREE.TextureLoader().load('assets/tex/linen.webp'); linen.wrapS = linen.wrapT = THREE.RepeatWrapping; linen.anisotropy = 4; first.geometry.computeBoundingBox(); const tall = first.geometry.boundingBox!.getSize(new THREE.Vector3()); patch(mat, weave(linen, 7 / Math.max(tall.x, tall.y, tall.z), 0.012)); first.geometry = mergeGeometries(parts.map((p) => plain(p.geometry)))!; first.castShadow = first.receiveShadow = true; first.frustumCulled = false; for (const p of parts.slice(1)) p.removeFromParent();
    this.smg = new THREE.Group(); const g = w.scene; g.scale.setScalar(0.62); g.position.set(0.03, 0.015, 0); this.smg.add(g); g.traverse((o) => { o.castShadow = true; }); const tip = new THREE.Object3D(); tip.name = 'tip'; tip.position.set(0.38, 0.1, 0); this.smg.add(tip);
  }
  private body(g: Guard) {
    let b = this.bodies.get(g.id); if (b) return b; const root = new THREE.Group(), m = clone(this.model); m.scale.multiplyScalar(SCALE); let skin!: THREE.Object3D; m.traverse((o) => { if (o instanceof THREE.SkinnedMesh) skin = o; }); m.rotation.y = Math.PI; root.add(m); const mixer = new THREE.AnimationMixer(m), acts = new Map(this.clips.map((c) => { const a = mixer.clipAction(c); if (LOOP_ONCE.has(c.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } return [c.name, a]; }));
    const gun = this.smg.clone(); root.add(gun); acts.get('idle')!.play(); mixer.update(Math.random() * 2); b = { root, skin, mixer, acts, now: 'idle', hand: m.getObjectByName('mixamorigRightHand')!, spine: m.getObjectByName('mixamorigSpine1')!, gun, muzzle: gun.getObjectByName('tip')!, aim: 0, kick: 0, hurt: -1, lamp: new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: 0xffb347, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })), under: new THREE.Mesh(this.blob, this.dark) }; b.lamp.scale.setScalar(0.2); root.add(b.lamp, b.under); this.bodies.set(g.id, b); this.group.add(root); return b;
  }
  reset() { for (const b of this.bodies.values()) { b.mixer.stopAllAction(); b.root.removeFromParent(); } this.bodies.clear(); }
  shot(id: string) { const b = this.bodies.get(id); if (b) b.kick = 1; }
  muzzle(id: string, out: THREE.Vector3) { const b = this.bodies.get(id); if (!b) return null; b.root.updateMatrixWorld(true); return b.muzzle.getWorldPosition(out); }
  private play(b: Body, name: string, fade: number, speed = 1) { const a = b.acts.get(name)!; a.timeScale = speed; if (b.now === name) return; const old = b.acts.get(b.now)!; a.reset(); a.timeScale = speed; a.play(); old.crossFadeTo(a, fade, false); b.now = name; }
  update(game: Game, dt: number, eye: THREE.Vector3) {
    for (const g of game.squad.guards) {
      const b = this.body(g), d = Math.hypot(g.x - eye.x, g.z - eye.z); b.root.position.set(g.x, g.y, g.z); b.root.rotation.y = g.yaw; b.root.visible = d < 95; b.skin.castShadow = d < 36; b.gun.visible = !game.looted.has(g.id); if (!b.root.visible) continue;
      const since = game.time - g.died, v = g.speed; if (g.mood === 'dead' && since > 3) continue;
      const hurt = game.time - g.hurt < 0.28 && g.mood !== 'dead';
      if (g.mood === 'dead') this.play(b, 'death', 0.12, 1.5); else if (hurt) { if (b.hurt !== g.hurt && b.now === 'hit') b.acts.get('hit')!.reset(); b.hurt = g.hurt; this.play(b, 'hit', 0.06, 1.2); }
      else if (g.crouch && v < 0.4) this.play(b, 'aim_crouch_idle', 0.22); else if (g.reload > 0 && v < 0.4) this.play(b, 'reload', 0.15, 1.67 / 2.1);
      else if (v > 3.2) this.play(b, 'ready_run', 0.18, v / 4.2); else if (v > 0.35) this.play(b, g.mood === 'patrol' ? 'ready_walk' : 'aim_walk', 0.22, v / (g.mood === 'patrol' ? 1.35 : 1.7)); else this.play(b, g.mood === 'patrol' ? (g.notice > 0.35 ? 'ready_idle' : 'idle') : 'aim_idle', 0.25);
      b.mixer.update(dt); const up = g.mood !== 'dead' && (b.now.startsWith('aim') || b.now === 'hit') ? 1 : 0; b.aim += (up - b.aim) * (1 - Math.exp(-dt * 12)); b.kick = Math.max(0, b.kick - dt * 12);
      // a small lamp on the chest: amber on patrol, white when suspicious, red in a fight, out when down
      b.spine.getWorldPosition(this.v); b.root.worldToLocal(this.v); b.lamp.position.copy(this.v).add(new THREE.Vector3(0.12, 0.16, -0.3)); b.lamp.visible = g.mood !== 'dead'; b.lamp.material.color.setHex(g.mood === 'fight' ? 0xff3a24 : g.mood === 'look' || g.notice > 0.35 ? 0xffffff : 0xffb347);
      // the gun follows the right hand and points where the guard looks, or down when at rest
      b.root.updateMatrixWorld(true); b.hand.getWorldPosition(this.v); b.root.worldToLocal(this.v); b.gun.position.copy(this.v).add(new THREE.Vector3(-0.01, 0.02, -0.03 + b.kick * 0.04)); const low = g.mood === 'dead' ? 0.2 : b.now === 'idle' ? -1.15 : -0.5; b.gun.quaternion.setFromEuler(new THREE.Euler(0, Math.PI / 2 + (1 - b.aim) * 0.5, 0)).multiply(this.q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), low * (1 - b.aim)));
    }
  }
}
