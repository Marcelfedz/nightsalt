/** Mara's hands and guns, drawn on top of the world with their own camera so they never sink into a wall. */
import * as THREE from 'three';
import type { Game } from '../sim/game.ts';
import { SPRINT } from '../sim/player.ts';
import { SLOTS, SWAP, type GunId } from '../sim/weapon.ts';
import { SUN, glow, type Load } from './world.ts';
const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, bump = (t: number, a: number, b: number, c: number, d: number) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));
/** A solid red point with a soft rim: it has to be seen on white salt as well as in the dark. */
function spot() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ff5a3c'); g.addColorStop(0.3, '#ff1e08'); g.addColorStop(0.42, 'rgba(255,24,6,.55)'); g.addColorStop(1, 'rgba(255,20,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
type V = [number, number, number];
/** How one gun sits in the hands. `at`, `turn` and `scale` place the model; `hip` and `sight` place the whole rig; moving parts name nodes and say how far they travel, in the model's own axes. */
interface Hold { model: string; keep?: RegExp; at: V; turn: number; scale: number; hands: 'arms' | 'rifle_arms'; hip: V; sight: V; tip: V; tone: number; slide?: [RegExp, V]; mag?: [RegExp, V]; spin?: [RegExp, number]; /** Middle of a reflex sight, in the rig's axes. */ reflex?: V; /** Size of the hands, about the grip. */ grip: number; /** How the rig is turned when carried at the hip. */ carry: V }
export const HOLD: Record<GunId, Hold> = {
  kestrel: { model: 'service_pistol', keep: /pistol_a|slide_a|hammer_a|trigger_a|magazine_loaded/, at: [0, 0.085, -0.157], turn: Math.PI / 2, scale: 2.1, grip: 0.86, carry: [0.02, 0.17, 0], hands: 'arms', hip: [0.15, -0.3, -0.5], sight: [0.002, -0.245, -0.6], tip: [0.215, 0.069, 0], tone: 0x77787d, slide: [/slide_a/, [-0.03, 0, 0]], mag: [/magazine_loaded/, [-0.07, -0.26, 0]], spin: [/hammer_a/, 0.7] },
  vesper: { model: 'smg', at: [0, 0.08, -0.185], turn: Math.PI / 2, scale: 1, grip: 0.9, carry: [0, 0.06, 0], reflex: [0, 0.366, -0.24], hands: 'rifle_arms', hip: [0.15, -0.36, -0.34], sight: [0, -0.366, -0.2], tip: [0.6, 0.14, 0], tone: 0xd8d8dc, slide: [/ChargingHandle/, [-0.05, 0, 0]], mag: [/Magazine/, [0.06, -0.34, 0]] },
  warden: { model: 'warden', keep: /^(?!.*(IronSight|Optic)).*$/, at: [0, 0.166, -0.265], turn: 0, scale: 0.6, grip: 0.9, carry: [0, 0.06, 0], reflex: [0, 0.285, -0.36], hands: 'rifle_arms', hip: [0.15, -0.33, -0.34], sight: [0, -0.285, -0.14], tip: [0, 0.049, -1.3], tone: 0xffffff, slide: [/ChargingHandle/, [0, 0, 0.12]], mag: [/^Magazine/, [0, -0.6, -0.1]] },
  longshore: { model: 'longshore', at: [0, 0.13, -0.65], turn: Math.PI / 2, scale: 1.6, grip: 0.76, carry: [0.02, 0.14, -0.06], hands: 'rifle_arms', hip: [0.19, -0.33, -0.28], sight: [0, -0.178, -0.3], tip: [0.62, 0.045, 0], tone: 0xb8b8b8, slide: [/bolt_a/, [-0.085, 0, 0]] },
};
interface Rig { gun: THREE.Group; hold: Hold; tip: THREE.Object3D; slide: THREE.Object3D[]; mag: THREE.Object3D[]; spin: THREE.Object3D[]; dot: THREE.Sprite | null }
export class Hands {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(46, 1, 0.01, 8); muzzle = new THREE.Vector3(); scoped = false;
  private rig = new THREE.Group(); private rigs = {} as Record<GunId, Rig>; private hands = {} as Record<Hold['hands'], { tilt: THREE.Group; left: THREE.Object3D }>; private flash!: THREE.Sprite; private flashLight = new THREE.PointLight(0xffb060, 0, 3, 2); private fill = new THREE.HemisphereLight(0xb9b4d8, 0x4a3c3a, 0.5); private key = new THREE.DirectionalLight(0xffc29a, 2.2);
  private sway = new THREE.Vector2(); private last = { yaw: 0, pitch: 0 }; private bob = 0; private pace = 0; private run = 0; private back = 0; private backV = 0; private fire = 0; private land = 0; private dip = 0; private racked = 9;
  async build(load: Load, env: THREE.Texture) {
    this.scene.environment = env; this.scene.environmentIntensity = 0.7; this.key.position.copy(SUN); this.scene.add(this.key, this.key.target, this.rig, this.flashLight, this.fill);
    await Promise.all([...(['arms', 'rifle_arms'] as const).map(async (n) => {
      const a = (await load(n)).scene, arms = new THREE.Group(), tilt = new THREE.Group(); arms.add(a); let left = a.getObjectByName('LeftArmMesh')!; if (left.parent !== a) left = left.parent!; left.userData.at = left.position.clone();
      // drop the wrists behind the gun, turning the arms about the grip, so they do not cover the sights
      tilt.position.set(0, 0.07, -0.15); tilt.rotation.x = n === 'arms' ? 0.3 : 0.12; arms.position.set(0, -0.07, 0.15); tilt.add(arms); this.rig.add(tilt); this.hands[n] = { tilt, left };
    }), ...SLOTS.map(async (id) => {
      const h = HOLD[id], src = (await load(h.model)).scene, gun = new THREE.Group(), parts: THREE.Object3D[] = []; src.updateMatrixWorld(true); src.traverse((o) => { if (o instanceof THREE.Mesh && (h.keep?.test(o.name) ?? true)) parts.push(o); });
      for (const o of parts) { gun.attach(o); o.userData.at = o.position.clone(); if (id === 'kestrel' && /magazine/.test(o.name)) o.userData.at.x += 0.092; const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; m.color.setHex(h.tone); m.envMapIntensity = 0.75; }
      const find = (r?: RegExp) => r ? parts.filter((o) => r.test(o.name)) : [], tip = new THREE.Object3D(); tip.position.set(...h.tip); gun.add(tip); gun.rotation.y = h.turn; gun.position.set(...h.at); gun.scale.setScalar(h.scale); this.rig.add(gun);
      let dot: THREE.Sprite | null = null; if (h.reflex) dot = this.reflex(gun, h.reflex);
      this.rigs[id] = { gun, hold: h, tip, slide: find(h.slide?.[0]), mag: find(h.mag?.[0]), spin: find(h.spin?.[0]), dot };
    })]);
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xffd08a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); this.scene.add(this.flash); this.scene.traverse((o) => { o.frustumCulled = false; });
  }
  /** An open reflex sight: a thin frame, a pane of glass and a red dot. Nothing stands between the eye and the target. */
  private reflex(gun: THREE.Group, at: V) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.55, metalness: 0.4 }), bar = (x: number, y: number, z: number, w: number, h: number, d: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); };
    for (const s of [-1, 1]) bar(s * 0.031, 0.002, 0, 0.005, 0.054, 0.012); bar(0, 0.0305, 0, 0.067, 0.005, 0.012); bar(0, -0.028, 0.012, 0.067, 0.012, 0.075); bar(0, -0.046, 0.012, 0.03, 0.03, 0.06);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.058, 0.054), new THREE.MeshBasicMaterial({ color: 0x9fc4d8, transparent: true, opacity: 0.07, depthWrite: false })); pane.position.y = 0.002; g.add(pane);
    const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: spot(), depthTest: false, transparent: true, toneMapped: false })); dot.scale.setScalar(0.012); dot.renderOrder = 9; dot.name = 'dot'; g.add(dot);
    g.position.set(...at); g.scale.setScalar(0.86); this.rig.add(g); g.updateMatrixWorld(true); gun.updateMatrixWorld(true); gun.attach(g); return dot;
  }
  shot(id: GunId) { this.fire = 1; this.backV += id === 'longshore' ? 12 : id === 'kestrel' ? 7.5 : 4.4; }
  rack() { this.racked = 0; }
  landed(p: number) { this.land = p; }
  /** A side view of every gun, cut out, for the inventory. */
  portraits(renderer: THREE.WebGLRenderer) {
    const out = {} as Record<GunId, string>, w = 440, h = 170, target = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20), pixels = new Uint8Array(w * h * 4), old = this.rig.visible; this.rig.visible = false; const lamp = new THREE.HemisphereLight(0xffffff, 0xa8b0c0, 9); this.scene.add(lamp);
    for (const id of SLOTS) { const g = this.rigs[id].gun, box = new THREE.Box3(), p = g.position.clone(), r = g.rotation.y, d = this.rigs[id].dot; if (d) d.visible = false; for (const m of this.rigs[id].mag) m.position.copy(m.userData.at); this.scene.add(g); g.position.set(0, 0, 0); g.rotation.y = this.rigs[id].hold.turn - Math.PI / 2; g.visible = true; g.updateMatrixWorld(true); g.traverse((o) => { if (o instanceof THREE.Mesh) box.expandByObject(o, true); }); const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), k = Math.max(s.x / w, s.y / h) * 0.54; cam.left = -w * k; cam.right = w * k; cam.top = h * k; cam.bottom = -h * k; cam.position.set(c.x, c.y, c.z + 5); cam.lookAt(c); cam.updateProjectionMatrix();
      renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(this.scene, cam); renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d')!, im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(pixels.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(im, 0, 0); out[id] = cv.toDataURL(); this.rig.add(g); g.position.copy(p); g.rotation.y = r; if (d) d.visible = true; }
    renderer.setRenderTarget(null); renderer.setClearColor(0, 1); target.dispose(); this.scene.remove(lamp); this.rig.visible = old; return out;
  }
  /** How much sky and sun reach the hands. */
  private lit = { sky: 1, sun: 1 };
  light(sky: number, sun: number, dt: number) { const k = 1 - Math.exp(-dt * 6); this.lit.sky += (sky - this.lit.sky) * k; this.lit.sun += (sun - this.lit.sun) * k; this.scene.environmentIntensity = 0.08 + 0.62 * this.lit.sky; this.fill.intensity = 0.1 + 0.4 * this.lit.sky; this.key.intensity = 2.2 * this.lit.sun; }
  update(game: Game, dt: number) {
    const p = game.player, w = game.weapon, r = this.rigs[w.now], H = r.hold, C = H.carry, low = 1 - ease(p.aim), v = Math.hypot(p.vx, p.vz), damp = (k: number) => 1 - Math.exp(-k * dt), aim = ease(p.aim); for (const id of SLOTS) this.rigs[id].gun.visible = id === w.now; for (const n of ['arms', 'rifle_arms'] as const) { const t = this.hands[n].tilt; t.visible = H.hands === n; if (t.visible) t.scale.setScalar(H.grip); }
    this.scoped = w.now === 'longshore' && p.aim > 0.92; this.rig.visible = !this.scoped;
    const dy = Math.atan2(Math.sin(p.yaw - this.last.yaw), Math.cos(p.yaw - this.last.yaw)), dp = p.pitch - this.last.pitch; this.last = { yaw: p.yaw, pitch: p.pitch };
    this.sway.x += (THREE.MathUtils.clamp(dy / dt * 0.012, -0.05, 0.05) - this.sway.x) * damp(10); this.sway.y += (THREE.MathUtils.clamp(dp / dt * 0.012, -0.05, 0.05) - this.sway.y) * damp(10);
    this.pace += (((p.ground && p.slide <= 0 ? v : 0) / SPRINT) - this.pace) * damp(8); this.run += ((p.sprinting && v > 4.5 ? 1 : 0) - this.run) * damp(9); this.bob += dt * (5 + v * 1.15);
    for (let n = Math.ceil(dt * 120), h = dt / n; n > 0; n--) { this.backV += (-this.back * 330 - this.backV * 25) * h; this.back += this.backV * h; } // small steps: a spring blows up on a slow frame
    this.fire = Math.max(0, this.fire - dt * 11); this.racked += dt; this.land *= Math.exp(-dt * 9); this.dip += (this.land - this.dip) * damp(22);
    const t = w.reload > 0 ? 1 - w.reload / w.reloadFrom : 1, down = bump(t, 0, 0.18, 0.78, 1), s = Math.sin(this.bob), c = Math.cos(this.bob * 2), b = this.pace * (1 - 0.88 * aim), idle = Math.sin(game.time * 1.6) * 0.0016 * (1 - 0.7 * aim), away2 = w.swap > 0 ? ease(1 - Math.abs(w.swap / SWAP * 2 - 1)) : 0, bolt = bump(this.racked, 0, 0.14, 0.24, 0.45);
    // hip: low and to the right; aimed: the sights on the centre line; running: tucked in; reloading: tilted to show the grip; changing: out of the picture
    const L = (k: number) => H.hip[k] + (H.sight[k] - H.hip[k]) * aim;
    this.rig.position.set(L(0) + s * 0.014 * b - this.sway.x * 0.35 + this.run * -0.03 + down * -0.02, L(1) - Math.abs(c) * 0.011 * b + idle - this.dip * 0.05 - this.run * 0.055 + down * 0.035 - (p.slide > 0 ? 0.02 : 0) - away2 * 0.42, L(2) + this.back * 0.42 + this.run * 0.06);
    this.rig.rotation.set(C[0] * low + this.back * (1.25 - 0.65 * aim) * (H.hands === 'arms' ? 1 : 0.6) + this.sway.y * 0.9 - this.run * 0.42 + down * 0.22 - away2 * 0.7 + bolt * 0.05, C[1] * low + this.sway.x * 1.1 + this.run * 0.5 + down * 0.16, C[2] * low - this.sway.x * 0.8 + s * 0.02 * b - down * (H.hands === 'arms' ? 0.42 : 0.3) - bolt * 0.12 - (p.slide > 0 ? 0.12 : 0));
    // slide or bolt, hammer; on an empty pistol the slide stays back
    const late = 1 - ease((t - 0.86) / 0.04), open = w.now === 'kestrel' ? (!w.mag && w.reload <= 0 ? 1 : w.reload > 0 && !w.mag ? late : 0) : w.reload > 0 && !w.mag ? bump(t, 0.78, 0.83, 0.86, 0.9) : 0, k = Math.max(open, w.now === 'longshore' ? bolt : w.now === 'kestrel' ? this.fire : 0);
    for (const o of r.slide) o.position.copy(o.userData.at).addScaledVector(new THREE.Vector3(...H.slide![1]), k); for (const o of r.spin) o.rotation.z = k * H.spin![1];
    // the left hand leaves with the old magazine and comes back with a new one
    const away = w.reload > 0 ? bump(t, 0.13, 0.32, 0.4, 0.64) : 0, out = w.reload > 0 ? bump(t, 0.15, 0.32, 0.4, 0.64) : 0, left = this.hands[H.hands].left; left.position.copy(left.userData.at).add(new THREE.Vector3(-0.08, -0.42, H.hands === 'arms' ? 0.1 : 0.24).multiplyScalar(away)); for (const o of r.mag) { o.position.copy(o.userData.at).addScaledVector(new THREE.Vector3(...H.mag![1]), out); o.visible = w.now !== 'kestrel' || out > 0.01; }
    if (r.dot) r.dot.visible = aim > 0.6;
    this.flash.material.opacity = this.fire > 0.45 && this.rig.visible ? 1 : 0; this.flash.scale.setScalar((w.now === 'kestrel' ? 0.27 : 0.36) + Math.random() * 0.13); this.flash.material.rotation = Math.random() * 6; this.flashLight.intensity = this.fire > 0.3 ? 0.9 * this.fire : 0;
    // light the hands from where the sun really is, seen from this camera
    this.key.position.copy(SUN).applyAxisAngle(new THREE.Vector3(0, 1, 0), -p.yaw); this.rig.updateMatrixWorld(true); r.tip.getWorldPosition(this.muzzle); this.flash.position.copy(this.muzzle); this.flashLight.position.copy(this.muzzle);
  }
}
