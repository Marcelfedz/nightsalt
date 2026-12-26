/** Mara's hands and pistol, drawn on top of the world with their own camera so they never sink into a wall. */
import * as THREE from 'three';
import type { Game } from '../sim/game.ts';
import { SPRINT } from '../sim/player.ts';
import { SUN, glow, type Load } from './world.ts';
const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, bump = (t: number, a: number, b: number, c: number, d: number) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));
export class Hands {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(46, 1, 0.01, 5); muzzle = new THREE.Vector3();
  private rig = new THREE.Group(); private gun = new THREE.Group(); private left!: THREE.Object3D; private slide!: THREE.Object3D; private mag!: THREE.Object3D; private hammer!: THREE.Object3D; private trigger!: THREE.Object3D; private flash!: THREE.Sprite; private flashLight = new THREE.PointLight(0xffb060, 0, 3, 2); private key = new THREE.DirectionalLight(0xffc29a, 2.2);
  private sway = new THREE.Vector2(); private last = { yaw: 0, pitch: 0 }; private bob = 0; private pace = 0; private run = 0; private back = 0; private backV = 0; private fire = 0; private land = 0; private dip = 0;
  async build(load: Load, env: THREE.Texture) {
    const [g, a] = await Promise.all([load('service_pistol'), load('arms')]); this.scene.environment = env; this.scene.environmentIntensity = 0.7; this.key.position.copy(SUN); this.scene.add(this.key, this.key.target, this.rig, this.flashLight, new THREE.HemisphereLight(0xb9b4d8, 0x4a3c3a, 0.5));
    const part = (n: string) => { const o = g.scene.getObjectByName(`service_pistol_${n}`)!; this.gun.add(o); return o; };
    part('pistol_a'); this.slide = part('slide_a'); this.hammer = part('hammer_a'); this.trigger = part('trigger_a'); this.mag = part('magazine_loaded'); for (const o of [this.slide, this.hammer, this.trigger, this.mag]) o.userData.at = o.position.clone(); this.mag.userData.at.x += 0.092;
    this.gun.rotation.y = Math.PI / 2; this.gun.position.set(0, 0.085, -0.157); this.gun.scale.setScalar(1.58);
    const arms = new THREE.Group(); arms.add(a.scene); this.left = a.scene.getObjectByName('LeftArmMesh')!.parent!; if (this.left === a.scene) this.left = a.scene.getObjectByName('LeftArmMesh')!; this.left.userData.at = this.left.position.clone(); this.left.userData.q = this.left.quaternion.clone();
    // drop the wrists behind the gun, turning the arms about the grip, so they do not cover the sights
    const tilt = new THREE.Group(); tilt.position.set(0, 0.07, -0.15); tilt.rotation.x = 0.3; arms.position.set(0, -0.07, 0.15); tilt.add(arms); this.gun.traverse((o) => { if (o instanceof THREE.Mesh) { const m = o.material as THREE.MeshStandardMaterial; m.color.setHex(0x77787d); m.envMapIntensity = 0.75; } });
    this.rig.add(this.gun, tilt); this.scene.traverse((o) => { o.frustumCulled = false; });
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xffd08a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); this.flash.position.set(0.215, 0.069, 0); this.gun.add(this.flash);
  }
  shot() { this.fire = 1; this.backV += 7.5; }
  landed(p: number) { this.land = p; }
  update(game: Game, dt: number) {
    const p = game.player, w = game.weapon, v = Math.hypot(p.vx, p.vz), damp = (k: number) => 1 - Math.exp(-k * dt), aim = ease(p.aim);
    const dy = Math.atan2(Math.sin(p.yaw - this.last.yaw), Math.cos(p.yaw - this.last.yaw)), dp = p.pitch - this.last.pitch; this.last = { yaw: p.yaw, pitch: p.pitch };
    this.sway.x += (THREE.MathUtils.clamp(dy / dt * 0.012, -0.05, 0.05) - this.sway.x) * damp(10); this.sway.y += (THREE.MathUtils.clamp(dp / dt * 0.012, -0.05, 0.05) - this.sway.y) * damp(10);
    this.pace += (((p.ground && p.slide <= 0 ? v : 0) / SPRINT) - this.pace) * damp(8); this.run += ((p.sprinting && v > 4.5 ? 1 : 0) - this.run) * damp(9); this.bob += dt * (5 + v * 1.15);
    for (let n = Math.ceil(dt * 120), h = dt / n; n > 0; n--) { this.backV += (-this.back * 330 - this.backV * 25) * h; this.back += this.backV * h; } /* small steps: a spring blows up on a slow frame */ this.fire = Math.max(0, this.fire - dt * 11); this.land *= Math.exp(-dt * 9); this.dip += (this.land - this.dip) * damp(22);
    const t = w.reload > 0 ? 1 - w.reload / w.reloadFrom : 1, down = bump(t, 0, 0.18, 0.78, 1), s = Math.sin(this.bob), c = Math.cos(this.bob * 2), b = this.pace * (1 - 0.88 * aim), idle = Math.sin(game.time * 1.6) * 0.0016 * (1 - 0.7 * aim);
    // hip: low and to the right; aimed: the sights on the centre line; running: tucked in; reloading: tilted to show the grip
    const hip = [0.135, -0.31, -0.52], sight = [0.002, -0.213, -0.56], L = (k: number) => hip[k] + (sight[k] - hip[k]) * aim;
    this.rig.position.set(L(0) + s * 0.014 * b - this.sway.x * 0.35 + this.run * -0.03 + down * -0.02, L(1) - Math.abs(c) * 0.011 * b + idle - this.dip * 0.05 - this.run * 0.055 + down * 0.035 - (p.slide > 0 ? 0.02 : 0), L(2) + this.back * 0.42 + this.run * 0.06);
    this.rig.rotation.set(this.back * (1.25 - 0.65 * aim) + this.sway.y * 0.9 - this.run * 0.42 + down * 0.22, this.sway.x * 1.1 + this.run * 0.5 + down * 0.16, -this.sway.x * 0.8 + s * 0.02 * b - down * 0.42 - (p.slide > 0 ? 0.12 : 0));
    // slide, hammer and trigger; the slide stays back on an empty magazine
    const open = !w.mag && w.reload <= 0 ? 1 : w.reload > 0 && w.reloadFrom > 1.6 ? 1 - ease((t - 0.84) / 0.05) : 0, k = Math.max(open, this.fire); this.slide.position.x = this.slide.userData.at.x - 0.03 * k; this.hammer.rotation.z = k * 0.7; this.trigger.position.x = this.trigger.userData.at.x - (w.held ? 0.004 : 0);
    // the left hand leaves with the old magazine and comes back with a new one
    const away = w.reload > 0 ? bump(t, 0.12, 0.34, 0.42, 0.66) : 0, out = w.reload > 0 ? bump(t, 0.16, 0.34, 0.42, 0.68) : 0; this.left.position.copy(this.left.userData.at).add(new THREE.Vector3(-0.08, -0.42, 0.1).multiplyScalar(away)); this.mag.position.copy(this.mag.userData.at).add(new THREE.Vector3(-0.07, -0.26, 0).multiplyScalar(out)); this.mag.visible = out > 0.01;
    this.flash.material.opacity = this.fire > 0.45 ? 1 : 0; this.flash.scale.setScalar(0.17 + Math.random() * 0.08); this.flash.material.rotation = Math.random() * 6; this.flashLight.intensity = this.fire > 0.3 ? 0.9 * this.fire : 0;
    // light the hands from where the sun really is, seen from this camera
    this.key.position.copy(SUN).applyAxisAngle(new THREE.Vector3(0, 1, 0), -p.yaw); this.rig.updateMatrixWorld(true); this.flash.getWorldPosition(this.muzzle); this.flashLight.position.copy(this.muzzle);
  }
}
