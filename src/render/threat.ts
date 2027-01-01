/** What gives the guards away: the red line of a rifleman and the glint of his scope, and the lamps they carry in the dark. */
import * as THREE from 'three';
import type { Game } from '../sim/game.ts';
import { ray } from '../sim/space.ts';
import { glow } from './world.ts';
interface One { line: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; dot: THREE.Sprite; glint: THREE.Sprite }
export class Threat {
  group = new THREE.Group(); private pool: One[] = []; private map = glow(); private d = new THREE.Vector3(); private a = new THREE.Vector3(); private cones: { cone: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; head: THREE.Sprite; pool: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> }[] = [];
  private light(colour: number) { return new THREE.Sprite(new THREE.SpriteMaterial({ map: this.map, color: colour, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); }
  private one(i: number) {
    let o = this.pool[i]; if (o) return o; const g = new THREE.CylinderGeometry(0.0035, 0.016, 1, 5, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    o = { line: new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying float v; void main(){ v = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float v; uniform float k; void main(){ gl_FragColor = vec4(vec3(1., .1, .06) * (.35 + k * 1.6), (.16 + .55 * k) * (.55 + .45 * v)); }' })), dot: this.light(0xff2a18), glint: this.light(0xffffff) };
    o.line.frustumCulled = false; this.group.add(o.line, o.dot, o.glint); return this.pool[i] = o;
  }
  /** `beams` is on once the island is dark. */
  update(game: Game, eye: THREE.Vector3, beams: boolean) {
    let n = 0; for (const g of game.squad.guards) {
      if (g.spec.perch === undefined || g.mood === 'dead' || g.mood !== 'fight' || !g.line) continue; const o = this.one(n++), q = g.line, y = g.y + 1.45; this.d.set(q.x - g.x, q.y - y, q.z - g.z).normalize(); this.a.set(g.x, y, g.z).addScaledVector(this.d, 0.8); const l = Math.min(120, ray(this.a.x, this.a.y, this.a.z, this.d.x, this.d.y, this.d.z, 120).d); o.line.visible = o.dot.visible = o.glint.visible = true;
      o.line.position.copy(this.a); o.line.lookAt(this.a.x + this.d.x, this.a.y + this.d.y, this.a.z + this.d.z); const k = q.k; o.line.scale.set(1 + k, 1 + k, l); o.line.material.uniforms.k.value = k; o.dot.position.copy(this.a).addScaledVector(this.d, l - 0.05); o.dot.scale.setScalar(0.16 + 0.2 * k); o.dot.material.opacity = 0.5 + 0.5 * k; const far = this.a.distanceTo(eye), on = Math.max(0, this.d.dot(eye.clone().sub(this.a).normalize())) ** 24; o.glint.position.copy(this.a); o.glint.scale.setScalar(far * (0.012 + 0.05 * k) * (0.35 + on)); o.glint.material.opacity = 0.35 + 0.65 * k;
    }
    for (; n < this.pool.length; n++) { const o = this.pool[n]; o.line.visible = o.dot.visible = o.glint.visible = false; }
    let m = 0; if (beams) for (const g of game.squad.guards) { if (g.mood === 'dead' || g.spec.perch !== undefined || Math.hypot(g.x - eye.x, g.z - eye.z) > 70) continue; const o = this.lamp(m++), sway = Math.sin(game.time * 1.3 + g.x) * 0.12, yaw = g.yaw + (g.mood === 'fight' ? 0 : sway), pitch = g.mood === 'fight' ? -0.03 : -0.13; this.d.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); this.a.set(g.x, g.y + (g.crouch ? 0.95 : 1.42), g.z).addScaledVector(this.d, 0.45);
      const l = Math.min(11, ray(this.a.x, this.a.y, this.a.z, this.d.x, this.d.y, this.d.z, 14).d); o.cone.visible = o.head.visible = o.pool.visible = true; o.cone.position.copy(this.a); o.cone.lookAt(this.a.x + this.d.x, this.a.y + this.d.y, this.a.z + this.d.z); o.cone.scale.set(l * 0.2, l * 0.2, l); const on = Math.max(0, this.d.dot(eye.clone().sub(this.a).normalize())) ** 10, far = this.a.distanceTo(eye); o.head.position.copy(this.a); o.head.scale.setScalar(0.35 + on * (1.2 + far * 0.06)); o.pool.position.copy(this.a).addScaledVector(this.d, l - 0.12); o.pool.lookAt(this.a); o.pool.scale.setScalar(l * 0.5 + 0.3); o.pool.material.opacity = 0.3 * (1 - l / 13); }
    for (; m < this.cones.length; m++) { const o = this.cones[m]; o.cone.visible = o.head.visible = o.pool.visible = false; }
  }
  private lamp(i: number) {
    let o = this.cones[i]; if (o) return o; const g = new THREE.ConeGeometry(1, 1, 20, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
    o = { cone: new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float v; varying float e; void main(){ v = position.z; vec4 p = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * vec3(position.xy, 0.)); e = abs(dot(n, normalize(p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float v; varying float e; void main(){ gl_FragColor = vec4(vec3(.86, .92, 1.) * .3, (1. - v) * (1. - v) * smoothstep(0., .7, e) * .6); }' })), head: this.light(0xe4eeff), pool: new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.map, color: 0xdfe9ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })) };
    o.cone.frustumCulled = false; this.group.add(o.cone, o.head, o.pool); return this.cones[i] = o;
  }
}
