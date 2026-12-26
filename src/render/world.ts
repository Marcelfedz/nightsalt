/** Dresses the level's boxes: surfaces, props, salt pans, sea, sky, lamps and the lighthouse on the horizon. */
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { detail, NOISE, patch, Sky, softShadows, swap, wet } from './patch.ts';
import { rowboat, trawler } from './boats.ts';
import { FLOAT, MOORED, town } from './town.ts';
import { dice, grass, rocks, scatter, Sea, terrain } from './coast.ts';
import { FLAT, inland, land, rough } from '../sim/land.ts';
import { sees } from '../sim/space.ts';
import { boxes, lamps, mounds, pans, type Box, type Skin } from '../sim/map.ts';

export const SUN = new THREE.Vector3(-0.66, 0.3, -0.72).normalize();
/** How many lamps really light the scene at once. */
export const LAMPS = 2;
const CELL = 26;
const HAZE = 0x8d8195, tex = new THREE.TextureLoader();
export type Load = (name: string) => Promise<GLTF>;
let aniso = 4;
function surface(id: string, more: THREE.MeshStandardMaterialParameters = {}, repeat = 1) {
  const t = (s: string, colour = false) => { const m = tex.load(`assets/tex/${id}_${s}.webp`); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.setScalar(repeat); m.anisotropy = aniso; if (colour) m.colorSpace = THREE.SRGBColorSpace; return m; };
  const arm = t('r'), m = new THREE.MeshStandardMaterial({ map: t('c', true), normalMap: t('n'), roughnessMap: arm, metalnessMap: arm, metalness: 1, vertexColors: true, shadowSide: THREE.FrontSide, ...more }); return patch(m, detail());
}
/** A box in the world with its texture laid out in metres, so neighbours line up. */
function boxGeo(b: Pick<Box, 'x' | 'y' | 'z' | 'w' | 'h' | 'd'>, scale: number, tint = 0xffffff) {
  const g = new THREE.BoxGeometry(b.w, b.h, b.d); g.translate(b.x, b.y + b.h / 2, b.z);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, c = new Float32Array(p.count * 3), t = new THREE.Color(tint);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)) > 0.5, ay = Math.abs(n.getY(i)) > 0.5; uv.setXY(i, (ax ? p.getZ(i) : p.getX(i)) / scale, (ay ? p.getZ(i) : p.getY(i)) / scale);
    const k = ay || p.getY(i) > 0.4 ? 1 : 0.62; c.set([t.r * k, t.g * k, t.b * k], i * 3); // damp at the foot
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const bar = (x: number, y: number, z: number, w: number, h: number, d: number, tint = 0xffffff) => boxGeo({ x, y, z, w, h, d }, 2, tint);
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.45)'); r.addColorStop(0.5, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
export const glow = glowTexture;
function fenceTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; g.strokeStyle = '#8d9296'; g.lineWidth = 4; g.beginPath(); for (const o of [-64, 0, 64]) { g.moveTo(o, 0); g.lineTo(o + 64, 64); g.moveTo(o + 64, 0); g.lineTo(o, 64); } g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}
function noiseTexture() { // tiling waves as a normal map, for the sea and the ripples of the pans
  const n = 256, h = new Float32Array(n * n), waves = Array.from({ length: 26 }, (_, i) => ({ a: Math.round(Math.cos(i * 2.4) * (2 + i * 0.7)), b: Math.round(Math.sin(i * 2.4) * (2 + i * 0.7)), p: i * 1.7, k: 1 / (2 + i * 0.6) }));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = waves.reduce((s, w) => s + w.k * Math.sin((w.a * x + w.b * y) / n * Math.PI * 2 + w.p), 0);
  const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = h[y * n + (x + 1) % n] - h[y * n + x], dy = h[((y + 1) % n) * n + x] - h[y * n + x]; d.set([128 - dx * 300, 128 - dy * 300, 235, 255], (y * n + x) * 4); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}

export class World {
  scene = new THREE.Scene(); sun = new THREE.DirectionalLight(0xffb98f, 2.1); env!: THREE.Texture;
  lights: THREE.PointLight[] = []; private time = { value: 0 }; private sea!: Sea; private beams: THREE.Object3D[] = []; private harbour = new THREE.Group(); private doors = new Map<string, THREE.Object3D>(); private glows: { s: THREE.Sprite; i: number }[] = []; private panelLamp!: THREE.MeshBasicMaterial;
  lightOn = true; sky = new Sky(); private main = 0; private reach = [1, 1, 1]; private fade = 1; /** The beams are added before the film curve when there is a picture to add them to, and need more light there. */
  glow = { value: 1 }; private salt2!: { n: THREE.Texture; c: THREE.Texture };

  async build(renderer: THREE.WebGLRenderer, load: Load) {
    aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()); const s = this.scene;
    const [, hdr, sky, ...props] = await Promise.all([this.sky.load(), new HDRLoader().loadAsync('assets/sky.hdr'), tex.loadAsync('assets/sky.webp'), ...['wooden_crate_02', 'wooden_military_crate', 'old_military_crate', 'barrel_03', 'concrete_road_barrier_02', 'covered_car', 'painted_wooden_bench', 'utility_box_02'].map(load)]) as [void, THREE.DataTexture, THREE.Texture, ...GLTF[]];
    const pm = new THREE.PMREMGenerator(renderer); hdr.mapping = sky.mapping = THREE.EquirectangularReflectionMapping; this.env = pm.fromEquirectangular(hdr).texture; hdr.dispose(); pm.dispose();
    // the glow of the picture sits at 47 degrees; turn it to where our sun is
    const turn = Math.atan2(SUN.x, SUN.z) - Math.atan2(0.683, 0.73); sky.colorSpace = THREE.SRGBColorSpace; s.background = sky; s.environment = this.env; s.backgroundRotation.y = s.environmentRotation.y = turn; s.backgroundIntensity = 0.8; s.environmentIntensity = 0.62;
    s.fog = new THREE.FogExp2(HAZE, 0.0062);
    const c = this.sun.shadow.camera; this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(2048); c.left = c.bottom = -30; c.right = c.top = 30; c.near = 1; c.far = 130; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03; softShadows(60, 129); s.add(this.sun, this.sun.target);
    for (let i = 0; i < LAMPS; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 1.7); this.lights.push(l); s.add(l); }
    // the lamp that lights the player casts shadows too, so a guard in the doorway throws his across the floor
    const lamp = this.lights[0]; lamp.castShadow = true; lamp.shadow.mapSize.setScalar(512); lamp.shadow.camera.near = 0.15; lamp.shadow.bias = -0.004; lamp.shadow.normalBias = 0.03; lamp.shadow.radius = 3; lamp.shadow.needsUpdate = this.sun.shadow.needsUpdate = true; lamp.shadow.autoUpdate = this.sun.shadow.autoUpdate = false;
    this.ground(); this.boxes(); this.props(props); this.landing(); this.moored(); await this.coast(load); this.salt(); this.towers(); this.far(); this.lamps();
  }
  /** Once everything is in the scene: every lit material learns how much sky it sees. */
  shade() { const done = new Set<THREE.Material>(); this.scene.traverse((o) => { const m = (o as THREE.Mesh).material; for (const x of Array.isArray(m) ? m : m ? [m] : []) if (x instanceof THREE.MeshStandardMaterial && !done.has(x)) { done.add(x); patch(x, this.sky.patch()); } }); }
  private mesh(g: THREE.BufferGeometry | THREE.BufferGeometry[], m: THREE.Material, cast = true, to: THREE.Object3D = this.scene) { const o = new THREE.Mesh(Array.isArray(g) ? mergeGeometries(g)! : g, m); o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; }

  private ground() {
    const flat = (x: number, z: number, w: number, d: number, y: number, scale: number) => { const g = new THREE.PlaneGeometry(w, d, 1, 1).rotateX(-Math.PI / 2).translate(x, y, z), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, p.getX(i) / scale, p.getZ(i) / scale); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); return g; };
    const soil = this.patchy(surface('gravel_floor_02', { color: 0x8f8886, metalness: 0, roughness: 1, normalScale: new THREE.Vector2(0.6, 0.6) })), earth = patch(surface('coast_sand_rocks_02', { color: 0xb0a8a8 }), wet(0.5)), quay = patch(surface('concrete_floor_worn_001', { color: 0x98938f }), wet(0.5));
    this.mesh(flat(8, 54.4, 104.6, 13.4, 0, 4), patch(surface('damp_sand', { roughness: 0.95 }), wet(0.32, true)), false); // beach
    this.mesh([flat(0, -36, 64, 84, 0, 5), flat(45.2, 27.4, 29, 41.4, 0.001, 5)], soil, false); this.mesh([flat(0, 9.6, 64, 5.4, 0.002, 3), flat(0, 47, 64, 1.4, 0.001, 3)], earth, false); this.mesh([flat(-37.4, 29.6, 13.4, 36.2, 0.003, 3), flat(-37.9, -36, 12.4, 84, 0.003, 3)], quay, false); // yard and village, edges of the pans, quay
    this.mesh(flat(41.8, 27.7, 6.4, 40.4, 0.008, 4), patch(surface('asphalt_02', { color: 0x9b979a }), wet(0.45)), false); this.mesh(flat(45.8, -35.4, 28, 85.6, -0.002, 5), surface('withered_grass', { color: 0x8a8468, metalness: 0 }), false); // street, and the field behind the yard
    this.mesh(flat(-2, 2, 24, 14, 0.012, 3), patch(surface('concrete_floor_worn_001', { color: 0xa9a5a2 }), wet(0.45)), false); this.mesh(flat(18.5, -38, 19, 28, 0.012, 3), patch(surface('concrete_floor_worn_001', { color: 0x9c9a9b }), wet(0.4)), false);
    this.mesh([flat(-39.1, 33.5, 6.9, 9.7, 0.014, 2), flat(35.8, 30.4, 4.7, 7.9, 0.014, 2), flat(50.1, 41, 8.9, 9.1, 0.014, 2)], surface('plank_flooring_02', { color: 0x77706c, metalness: 0 }), false); // floors of the houses
    const waves = noiseTexture();
    // pans: still water that mirrors the sky, with crusts of salt growing in from the edges
    const pan = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0, normalMap: waves, normalScale: new THREE.Vector2(0.05, 0.05), envMapIntensity: 1.7 });
    const crusty = this.salt2 = { n: tex.load('assets/tex/snow_02_n.webp'), c: tex.load('assets/tex/snow_02_c.webp', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; }) }; for (const t of Object.values(crusty)) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; }
    patch(pan, { key: 'pan', run: (sh) => {
      sh.uniforms.saltN = { value: crusty.n }; sh.uniforms.saltC = { value: crusty.c };
      sh.vertexShader = swap(swap(sh.vertexShader, 'common', 'attribute float edge; varying float vEdge; varying vec2 vW;'), 'begin_vertex', 'vEdge = edge; vW = position.xz;');
      sh.fragmentShader = swap(swap(swap(swap(sh.fragmentShader, 'common', `varying float vEdge; varying vec2 vW; uniform sampler2D saltN, saltC; ${NOISE}\nfloat crust;`),
        'map_fragment', `float n = fbm(vW*.55), f = fbm(vW*3.1); vec3 grain = texture2D(saltC, vW*.45).rgb; crust = smoothstep(.56,.66, n*.75 + f*.22 + (grain.g-.7)*.12 + (1.-smoothstep(0.,2.2,vEdge))*.3); diffuseColor.rgb = mix(vec3(.05,.045,.055), grain*vec3(.86,.8,.82)*(.7+.4*f), crust);`, 'instead'),
        'roughnessmap_fragment', 'float roughnessFactor = mix(roughness, .86, crust);', 'instead'),
        'normal_fragment_maps', 'vec2 sg = (texture2D(saltN, vW*.45).xy*2.-1.) + (texture2D(saltN, vW*1.9).xy*2.-1.)*.6; normal = normalize(mix(normal, normalize(vNormal + (viewMatrix*vec4(sg.x,0.,-sg.y,0.)).xyz*.75), crust));');
    } });
    this.mesh(pans.map((p) => { const g = new THREE.PlaneGeometry(p.w, p.d, 24, 14).rotateX(-Math.PI / 2).translate(p.x, 0.03, p.z), a = g.attributes.position, e = new Float32Array(a.count), uv = g.attributes.uv; for (let i = 0; i < a.count; i++) { e[i] = Math.min(p.w / 2 - Math.abs(a.getX(i) - p.x), p.d / 2 - Math.abs(a.getZ(i) - p.z)); uv.setXY(i, a.getX(i) / 7, a.getZ(i) / 7); } g.setAttribute('edge', new THREE.BufferAttribute(e, 1)); return g; }), pan, false);
    this.sea = new Sea(waves); this.scene.add(this.sea.mesh);
  }

  /** Large lighter and darker patches, so a repeated texture does not look repeated, and puddles. */
  private patchy(m: THREE.MeshStandardMaterial) {
    return patch(m, { key: 'patchy', run: (sh) => { sh.vertexShader = swap(swap(sh.vertexShader, 'common', 'varying vec2 vW;'), 'begin_vertex', 'vW = position.xz;'); sh.fragmentShader = swap(swap(sh.fragmentShader, 'common', 'varying vec2 vW;'), 'map_fragment', 'diffuseColor.rgb *= .72 + .5 * fbm(vW*.4);'); } }, wet(0.5));
  }

  private boxes() {
    const mats: Partial<Record<Skin, [THREE.Material, number]>> = { concrete: [patch(surface('concrete_wall_004', { color: 0xb5b0b0 }), wet(0.45)), 3], plaster: [surface('plastered_wall_04', { color: 0xc0b4aa }), 3], iron: [surface('worn_corrugated_iron', { color: 0xb8bcc4 }), 2.4], planks: [surface('weathered_brown_planks', { color: 0xb9aba0 }), 2], rust: [surface('rusty_metal_02'), 2], stone: [patch(surface('rustic_stone_wall_02', { color: 0xc4bcba }), wet(0.42)), 2.4], container: [surface('worn_corrugated_iron', { metalness: 0.4 }), 2.2], white: [surface('white_rough_plaster', { color: 0xc9c2bb, metalness: 0 }), 3.4], ochre: [surface('rough_plaster_broken', { color: 0xd2c2b2, metalness: 0 }), 3.4], tiles: [surface('clay_roof_tiles_02', { color: 0xa39088, metalness: 0 }), 1] };
    // one lot per surface and per 26 m square, so what is behind the player or a wall away is not drawn
    const lots = new Map<string, [Skin, THREE.BufferGeometry[]]>(), put = (k: Skin, ...list: THREE.BufferGeometry[]) => { for (const g of list) { const p = g.attributes.position, key = `${k} ${Math.floor((p.getX(0) + 200) / CELL)} ${Math.floor((p.getZ(0) + 200) / CELL)}`, lot = lots.get(key); if (lot) lot[1].push(g); else lots.set(key, [k, [g]]); } };
    for (const b of boxes) {
      if (b.ghost) continue; const { x, y, z, w, h, d } = b, top = y + h;
      if (b.skin === 'container') {
        const t = b.tint!, k = new THREE.Color(t).multiplyScalar(0.7).getHex(); put('container', boxGeo({ x, y: y + 0.06, z, w: w - 0.1, h: h - 0.12, d: d - 0.1 }, 2.2, t));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) put('rust', bar(x + sx * (w / 2 - 0.07), y, z + sz * (d / 2 - 0.07), 0.14, h, 0.14, k));
        for (const e of [y, top - 0.12]) { for (const sz of [-1, 1]) put('rust', bar(x, e, z + sz * (d / 2 - 0.05), w, 0.12, 0.1, k)); for (const sx of [-1, 1]) put('rust', bar(x + sx * (w / 2 - 0.05), e, z, 0.1, 0.12, d, k)); }
        const long = w > d; for (const o of [-0.7, -0.35, 0.35, 0.7]) put('rust', long ? bar(x + w / 2, y + 0.1, z + o, 0.05, h - 0.2, 0.05, 0x9a9a9a) : bar(x + o, y + 0.1, z + d / 2, 0.05, h - 0.2, 0.05, 0x9a9a9a));
      } else if (b.skin === 'gate') { const m = new THREE.Group(); this.mesh([boxGeo({ x, y, z, w, h, d: d * 0.6 }, 2.4, 0x7f8a92)], mats.iron![0], true, m); const f: THREE.BufferGeometry[] = []; for (const o of [-1, 0, 1]) f.push(bar(x + o * (w / 2 - 0.05), y, z, 0.1, h, d, 0x777777)); for (const e of [0.02, h / 2, h - 0.12]) f.push(bar(x, y + e, z, w, 0.1, d, 0x777777)); this.mesh(f, mats.rust![0], true, m); this.scene.add(m); this.doors.set(b.id!, m); }
      else if (b.skin === 'pump') {
        const c = (r: number, len: number, px: number, py: number, pz: number, rx = 0, rz = 0) => { const g = new THREE.CylinderGeometry(r, r, len, 20).rotateX(rx).rotateZ(rz).translate(px, py, pz); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.8), 3)); return g; };
        put('rust', c(1.15, 0.9, x, 0.62, z), c(1.28, 0.1, x, 0.2, z), c(1.28, 0.1, x, 1.05, z), c(0.5, 0.5, x, 1.27, z), c(0.17, 2.4, x + 0.75, 2.5, z), c(0.24, 0.08, x + 0.75, 1.5, z), c(0.17, 2.6, x, 1.2, z + 0.95, 0, Math.PI / 2)); put('concrete', bar(x, 0, z, w, 0.18, d));
      } else if (b.skin === 'panel') {
        const along = w > d; put('rust', boxGeo(b, 1.4, 0x8d9a92)); this.panelLamp ??= new THREE.MeshBasicMaterial({ color: 0xff3b1f });
        const f = along ? z + d / 2 : z; if (b.id === 'panel') { for (let i = 0; i < 3; i++) put('rust', bar(x - 0.7 + i * 0.7, 0.25, f + 0.01, 0.6, 1.4, 0.03, 0x68736d)); put('rust', bar(x + 0.7, 0.95, f + 0.1, 0.06, 0.34, 0.2, 0xd8b13a)); for (let i = 0; i < 3; i++) this.mesh(new THREE.SphereGeometry(0.035, 10, 8).translate(x - 0.7 + i * 0.7, 1.72, f + 0.03), this.panelLamp, false); }
        else { put('rust', bar(x, 0.9, f + 0.12, 0.42, 0.05, 0.05, 0xd8b13a), bar(x, 0.7, f + 0.12, 0.05, 0.45, 0.05, 0xd8b13a)); this.mesh(new THREE.SphereGeometry(0.04, 10, 8).translate(x, 1.36, f + 0.02), this.panelLamp, false); }
      } else if (b.skin === 'fence') { for (let px = x - w / 2; px <= x + w / 2 + 0.01; px += w / Math.round(w / 2.6)) put('rust', bar(px, 0, z, 0.08, h + 0.1, 0.08, 0x8a8f92)); put('rust', bar(x, h, z, w, 0.06, 0.06, 0x8a8f92), bar(x, 0.05, z, w, 0.06, 0.06, 0x8a8f92)); const g = new THREE.PlaneGeometry(w, h).translate(x, h / 2, z), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w * 5, uv.getY(i) * h * 5); this.mesh(g, new THREE.MeshStandardMaterial({ map: fenceTexture(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.5 }), false); }
      else if (mats[b.skin]) put(b.skin, boxGeo(b, mats[b.skin]![1], b.tint));
    }
    const glass = town({ put, bar }); this.mesh(glass.lit, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.15, 0.5) }), false); this.mesh(glass.dark, new THREE.MeshStandardMaterial({ color: 0x1a1f28, roughness: 0.08, metalness: 0.2, envMapIntensity: 1.6 }), false);
    // trims: roof edges and door frames keep the big plain walls from looking like cardboard
    put('concrete', bar(-2, 3.72, 9.35, 25.2, 0.2, 0.18), bar(-2, 3.72, -5.35, 25.2, 0.2, 0.18)); for (const [dx, dz] of [[-2, 9], [5.5, -5]]) put('planks', bar(dx - 1, 0, dz, 0.12, 2.36, 0.4), bar(dx + 1, 0, dz, 0.12, 2.36, 0.4), bar(dx, 2.3, dz, 2.12, 0.12, 0.4)); for (const [wx, wz] of [[-9, 9], [5, 9], [-9, -5]]) put('planks', bar(wx, 0.98, wz, 2, 0.08, 0.42), bar(wx, 2.3, wz, 2, 0.1, 0.36), bar(wx, 1.05, wz, 0.05, 1.25, 0.06));
    for (let z = -51; z <= -25; z += 4.33) put('rust', bar(9.25, 0, z, 0.2, 5.4, 0.2, 0x70757a), bar(27.75, 0, z, 0.2, 5.4, 0.2, 0x70757a), bar(18.5, 5.1, z, 18.6, 0.26, 0.16, 0x70757a)); put('concrete', bar(1, 3.4, -69.7, 5.6, 0.5, 0.9), bar(-1.75, 0, -69.7, 0.5, 4.5, 1), bar(3.75, 0, -69.7, 0.5, 4.5, 1));
    for (const [k, g] of lots.values()) this.mesh(g, mats[k]![0]);
  }

  /** Mara's boat, pulled up on the sand where the mission starts. */
  private landing() { const o = this.mesh(rowboat(), surface('weathered_brown_planks', { color: 0xffffff, metalness: 0, side: THREE.DoubleSide })); o.position.set(-0.4, 0.03, 59.3); o.rotation.set(0.05, 0.5, 0.13); }
  /** Boats at the quay. They ride the swell. */
  private afloat: { o: THREE.Object3D; y: number; turn: number; k: number }[] = [];
  private moored() { const m = surface('weathered_brown_planks', { color: 0xffffff, metalness: 0, side: THREE.DoubleSide }); MOORED.forEach(([kind, x, z, turn, colour]) => { const o = this.mesh(kind === 'trawler' ? trawler(colour) : rowboat(colour), m), y = FLOAT - (kind === 'trawler' ? 0.62 : 0.14); o.position.set(x, y, z); o.rotation.y = turn; this.afloat.push({ o, y, turn, k: kind === 'trawler' ? 0.5 : 1 }); }); }
  private props(models: GLTF[]) {
    (['crate', 'milcrate', 'oldcrate', 'barrel', 'barrier', 'car', 'bench', 'utility'] as Skin[]).forEach((skin, n) => {
      for (const zone of [0, 1, 2]) { const list = boxes.filter((b) => b.skin === skin && (b.z > 9.3 ? 0 : b.z > -6 ? 1 : 2) === zone); if (!list.length) continue; const root = models[n].scene; root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(root, true), size = bb.getSize(new THREE.Vector3()), mid = bb.getCenter(new THREE.Vector3());
      root.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const im = new THREE.InstancedMesh(o.geometry, o.material, list.length), m = new THREE.Matrix4(), q = new THREE.Matrix4();
        list.forEach((b, i) => { const flip = (size.x > size.z) !== (b.w > b.d) && Math.abs(b.w - b.d) > 0.1, w = flip ? b.d : b.w, d = flip ? b.w : b.d; m.makeTranslation(b.x, b.y, b.z).multiply(q.makeRotationY((flip ? Math.PI / 2 : 0) + (skin === 'barrel' ? i * 1.3 : skin === 'crate' ? Math.floor(i * 1.7) * Math.PI / 2 : i % 2 * Math.PI))).multiply(q.makeScale(w / size.x, b.h / size.y, d / size.z)).multiply(q.makeTranslation(-mid.x, -bb.min.y, -mid.z)).multiply(o.matrixWorld); im.setMatrixAt(i, m); });
        im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); this.scene.add(im); }); }
    });
  }
  /** The island beyond the walls: ground, rocks along the water, shrubs and dry grass. */
  private async coast(load: Load) {
    const rnd = dice(11), ground = terrain(); ground.receiveShadow = true; this.scene.add(ground); const [a, b, c, s1, s2] = await Promise.all(['namaqualand_boulder_03', 'namaqualand_boulder_05', 'rock_07', 'shrub_03', 'shrub_02'].map(load)), shore = rocks(rnd);
    [a, b, c].forEach((m, i) => { const all = shore[i]; if (all.length) this.scene.add(scatter(m, all, 0x9a918c)); });
    const bush: Parameters<typeof scatter>[1][] = [[], []], tufts: { x: number; y: number; z: number; size: number }[] = []; for (let n = 0; n < 40000 && tufts.length < 7000; n++) { const near = n % 3 > 0, x = near ? FLAT.x1 + rnd() * 70 : -46 + rnd() * 230, z = near ? -90 + rnd() * 160 : -80 - rnd() * 90, d = inland(x, z), h = land(x, z); if (d < 5 || h < 0.35 || (x > FLAT.x0 && x < FLAT.x1 && z > FLAT.z0 && z < FLAT.z1) || rough(x / 7, z / 7) < 0.42) continue; if (rnd() < 0.045) bush[n % 2].push({ x, y: h - 0.1, z, size: 0.7 + rnd() * 1.5, turn: rnd() * 6 } as never); else tufts.push({ x, y: h, z, size: 0.35 + rnd() * 0.5 }); }
    this.scene.add(scatter(s1, bush[0], 0x8f8a63), scatter(s2, bush[1], 0x8a8a68), grass(tufts, this.time));
  }
  private salt() {
    const m = patch(new THREE.MeshStandardMaterial({ color: 0xd8cfd2, roughness: 0.92, map: this.salt2.c, normalMap: this.salt2.n, normalScale: new THREE.Vector2(1.3, 1.3) }), detail(4.7, 0.9), { key: 'heap', run: (sh) => { sh.vertexShader = swap(swap(sh.vertexShader, 'common', 'varying float vUp;'), 'begin_vertex', 'vUp = position.y;'); sh.fragmentShader = swap(swap(sh.fragmentShader, 'common', 'varying float vUp;'), 'map_fragment', 'diffuseColor.rgb *= mix(.58, 1., smoothstep(0., .5, vUp));'); } });
    for (const [a, b] of [[-99, -11], [-11, 9], [9, 99]]) this.mesh(mounds.filter((q) => q.x > a && q.x <= b).map(({ x, z, r, h }, k) => { const g = new THREE.CylinderGeometry(0.14, 1, 1, 36, 12, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), lump = 1 + 0.07 * Math.sin(a * 3 + k * 2) + 0.05 * Math.sin(a * 7 + v * 9 + k), rad = r * (1 - v ** 0.92 * 0.88) * lump; p.setXYZ(i, x + Math.cos(a) * rad, h * (v > 0.99 ? 0.985 : v), z + Math.sin(a) * rad); } const cap = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(r * 0.14, h * 0.05, r * 0.14).translate(x, h * 0.97, z); g.computeVertexNormals(); const all = mergeGeometries([g, cap])!, q = all.attributes.position, uv = all.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / 1.7, -q.getZ(i) / 1.7); return all; }), m);
  }

  private beam(len: number, r: number, colour: number, a: number) {
    const g = new THREE.ConeGeometry(r, len, 24, 1, true).translate(0, -len / 2, 0).rotateZ(Math.PI / 2), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(colour) }, a: { value: a }, l: { value: len }, glow: this.glow }, vertexShader: 'varying float d; varying vec3 n, v; uniform float l; void main(){ d = position.x/l; n = normalMatrix*normal; vec4 p = modelViewMatrix*vec4(position,1.); v = -p.xyz; gl_Position = projectionMatrix*p; }', fragmentShader: 'varying float d; varying vec3 n, v; uniform vec3 c; uniform float a, glow; void main(){ float e = abs(dot(normalize(n + 1e-5), normalize(v))); gl_FragColor = vec4(c, a*pow(clamp(1.-d,0.,1.),1.6)*e*e*glow); }' });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
  }
  private lattice(x: number, y: number, z: number, w0: number, w1: number, h: number, n: number) {
    const out: THREE.BufferGeometry[] = [], stick = (a: THREE.Vector3, b: THREE.Vector3, t: number) => { const l = a.distanceTo(b), g = boxGeo({ x: 0, y: -l / 2, z: 0, w: t, h: l, d: t }, 2, 0x7e8488); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); out.push(g); };
    const at = (i: number, k: number) => { const w = (w0 + (w1 - w0) * k / n) / 2, s = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return new THREE.Vector3(x + s[0] * w, y + h * k / n, z + s[1] * w); };
    for (let i = 0; i < 4; i++) for (let k = 0; k < n; k++) { stick(at(i, k), at(i, k + 1), 0.13); stick(at(i, k + 1), at(i + 1, k + 1), 0.08); stick(at(i, k), at(i + 1, k + 1), 0.06); } return out;
  }
  private towers() {
    const steel = surface('rusty_metal_02', { color: 0xa9adb2 }); this.mesh(this.lattice(-23, 2.8, -28, 2.4, 1.6, 7, 4), steel); this.mesh([bar(-23, 9.8, -28, 2.6, 0.14, 2.6), bar(-23, 11.4, -28, 2.1, 0.2, 2.1), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => bar(-23 + a * 0.85, 9.9, -28 + b * 0.85, 0.08, 1.5, 0.08)))], steel);
    this.harbour.position.set(-23, 10.7, -28); const s = this.sprite(0xfff0c8, 7); this.harbour.add(s); for (const r of [0, Math.PI]) { const b = this.beam(60, 3.4, 0xffe6b4, 0.34); b.rotation.y = r; this.harbour.add(b); } this.scene.add(this.harbour); this.beams.push(this.harbour);
  }
  private sprite(colour: number, size: number) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot ??= glowTexture(), color: new THREE.Color(colour).multiplyScalar(2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(size); return s; }
  private dot?: THREE.Texture;
  private far() { // where the next missions happen: the island, the radio mast and Keeper's lighthouse
    const rock = new THREE.MeshStandardMaterial({ color: 0x3a3640, roughness: 1 }), hill = (x: number, z: number, r: number, h: number, k: number) => { const g = new THREE.ConeGeometry(1, 1, 40, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), v = p.getY(i) + 0.5, l = 1 + 0.16 * Math.sin(a * 3 + k) + 0.09 * Math.sin(a * 8 + k * 2 + v * 7), q = Math.hypot(p.getX(i), p.getZ(i)); p.setXYZ(i, x + Math.cos(a) * q * r * l, (1 - (1 - v) ** 1.6) * h * l - 0.5, z + Math.sin(a) * q * r * l * 0.6); } g.computeVertexNormals(); return g; };
    this.mesh([hill(-118, -205, 34, 13, 7)], rock, false);
    const g: THREE.BufferGeometry[] = [], cyl = (r1: number, r0: number, h: number, y: number) => g.push(new THREE.CylinderGeometry(r1, r0, h, 24).translate(-118, y + h / 2, -205)); cyl(3.1, 4.6, 30, 11); cyl(4.3, 4.3, 0.7, 41); cyl(2.2, 2.2, 4.4, 41.7); cyl(0.3, 2.9, 2.6, 46.1); this.mesh(g, new THREE.MeshStandardMaterial({ color: 0xb8aeb0, roughness: 0.8 }), false);
    const keeper = new THREE.Group(); keeper.position.set(-118, 44, -205); keeper.add(this.sprite(0xffe2a8, 46)); for (const r of [0, Math.PI]) { const b = this.beam(260, 15, 0xffdca0, 0.3); b.rotation.y = r; keeper.add(b); } this.scene.add(keeper); this.beams.push(keeper);
    this.mesh(this.lattice(46, land(46, -166) - 1, -166, 6, 1.4, 46, 9), rock, false); const red = this.sprite(0xff3a22, 9); red.position.set(46, land(46, -166) + 46, -166); this.scene.add(red); this.glows.push({ s: red, i: -1 });
  }
  private lamps() { const bulbs: THREE.BufferGeometry[] = [], caps: THREE.BufferGeometry[] = []; lamps.forEach((l, i) => { bulbs.push(new THREE.SphereGeometry(0.08, 10, 8).translate(l.x, l.y + 0.12, l.z)); caps.push(new THREE.ConeGeometry(0.26, 0.2, 16, 1, true).translate(l.x, l.y + 0.26, l.z)); const s = this.sprite(l.color, 1.5); s.position.set(l.x, l.y + 0.08, l.z); this.scene.add(s); this.glows.push({ s, i }); }); this.mesh(bulbs, new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), false); this.mesh(caps, new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide }), false); }

  setDoor(id: string, k: number) { const d = this.doors.get(id); if (!d) return; if (id === 'gate') d.position.y = k * 3.1; else { d.position.x = k * 1.75; } }
  /** Returns true when the shadow map has to be drawn again. */
  update(dt: number, eye: THREE.Vector3, tick: number) {
    this.time.value += dt; const t = this.time.value; this.sea.update(t); for (const [i, b] of this.afloat.entries()) { b.o.position.y = b.y + Math.sin(t * 0.8 + i * 1.7) * 0.07 * b.k; b.o.rotation.set(Math.sin(t * 0.66 + i) * 0.018 * b.k, b.turn + Math.sin(t * 0.2 + i * 2) * 0.02, Math.sin(t * 0.92 + i * 2.1) * 0.045 * b.k); }
    this.fade += ((this.lightOn ? 1 : 0) - this.fade) * (1 - Math.exp(-dt * 3)); this.harbour.visible = this.fade > 0.01; this.harbour.children.forEach((c) => { const m = (c as THREE.Mesh).material as THREE.ShaderMaterial & THREE.SpriteMaterial; if (m.uniforms) m.uniforms.a.value = 0.34 * this.fade; else m.opacity = this.fade; }); this.panelLamp.color.setHex(this.lightOn ? 0xff3b1f : 0x58ff7a);
    this.beams[0].rotation.y = t * 0.9; this.beams[1].rotation.y = -t * 0.45; for (const g of this.glows) if (g.i < 0) g.s.material.opacity = Math.sin(t * 2.2) > 0.2 ? 1 : 0.08;
    // only the nearest lamps really light the scene
    const near = lamps.map((l, i) => ({ l, i, d: Math.hypot(l.x - eye.x, l.z - eye.z) - l.range * 0.4 })).sort((a, b) => a.d - b.d);
    if (this.main !== near[0].i) { const old = near.findIndex((n) => n.i === this.main); if (old > 0 && near[0].d > near[old].d - 1.5) near.unshift(...near.splice(old, 1)); else { this.main = near[0].i; this.lights[0].shadow.needsUpdate = true; } } // do not flicker between two lamps
    this.lights.forEach((p, k) => { const { l, i, d } = near[k]; p.position.set(l.x, l.y - 0.1, l.z); p.color.setHex(l.color); p.distance = l.range; const seen = d < 0 || k === 0 || sees(eye.x, eye.y, eye.z, l.x, l.y - 0.15, l.z) ? 1 : 0; this.reach[k] += (seen - this.reach[k]) * (1 - Math.exp(-dt * 7)); p.intensity = this.reach[k] * l.power * Math.min(1, Math.max(0, (38 - d) / 8)) * (i === 2 && !this.lightOn ? 0.55 + 0.45 * Math.sin(t * 23) * Math.sin(t * 7.1) : 1); });
    if (tick % 2 === 0) { const q = 60 / 2048 * 8, x = Math.round(eye.x / q) * q, z = Math.round(eye.z / q) * q; this.sun.target.position.set(x, 0, z); this.sun.position.copy(SUN).multiplyScalar(62).add(this.sun.target.position); this.sun.shadow.needsUpdate = true; } else if (tick % 6 === 1 || tick < 8) this.lights[0].shadow.needsUpdate = near[0].d < 12 || tick < 8;
    return true;
  }
}
