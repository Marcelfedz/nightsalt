/** Dresses the level's boxes: surfaces, props, salt pans, sea, sky, lamps and the lighthouse on the horizon. */
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { aged, detail, NOISE, patch, Sky, softShadows, swap, wet } from './patch.ts';
import { rowboat, trawler } from './boats.ts';
import { FLOAT, MOORED, town } from './town.ts';
import { dice, grass, outcrops, rocks, scatter, Sea, terrain } from './coast.ts';
import { FAR_MAST, FLAT, HILL, inland, land, levelled, PORT, rough, SEA } from '../sim/land.ts';
import { sees } from '../sim/space.ts';
import type { Lamp } from '../sim/build.ts';
import { boxes, glass, rooms, things, island, lamps, look, MISSION, panes, roofs, type Box, type Skin } from '../sim/map.ts';
import { freighter, port, sign, station4, strut, tint } from './places.ts';
import { cranes } from '../sim/level3.ts';
import { LAMP } from '../sim/level4.ts';
import { Panes } from './glass.ts';
import { Rooms, shell } from './rooms.ts';
import { MAST } from '../sim/level2.ts';

/** The second mission happens by moonlight. */
export const NIGHT = look.night;
export const SUN = (NIGHT ? new THREE.Vector3(-0.62, 0.34, 0.74) : new THREE.Vector3(-0.66, 0.3, -0.72)).normalize();
/** How many lamps really light the scene at once. */
export const LAMPS = 2;
const CELL = 26;
/** The lamp of the pump house that suffers when the harbour light goes. */
const FLICKER = lamps.findIndex((l) => l.group === 'house');
const HAZE = NIGHT ? 0x1f3350 : 0x8d8195, tex = new THREE.TextureLoader();
export type Load = (name: string) => Promise<GLTF>;
let aniso = 4;
/** Every picture is loaded once, however many surfaces use it. */
const pictures = new Map<string, THREE.Texture>();
function surface(id: string, more: THREE.MeshStandardMaterialParameters = {}, repeat = 1) {
  const t = (s: string, colour = false) => { const key = `${id}_${s}_${repeat}`, had = pictures.get(key); if (had) return had; const m = tex.load(`assets/tex/${id}_${s}.webp`); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.setScalar(repeat); m.anisotropy = aniso; if (colour) m.colorSpace = THREE.SRGBColorSpace; pictures.set(key, m); return m; };
  const arm = t('r'), m = new THREE.MeshStandardMaterial({ map: t('c', true), normalMap: t('n'), roughnessMap: arm, metalnessMap: arm, metalness: 1, vertexColors: true, shadowSide: THREE.FrontSide, ...more }); return patch(m, detail(), aged(/wall|plaster|iron|planks|rusty/.test(id) ? 1 : 0.6));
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
  scene = new THREE.Scene(); sun = NIGHT ? new THREE.DirectionalLight(0xa9c4ff, 1.35) : new THREE.DirectionalLight(0xffb98f, 2.1); /** Where things are being put: the scene, or the island seen from the hill. */ private home: THREE.Object3D = this.scene; powered = !NIGHT; env!: THREE.Texture;
  lights: THREE.PointLight[] = []; private time = { value: 0 }; private sea!: Sea; private beams: THREE.Object3D[] = []; private harbour = new THREE.Group(); private doors = new Map<string, THREE.Object3D>(); private glows: { s: THREE.Sprite; i: number }[] = []; private panelLamp!: THREE.MeshBasicMaterial;
  lightOn = true; sky = new Sky(); private main = 0; private reach = [1, 1, 1]; private fade = 1; /** The beams are added before the film curve when there is a picture to add them to, and need more light there. */
  glow = { value: 1 }; private salt2!: { n: THREE.Texture; c: THREE.Texture };

  async build(renderer: THREE.WebGLRenderer, load: Load) {
    aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()); const s = this.scene;
    const [, hdr, sky, ...props] = await Promise.all([this.sky.load(), new HDRLoader().loadAsync(`assets/${NIGHT ? 'night' : 'sky'}.hdr`), tex.loadAsync(`assets/${NIGHT ? 'night' : 'sky'}.webp`), ...['wooden_crate_02', 'wooden_military_crate', 'old_military_crate', 'barrel_03', 'concrete_road_barrier_02', 'covered_car', 'painted_wooden_bench', 'utility_box_02', 'vintage_radio_transceiver'].map(load)]) as [void, THREE.DataTexture, THREE.Texture, ...GLTF[]];
    const pm = new THREE.PMREMGenerator(renderer); hdr.mapping = sky.mapping = THREE.EquirectangularReflectionMapping; this.env = pm.fromEquirectangular(hdr).texture; hdr.dispose(); pm.dispose();
    // the glow of the picture sits at 47 degrees; turn it to where our sun is
    const turn = Math.atan2(SUN.x, SUN.z) - (NIGHT ? Math.atan2(0.816, 0.578) : Math.atan2(0.683, 0.73)); sky.colorSpace = THREE.SRGBColorSpace; s.background = sky; s.environment = this.env; s.backgroundRotation.y = s.environmentRotation.y = turn; s.backgroundIntensity = NIGHT ? 0.42 : 0.8; s.environmentIntensity = NIGHT ? 0.34 : 0.62;
    s.fog = new THREE.FogExp2(HAZE, NIGHT ? 0.0042 : 0.0062);
    const c = this.sun.shadow.camera; this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(2048); c.left = c.bottom = -30; c.right = c.top = 30; c.near = 1; c.far = 130; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03; softShadows(60, 129); s.add(this.sun, this.sun.target);
    for (let i = 0; i < LAMPS; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 1.7); this.lights.push(l); s.add(l); }
    // the lamp that lights the player casts shadows too, so a guard in the doorway throws his across the floor
    const lamp = this.lights[0]; lamp.castShadow = true; lamp.shadow.mapSize.setScalar(512); lamp.shadow.camera.near = 0.15; lamp.shadow.bias = -0.004; lamp.shadow.normalBias = 0.03; lamp.shadow.radius = 3; lamp.shadow.needsUpdate = this.sun.shadow.needsUpdate = true; lamp.shadow.autoUpdate = this.sun.shadow.autoUpdate = false;
    if (NIGHT) { this.home = new THREE.Group(); this.home.position.y = -look.up; s.add(this.home); this.lightOn = false; }
    this.ground(); this.boxes(island); this.props(props, island.boxes); if (!NIGHT) this.landing(); this.moored(); await this.coast(load); this.hung = await this.inside.build(load, things, rooms, lamps); s.add(this.inside.group); this.salt(); this.towers(); this.far(); if (NIGHT) { this.distant(); this.home = s; this.lightOn = true; this.station(); this.boxes({ boxes, roofs, panes, lamps, glass }); this.props(props, boxes); } this.lamps();
  }
  /** Once everything is in the scene: every lit material learns how much sky it sees. */
  shade() { const done = new Set<THREE.Material>(); this.scene.traverse((o) => { const m = (o as THREE.Mesh).material; for (const x of Array.isArray(m) ? m : m ? [m] : []) if (x instanceof THREE.MeshStandardMaterial && !done.has(x)) { done.add(x); patch(x, this.sky.patch()); } }); }
  private mesh(g: THREE.BufferGeometry | THREE.BufferGeometry[], m: THREE.Material, cast = true, to: THREE.Object3D = this.home) { const o = new THREE.Mesh(Array.isArray(g) ? mergeGeometries(g)! : g, m); o.castShadow = cast && (to !== this.home || this.home === this.scene); o.receiveShadow = true; to.add(o); return o; }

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
    this.mesh(island.pans.map((p) => { const g = new THREE.PlaneGeometry(p.w, p.d, 24, 14).rotateX(-Math.PI / 2).translate(p.x, 0.03, p.z), a = g.attributes.position, e = new Float32Array(a.count), uv = g.attributes.uv; for (let i = 0; i < a.count; i++) { e[i] = Math.min(p.w / 2 - Math.abs(a.getX(i) - p.x), p.d / 2 - Math.abs(a.getZ(i) - p.z)); uv.setXY(i, a.getX(i) / 7, a.getZ(i) / 7); } g.setAttribute('edge', new THREE.BufferAttribute(e, 1)); return g; }), pan, false);
    this.sea = new Sea(waves); this.home.add(this.sea.mesh);
  }

  /** Large lighter and darker patches, so a repeated texture does not look repeated, and puddles. */
  private patchy(m: THREE.MeshStandardMaterial) {
    return patch(m, { key: 'patchy', run: (sh) => { sh.vertexShader = swap(swap(sh.vertexShader, 'common', 'varying vec2 vW;'), 'begin_vertex', 'vW = position.xz;'); sh.fragmentShader = swap(swap(sh.fragmentShader, 'common', 'varying vec2 vW;'), 'map_fragment', 'diffuseColor.rgb *= .72 + .5 * fbm(vW*.4);'); } }, wet(0.5));
  }

  private inside = new Rooms(); private hung: Lamp[] = [];
  /** The windows of the level being played. */
  panes!: Panes;
  private mats?: Partial<Record<Skin, [THREE.Material, number]>>;
  private boxes(level: Pick<typeof island, 'boxes' | 'roofs' | 'panes' | 'lamps' | 'glass'>) {
    const mats: Partial<Record<Skin, [THREE.Material, number]>> = this.mats ??= { concrete: [patch(surface('concrete_wall_004', { color: 0xb5b0b0 }), wet(0.45)), 3], plaster: [surface('plastered_wall_04', { color: 0xc0b4aa }), 3], iron: [surface('worn_corrugated_iron', { color: 0xb8bcc4 }), 2.4], planks: [surface('weathered_brown_planks', { color: 0xb9aba0 }), 2], rust: [surface('rusty_metal_02'), 2], stone: [patch(surface('rustic_stone_wall_02', { color: 0xc4bcba }), wet(0.42)), 2.4], container: [surface('worn_corrugated_iron', { metalness: 0.4 }), 2.2], white: [surface('white_rough_plaster', { color: 0xc9c2bb, metalness: 0 }), 3.4], ochre: [surface('rough_plaster_broken', { color: 0xd2c2b2, metalness: 0 }), 3.4], tiles: [surface('clay_roof_tiles_02', { color: 0xa39088, metalness: 0 }), 1], grate: [surface('rusty_metal_02', { color: 0x8a9096 }), 1.2], rail: [surface('rusty_metal_02', { color: 0x8a9096 }), 1.2] };
    // one lot per surface and per 26 m square, so what is behind the player or a wall away is not drawn
    const lots = new Map<string, [Skin, THREE.BufferGeometry[]]>(), put = (k: Skin, ...list: THREE.BufferGeometry[]) => { for (const g of list) { const p = g.attributes.position, key = `${k} ${Math.floor((p.getX(0) + 200) / CELL)} ${Math.floor((p.getZ(0) + 200) / CELL)}`, lot = lots.get(key); if (lot) lot[1].push(g); else lots.set(key, [k, [g]]); } };
    for (const b of level.boxes) {
      if (b.ghost) continue; const { x, y, z, w, h, d } = b, top = y + h;
      if (b.id === 'stack') { this.hanging(b, mats); continue; }
      if (b.skin === 'container') {
        const t = b.tint!, k = new THREE.Color(t).multiplyScalar(0.7).getHex(); put('container', boxGeo({ x, y: y + 0.06, z, w: w - 0.1, h: h - 0.12, d: d - 0.1 }, 2.2, t));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) put('rust', bar(x + sx * (w / 2 - 0.07), y, z + sz * (d / 2 - 0.07), 0.14, h, 0.14, k));
        for (const e of [y, top - 0.12]) { for (const sz of [-1, 1]) put('rust', bar(x, e, z + sz * (d / 2 - 0.05), w, 0.12, 0.1, k)); for (const sx of [-1, 1]) put('rust', bar(x + sx * (w / 2 - 0.05), e, z, 0.1, 0.12, d, k)); }
        const long = w > d; for (const o of [-0.7, -0.35, 0.35, 0.7]) put('rust', long ? bar(x + w / 2, y + 0.1, z + o, 0.05, h - 0.2, 0.05, 0x9a9a9a) : bar(x + o, y + 0.1, z + d / 2, 0.05, h - 0.2, 0.05, 0x9a9a9a));
      } else if (b.skin === 'gate') { const m = new THREE.Group(); this.mesh([boxGeo({ x, y, z, w, h, d: d * 0.6 }, 2.4, 0x7f8a92)], mats.iron![0], true, m); const f: THREE.BufferGeometry[] = []; for (const o of [-1, 0, 1]) f.push(bar(x + o * (w / 2 - 0.05), y, z, 0.1, h, d, 0x777777)); for (const e of [0.02, h / 2, h - 0.12]) f.push(bar(x, y + e, z, w, 0.1, d, 0x777777)); this.mesh(f, mats.rust![0], true, m); this.home.add(m); this.doors.set(b.id!, m); }
      else if (b.skin === 'pump') {
        const c = (r: number, len: number, px: number, py: number, pz: number, rx = 0, rz = 0) => { const g = new THREE.CylinderGeometry(r, r, len, 20).rotateX(rx).rotateZ(rz).translate(px, py, pz); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.8), 3)); return g; };
        put('rust', c(1.15, 0.9, x, 0.62, z), c(1.28, 0.1, x, 0.2, z), c(1.28, 0.1, x, 1.05, z), c(0.5, 0.5, x, 1.27, z), c(0.17, 2.4, x + 0.75, 2.5, z), c(0.24, 0.08, x + 0.75, 1.5, z), c(0.17, 2.6, x, 1.2, z + 0.95, 0, Math.PI / 2)); put('concrete', bar(x, 0, z, w, 0.18, d));
      } else if (b.skin === 'panel') {
        const along = w > d; put('rust', boxGeo(b, 1.4, 0x8d9a92)); this.panelLamp ??= new THREE.MeshBasicMaterial({ color: 0xff3b1f });
        const f = along ? z + d / 2 : z; if (b.id === 'panel') { for (let i = 0; i < 3; i++) put('rust', bar(x - 0.7 + i * 0.7, y + 0.25, f + 0.01, 0.6, 1.4, 0.03, 0x68736d)); put('rust', bar(x + 0.7, y + 0.95, f + 0.1, 0.06, 0.34, 0.2, 0xd8b13a)); for (let i = 0; i < 3; i++) this.mesh(new THREE.SphereGeometry(0.035, 10, 8).translate(x - 0.7 + i * 0.7, y + 1.72, f + 0.03), this.panelLamp, false); }
        else { put('rust', bar(x, y + 0.9, f + 0.12, 0.42, 0.05, 0.05, 0xd8b13a), bar(x, y + 0.7, f + 0.12, 0.05, 0.45, 0.05, 0xd8b13a)); this.mesh(new THREE.SphereGeometry(0.04, 10, 8).translate(x, y + 1.36, f + 0.02), this.panelLamp, false); }
      } else if (b.skin === 'fence') { for (let px = x - w / 2; px <= x + w / 2 + 0.01; px += w / Math.round(w / 2.6)) put('rust', bar(px, 0, z, 0.08, h + 0.1, 0.08, 0x8a8f92)); put('rust', bar(x, h, z, w, 0.06, 0.06, 0x8a8f92), bar(x, 0.05, z, w, 0.06, 0.06, 0x8a8f92)); const g = new THREE.PlaneGeometry(w, h).translate(x, h / 2, z), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w * 5, uv.getY(i) * h * 5); this.mesh(g, new THREE.MeshStandardMaterial({ map: fenceTexture(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.5 }), false); }
      else if (b.skin === 'terrace') { for (const g of [boxGeo({ x, y, z: z + d / 2 - 0.15, w, h: h - 0.02, d: 0.3 }, 2.4)]) put('stone', g); }
      else if (b.skin === 'rail') { const along = w > d, n = along ? w : d; put('rail', bar(x, top - 0.05, z, w, 0.05, d, 0x8d9398), bar(x, y + h * 0.5, z, w * (along ? 1 : 0.6), 0.03, d * (along ? 0.6 : 1), 0x8d9398)); for (let o = -n / 2; o <= n / 2 + 0.01; o += n / Math.max(1, Math.round(n / 1.1))) put('rail', bar(x + (along ? o : 0), y, z + (along ? 0 : o), 0.05, h, 0.05, 0x8d9398)); }
      else if (mats[b.skin]) put(b.skin, boxGeo(b, mats[b.skin]![1], b.tint));
    }
    if (NIGHT && level !== island) this.extras(put); const far = new Panes(level.glass, level.panes); if (!NIGHT || level !== island) this.panes = far; this.home.add(far.group); if (!NIGHT || level !== island) shell({ put, bar }, rooms); const lit = town({ put, bar }, level, level === island); if (lit.lit.length) this.mesh(lit.lit, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.15, 0.5) }), false); if (lit.dark.length) this.mesh(lit.dark, new THREE.MeshStandardMaterial({ color: 0x1a1f28, roughness: 0.08, metalness: 0.2, envMapIntensity: 1.6 }), false);
    if (level === island) {
    // trims: roof edges and door frames keep the big plain walls from looking like cardboard
    put('concrete', bar(-2, 3.72, 9.35, 25.2, 0.2, 0.18), bar(-2, 3.72, -5.35, 25.2, 0.2, 0.18)); for (const [dx, dz] of [[-2, 9], [5.5, -5]]) put('planks', bar(dx - 1, 0, dz, 0.12, 2.36, 0.4), bar(dx + 1, 0, dz, 0.12, 2.36, 0.4), bar(dx, 2.3, dz, 2.12, 0.12, 0.4)); for (const [wx, wz] of [[-9, 9], [5, 9], [-9, -5]]) put('planks', bar(wx, 0.98, wz, 2, 0.08, 0.42), bar(wx, 2.3, wz, 2, 0.1, 0.36), bar(wx, 1.05, wz, 0.05, 1.25, 0.06));
    for (let z = -51; z <= -25; z += 4.33) put('rust', bar(9.25, 0, z, 0.2, 5.4, 0.2, 0x70757a), bar(27.75, 0, z, 0.2, 5.4, 0.2, 0x70757a), bar(18.5, 5.1, z, 18.6, 0.26, 0.16, 0x70757a)); put('concrete', bar(1, 3.4, -69.7, 5.6, 0.5, 0.9), bar(-1.75, 0, -69.7, 0.5, 4.5, 1), bar(3.75, 0, -69.7, 0.5, 4.5, 1));
    }
    for (const [k, g] of lots.values()) this.mesh(g, mats[k]![0]);
  }

  /** The container that crane nine lifts, with its slings. */
  private hanging(b: Box, mats: Partial<Record<Skin, [THREE.Material, number]>>) { const m = new THREE.Group(), { x, y, z, w, h, d } = b; this.mesh(boxGeo({ x, y: y + 0.06, z, w: w - 0.1, h: h - 0.12, d: d - 0.1 }, 2.2, b.tint), mats.container![0], true, m); const f: THREE.BufferGeometry[] = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.push(bar(x + sx * (w / 2 - 0.07), y, z + sz * (d / 2 - 0.07), 0.14, h, 0.14, 0x8a6424), strut([x + sx * (w / 2 - 0.1), y + h, z + sz * (d / 2 - 0.1)], [x, y + h + 3, z], 0.022, 0x33363a)); f.push(strut([x, y + h + 3, z], [x, y + h + 16, z], 0.03, 0x33363a)); this.mesh(f, mats.rust![0], true, m); this.home.add(m); this.doors.set(b.id!, m); }
  /** Mara's boat, pulled up on the sand where the mission starts. */
  private landing() { const o = this.mesh(rowboat(), surface('weathered_brown_planks', { color: 0xffffff, metalness: 0, side: THREE.DoubleSide })); o.position.set(-0.4, 0.03, 59.3); o.rotation.set(0.05, 0.5, 0.13); }
  /** Boats at the quay. They ride the swell. */
  private afloat: { o: THREE.Object3D; y: number; turn: number; k: number }[] = [];
  private moored() { const m = surface('weathered_brown_planks', { color: 0xffffff, metalness: 0, side: THREE.DoubleSide }); MOORED.forEach(([kind, x, z, turn, colour]) => { const o = this.mesh(kind === 'trawler' ? trawler(colour) : rowboat(colour), m), y = FLOAT - (kind === 'trawler' ? 0.62 : 0.14); o.position.set(x, y, z); o.rotation.y = turn; this.afloat.push({ o, y, turn, k: kind === 'trawler' ? 0.5 : 1 }); }); }
  private props(models: GLTF[], boxes: Box[]) {
    (['crate', 'milcrate', 'oldcrate', 'barrel', 'barrier', 'car', 'bench', 'utility', 'radio'] as Skin[]).forEach((skin, n) => {
      for (const zone of [0, 1, 2]) { const list = boxes.filter((b) => b.skin === skin && (b.z > 9.3 ? 0 : b.z > -6 || b.z < -142 ? 1 : 2) === zone); if (!list.length) continue; const root = models[n].scene; root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(root, true), size = bb.getSize(new THREE.Vector3()), mid = bb.getCenter(new THREE.Vector3());
      root.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const im = new THREE.InstancedMesh(o.geometry, o.material, list.length), m = new THREE.Matrix4(), q = new THREE.Matrix4();
        list.forEach((b, i) => { const flip = (size.x > size.z) !== (b.w > b.d) && Math.abs(b.w - b.d) > 0.1, w = flip ? b.d : b.w, d = flip ? b.w : b.d; m.makeTranslation(b.x, b.y, b.z).multiply(q.makeRotationY((flip ? Math.PI / 2 : 0) + (skin === 'barrel' ? i * 1.3 : skin === 'crate' ? Math.floor(i * 1.7) * Math.PI / 2 : i % 2 * Math.PI))).multiply(q.makeScale(w / size.x, b.h / size.y, d / size.z)).multiply(q.makeTranslation(-mid.x, -bb.min.y, -mid.z)).multiply(o.matrixWorld); im.setMatrixAt(i, m); });
        im.castShadow = this.home === this.scene; im.receiveShadow = true; im.computeBoundingSphere(); this.home.add(im); }); }
    });
  }
  /** The island beyond the walls: ground, rocks along the water, shrubs and dry grass. */
  private async coast(load: Load) {
    const rnd = dice(11), ground = terrain(); ground.receiveShadow = true; ground.renderOrder = 5; /* after the walls: what they hide costs nothing */ this.home.add(ground); const [a, b, c, s1, s2, ...faces] = await Promise.all(['namaqualand_boulder_03', 'namaqualand_boulder_05', 'rock_07', 'shrub_03', 'shrub_02', 'rock_face_01', 'rock_face_02', 'namaqualand_cliff_02'].map(load)), shore = rocks(rnd), crag = outcrops(dice(29));
    [a, b, c].forEach((m, i) => { const all = shore[i]; if (all.length) this.home.add(scatter(m, all, 0x9a918c)); });
    faces.forEach((m, i) => { if (crag[i].length) this.home.add(scatter(m, crag[i], NIGHT ? 0x5d6470 : 0xa79c92)); });
    this.home.traverse((o) => { if (o instanceof THREE.InstancedMesh && !o.renderOrder) o.renderOrder = 4; });
    const bush: Parameters<typeof scatter>[1][] = [[], []], tufts: { x: number; y: number; z: number; size: number }[] = []; for (let n = 0; n < 40000 && tufts.length < 7000; n++) { const near = n % 3 > 0, x = MISSION === 3 ? -34 + rnd() * 90 : NIGHT ? -20 + rnd() * 140 : near ? FLAT.x1 + rnd() * 70 : -46 + rnd() * 230, z = MISSION === 4 ? -196 - rnd() * 150 : NIGHT ? -78 - rnd() * 145 : near ? -90 + rnd() * 160 : -80 - rnd() * 90, d = inland(x, z), h = land(x, z); if (d < 5 || h < 0.35 || levelled(x, z, 0.6) || Math.abs(land(x + 1.5, z) - h) + Math.abs(land(x, z + 1.5) - h) > 1.3 || rough(x / 7, z / 7) < 0.42) continue; if (rnd() < 0.045) bush[n % 2].push({ x, y: h - 0.1, z, size: 0.7 + rnd() * 1.5, turn: rnd() * 6 } as never); else tufts.push({ x, y: h, z, size: 0.35 + rnd() * 0.5 }); }
    this.home.add(scatter(s1, bush[0], NIGHT ? 0x3a4148 : 0x8f8a63), scatter(s2, bush[1], NIGHT ? 0x3a4148 : 0x8a8a68), grass(tufts, this.time));
  }
  private salt() {
    const m = patch(new THREE.MeshStandardMaterial({ color: 0xd8cfd2, roughness: 0.92, map: this.salt2.c, normalMap: this.salt2.n, normalScale: new THREE.Vector2(1.3, 1.3) }), detail(4.7, 0.9), { key: 'heap', run: (sh) => { sh.vertexShader = swap(swap(sh.vertexShader, 'common', 'varying float vUp;'), 'begin_vertex', 'vUp = position.y;'); sh.fragmentShader = swap(swap(sh.fragmentShader, 'common', 'varying float vUp;'), 'map_fragment', 'diffuseColor.rgb *= mix(.58, 1., smoothstep(0., .5, vUp));'); } });
    for (const [a, b] of [[-99, -11], [-11, 9], [9, 99]]) this.mesh(island.mounds.filter((q) => q.x > a && q.x <= b).map(({ x, z, r, h }, k) => { const g = new THREE.CylinderGeometry(0.14, 1, 1, 36, 12, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), lump = 1 + 0.07 * Math.sin(a * 3 + k * 2) + 0.05 * Math.sin(a * 7 + v * 9 + k), rad = r * (1 - v ** 0.92 * 0.88) * lump; p.setXYZ(i, x + Math.cos(a) * rad, h * (v > 0.99 ? 0.985 : v), z + Math.sin(a) * rad); } const cap = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(r * 0.14, h * 0.05, r * 0.14).translate(x, h * 0.97, z); g.computeVertexNormals(); const all = mergeGeometries([g, cap])!, q = all.attributes.position, uv = all.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / 1.7, -q.getZ(i) / 1.7); return all; }), m);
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
    this.harbour.position.set(-23, 10.7, -28); const s = this.sprite(0xfff0c8, 7); this.harbour.add(s); for (const r of [0, Math.PI]) { const b = this.beam(60, 3.4, 0xffe6b4, 0.34); b.rotation.y = r; this.harbour.add(b); } this.home.add(this.harbour); this.beams.push(this.harbour);
  }
  private sprite(colour: number, size: number) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot ??= glowTexture(), color: new THREE.Color(colour).multiplyScalar(2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(size); return s; }
  private dot?: THREE.Texture;
  private far() { // where the next missions happen: the island, the radio mast and Keeper's lighthouse
    const rock = new THREE.MeshStandardMaterial({ color: 0x3a3640, roughness: 1 }), hill = (x: number, z: number, r: number, h: number, k: number) => { const g = new THREE.ConeGeometry(1, 1, 40, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), v = p.getY(i) + 0.5, l = 1 + 0.16 * Math.sin(a * 3 + k) + 0.09 * Math.sin(a * 8 + k * 2 + v * 7), q = Math.hypot(p.getX(i), p.getZ(i)); p.setXYZ(i, x + Math.cos(a) * q * r * l, (1 - (1 - v) ** 1.6) * h * l - 0.5, z + Math.sin(a) * q * r * l * 0.6); } g.computeVertexNormals(); return g; };
    this.mesh([hill(-118, -205, 34, 13, 7)], rock, false);
    const g: THREE.BufferGeometry[] = [], cyl = (r1: number, r0: number, h: number, y: number) => g.push(new THREE.CylinderGeometry(r1, r0, h, 24).translate(-118, y + h / 2, -205)); cyl(3.1, 4.6, 30, 11); cyl(4.3, 4.3, 0.7, 41); cyl(2.2, 2.2, 4.4, 41.7); cyl(0.3, 2.9, 2.6, 46.1); this.mesh(g, new THREE.MeshStandardMaterial({ color: 0xb8aeb0, roughness: 0.8 }), false);
    const keeper = new THREE.Group(); keeper.position.set(-118, 44, -205); keeper.add(this.sprite(0xffe2a8, 46)); for (const r of [0, Math.PI]) { const b = this.beam(260, 15, 0xffdca0, 0.3); b.rotation.y = r; keeper.add(b); } this.home.add(keeper); this.beams.push(keeper);
    if (MISSION !== 2) { this.mesh(this.lattice(FAR_MAST.x, HILL + 3.4, FAR_MAST.z, 5, 1.2, 44, 10), rock, false); const red = this.sprite(0xff3a22, 9); red.position.set(FAR_MAST.x, HILL + 48, FAR_MAST.z); if (!NIGHT) { this.scene.add(red); this.glows.push({ s: red, i: -1 }); } }
  }
  /** The lamps of the salt works and the village, seen from above. */
  private cold = new THREE.MeshBasicMaterial({ color: 0x23262b });
  /** The ferry that should not exist: a row of lights far out, once it has answered. */
  ferry = new THREE.Group();
  private distant() {
    for (const [x, y, c, size] of [[-20, 9, 0xffd9a0, 9], [-10, 10, 0xffd9a0, 10], [0, 10, 0xffe6bd, 11], [10, 10, 0xffd9a0, 10], [19, 9, 0xffd9a0, 8], [2, 24, 0xffffff, 9], [-27, 7, 0x59ff9a, 6]]) { const l = this.sprite(c, size); l.position.set(x, y, 0); this.ferry.add(l); } this.ferry.position.set(-70, 0, 400); this.ferry.visible = false; this.home.add(this.ferry);
    for (const l of island.lamps) { const s = this.sprite(l.color, 3.4); s.position.set(l.x, l.y, l.z); this.home.add(s); } }
  /** The radio hill: ground, mast, dishes and the light that has to go. */
  private station() {
    if (MISSION === 3) { this.quays(); return; } if (MISSION === 4) { this.powerhouse(); return; }
    const flat = (x: number, z: number, w: number, d: number, y: number) => { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, p.getX(i) / 5, p.getZ(i) / 5); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); return g; };
    this.mesh([flat(46, -107.6, 78, 20.8, 0.002), flat(46, -130, 78, 24, 1.802), flat(46, -168.6, 78, 53.2, 3.602)], this.patchy(surface('gravel_floor_02', { color: 0x8f8886, metalness: 0, roughness: 1, normalScale: new THREE.Vector2(0.6, 0.6) })), false);
    const floor = patch(surface('concrete_floor_worn_001', { color: 0x9c9a9b }), wet(0.35)); this.mesh([flat(18, -132.7, 10.6, 11.2, 1.815), flat(34.5, -158.1, 13.6, 12.8, 3.615)], floor, false); this.mesh(flat(63, -133, 13.8, 11, 1.815), surface('plank_flooring_02', { color: 0x77706c, metalness: 0 }), false);
    const steel = surface('rusty_metal_02', { color: 0x9aa0a6 }); this.mesh(this.lattice(MAST.x, 4.3, MAST.z, 3.6, 1.1, 44, 12), steel); const red = this.sprite(0xff3a22, 7); red.position.set(MAST.x, 48.6, MAST.z); this.scene.add(red); this.glows.push({ s: red, i: -1 }); const low = this.sprite(0xff3a22, 3.2); low.position.set(MAST.x - 1.6, 12.4, MAST.z + 2.6); this.scene.add(low); this.glows.push({ s: low, i: -1 });
  }
  /** The power station: floors, pylons, and what changes when the breaker falls: clouds over the moon, and her lamp. */
  private powerhouse() {
    const flat = (x: number, z: number, w: number, d: number, y: number, s = 5) => { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); return tint(g, 0xffffff); };
    this.mesh(flat(33, -264, 79, 85, 0.002), this.patchy(surface('gravel_floor_02', { color: 0x85807f, metalness: 0, roughness: 1, normalScale: new THREE.Vector2(0.6, 0.6) })), false); this.mesh([flat(10, -237, 7, 30, 0.007), flat(38.6, -266, 7, 74, 0.008), flat(55, -270, 27, 7, 0.007), flat(57.6, -242.4, 28, 4.4, 0.007)], patch(surface('asphalt_02', { color: 0x8b888c }), wet(0.5)), false);
    this.mesh([flat(19, -268, 30, 32, 0.014, 3), flat(19, -290, 30, 12, 0.014, 3), flat(18.5, -233, 9, 8, 0.014, 3)], patch(surface('concrete_floor_worn_001', { color: 0x9a9899 }), wet(0.3)), false); this.mesh([flat(57, -252.5, 27, 20, 0.01, 2.4)], surface('gravel_floor_02', { color: 0xbdb6b0, metalness: 0, roughness: 1 }), false);
    const steel = surface('rusty_metal_02', { color: 0x9aa0a6 }), at: [number, number, number][] = [[80, -252, -1], [112, -214, 0], [150, -180, 0]], heads = at.map(([x, z, h]) => { const y = (h < 0 ? 0 : land(x, z) - look.up) - 0.5; this.mesh(this.lattice(x, y, z, 4.4, 0.9, 24, 8), steel); this.mesh([bar(x, y + 17.5, z, 0.3, 0.3, 9), bar(x, y + 21, z, 0.3, 0.3, 6.4)], steel); return new THREE.Vector3(x, y, z); });
    const wires: THREE.BufferGeometry[] = [], from = new THREE.Vector3(69, -12, -249); for (const [a, b] of [[from, heads[0]], [heads[0], heads[1]], [heads[1], heads[2]]]) for (const [dz, dy] of [[-4.2, 17.2], [4.2, 17.2], [-3, 20.7], [3, 20.7]]) { const c = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((t) => new THREE.Vector3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + dy - Math.sin(Math.PI * t) * a.distanceTo(b) * 0.05, a.z + (b.z - a.z) * t + dz))); wires.push(tint(new THREE.TubeGeometry(c, 16, 0.02, 4), 0x222428)); } this.mesh(wires, steel, false);
    for (const [x, z] of [[42, -296], [52, -300]]) { const red = this.sprite(0xff3a22, 3); red.position.set(x, 27.6, z); this.scene.add(red); this.glows.push({ s: red, i: -3 }); }
    this.beam1 = new THREE.SpotLight(0xe9f0ff, 0, 26, 0.42, 0.7, 1.5); this.scene.add(this.beam1, this.beam1.target); this.found = new THREE.Group(); this.found.position.set(LAMP.x, LAMP.y, LAMP.z); this.found.add(this.sprite(0xfff0c8, 0.5)); this.scene.add(this.found);
  }
  private beam1?: THREE.SpotLight; /** the lamp on its shelf, until she takes it */ found?: THREE.Group; /** is her own lamp on? */ torch = false; private gloom = 0;
  /** Her lamp follows the eyes a little late, as a hand does. */
  private night(dt: number, eye: THREE.Vector3, ahead: THREE.Vector3) { const l = this.beam1; if (!l) return; const dark = this.powered ? 0 : 1; this.gloom += (dark - this.gloom) * (1 - Math.exp(-dt * 0.9)); this.sun.intensity = 1.35 * (1 - 0.8 * this.gloom); this.scene.backgroundIntensity = 0.42 * (1 - 0.66 * this.gloom); this.scene.environmentIntensity = 0.34 * (1 - 0.62 * this.gloom); l.intensity += ((this.torch ? 75 : 0) - l.intensity) * Math.min(1, dt * 18); l.position.copy(eye).addScaledVector(ahead, 0.15); l.position.y -= 0.22; l.target.position.lerp(eye.clone().addScaledVector(ahead, 12), Math.min(1, dt * 14)); if (this.found) this.found.visible = !this.taken; }
  taken = false;
  /** The port: its floor, its freighter and the numbers on the cranes. */
  private quays() {
    const flat = (x: number, z: number, w: number, d: number, y: number, s = 5) => { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); return tint(g, 0xffffff); };
    this.mesh(flat(-50, -146, 72.6, 92.6, 0.002, 4), patch(surface('concrete_floor_worn_001', { color: 0x8d8b8c }), wet(0.62)), false); this.mesh([flat(-54, -112.6, 60, 5.4, 0.008), flat(-49, -134, 6, 38, 0.007), flat(-68.6, -156, 5, 24, 0.007)], patch(surface('asphalt_02', { color: 0x8b888c }), wet(0.55)), false);
    const paint = new THREE.MeshStandardMaterial({ color: 0xb9a35a, roughness: 0.9, transparent: true, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }), lines: THREE.BufferGeometry[] = []; for (let z = -188; z < -104; z += 4) lines.push(flat(-83.4, z, 0.16, 2.6, 0.012)); for (let x = -82; x < -26; x += 5) lines.push(flat(x, -115.6, 3, 0.14, 0.012), flat(x, -109.6, 3, 0.14, 0.012)); this.mesh(lines, paint, false);
    this.mesh([flat(-24, -114, 7.8, 7.8, 0.015, 2)], surface('plank_flooring_02', { color: 0x77706c, metalness: 0 }), false); this.mesh([flat(-44, -147.5, 11.8, 10.8, 0.015, 2)], surface('plank_flooring_02', { color: 0x8a7f78, metalness: 0 }), false);
    const ship = freighter(patch(surface('rusty_metal_02', { color: 0x7d4038 }), wet(0.2)), surface('worn_corrugated_iron', { color: 0xb9bcc0, metalness: 0.1 }), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.3, 0.6) }), new THREE.MeshStandardMaterial({ color: 0x14181d, roughness: 0.1 })); ship.rotation.y = -Math.PI / 2; ship.position.set(PORT.x0 - 7.6, SEA, -150); this.scene.add(ship);
    for (const [t, side] of [['HALDEN GREY II', 1]] as const) { const o = sign(t, 14, 1.5); o.position.set(12, 3.2, side * 6.24); ship.add(o); } for (const c of cranes) for (const [dx, turn] of [[-1.17, Math.PI / 2], [-4.03, -Math.PI / 2]]) { const o = sign(String(c.n), 1.9, 2.1, '#1b1c1e'); o.position.set(c.x + dx, 9.4, c.z); o.rotation.y = turn; this.scene.add(o); }
    for (const c of cranes) { const o = sign(String(c.n), 2, 2.2, '#1b1c1e'); o.position.set(c.x - 2.6, 9.4, c.z + 1.53); this.scene.add(o); const red = this.sprite(0xff3a22, 2.4); red.position.set(c.x, 18.6, c.z); this.scene.add(red); this.glows.push({ s: red, i: -2 }); }
  }
  /** Dishes on their stands, guy wires and cables. */
  private extras(put: (k: Skin, ...g: THREE.BufferGeometry[]) => void) {
    if (MISSION === 3) { port({ put, bar }); return; } if (MISSION === 4) { station4({ put, bar }, boxes); return; }
    boxes.filter((b) => b.skin === 'dish').forEach((b, i) => { const shell = new THREE.SphereGeometry(3.1, 26, 9, 0, Math.PI * 2, 0, 0.62), back = shell.clone(); back.scale(1, 1, 1); const ix = back.index!.array as Uint16Array; for (let k = 0; k < ix.length; k += 3) [ix[k], ix[k + 1]] = [ix[k + 1], ix[k]]; back.computeVertexNormals(); for (const g of [shell, back]) put('concrete', tint(g.translate(0, -3.1, 0).rotateX(Math.PI).rotateX(0.75).rotateY(i * 1.9 + 0.6).translate(b.x, b.y + 2.2, b.z), 0xe4e6ea)); put('rust', tint(new THREE.CylinderGeometry(0.16, 0.3, 2.3, 10).translate(b.x, b.y + 1.15, b.z), 0x8d9398), bar(b.x, b.y, b.z, 1.5, 0.35, 1.5, 0x9a9a9a)); });
    for (const [dx, dz] of [[17, 14], [-19, 13], [16, -17], [-18, -18]]) for (const h of [22, 40]) { const a = new THREE.Vector3(MAST.x, 4.3 + h, MAST.z), b = new THREE.Vector3(MAST.x + dx, 3.7, MAST.z + dz), l = a.distanceTo(b); put('rust', tint(new THREE.CylinderGeometry(0.025, 0.025, l, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), 0x55595e)); if (h === 22) put('concrete', bar(b.x, 3.6, b.z, 0.8, 0.5, 0.8)); }
  }
  private lamps() { const bulbs: THREE.BufferGeometry[] = [], cold: THREE.BufferGeometry[] = [], caps: THREE.BufferGeometry[] = []; lamps.forEach((l, i) => { (l.group === 'power' ? cold : bulbs).push(new THREE.SphereGeometry(0.08, 10, 8).translate(l.x, l.y + 0.12, l.z)); if (!this.hung.includes(l)) caps.push(new THREE.ConeGeometry(0.26, 0.2, 16, 1, true).translate(l.x, l.y + 0.26, l.z)); const s = this.sprite(l.color, 1.5); s.position.set(l.x, l.y + 0.08, l.z); this.scene.add(s); this.glows.push({ s, i }); }); this.mesh(bulbs, new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), false); if (cold.length) this.mesh(cold, this.cold, false); this.mesh(caps, new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide }), false); }

  setDoor(id: string, k: number) { const d = this.doors.get(id); if (!d) return; if (id === 'gate') d.position.y = k * 3.1; else if (id === 'stack') { d.position.y = 9.5 * k * k * (3 - 2 * k); d.rotation.y = 0; } else { d.position.x = k * 1.75; } }
  /** Returns true when the shadow map has to be drawn again. */
  update(dt: number, eye: THREE.Vector3, tick: number, ahead = new THREE.Vector3(0, 0, -1)) {
    this.night(dt, eye, ahead);
    this.time.value += dt; this.panes.update(dt); this.inside.update(eye); const t = this.time.value; if (NIGHT) { this.ferry.position.x = -70 + t * 0.25 % 60; this.cold.color.setHex(this.powered ? 0xfff1d6 : 0x23262b); } this.sea.update(t); for (const [i, b] of this.afloat.entries()) { b.o.position.y = b.y + Math.sin(t * 0.8 + i * 1.7) * 0.07 * b.k; b.o.rotation.set(Math.sin(t * 0.66 + i) * 0.018 * b.k, b.turn + Math.sin(t * 0.2 + i * 2) * 0.02, Math.sin(t * 0.92 + i * 2.1) * 0.045 * b.k); }
    this.fade += ((this.lightOn ? 1 : 0) - this.fade) * (1 - Math.exp(-dt * 3)); this.harbour.visible = this.fade > 0.01 && !NIGHT; this.harbour.children.forEach((c) => { const m = (c as THREE.Mesh).material as THREE.ShaderMaterial & THREE.SpriteMaterial; if (m.uniforms) m.uniforms.a.value = 0.34 * this.fade; else m.opacity = this.fade; }); this.panelLamp.color.setHex((NIGHT ? !this.powered : this.lightOn) ? 0xff3b1f : 0x58ff7a);
    this.beams[0].rotation.y = t * 0.9; this.beams[1].rotation.y = -t * 0.45; for (const g of this.glows) if (g.i >= 0) g.s.visible = this.powered || lamps[g.i].group !== 'power'; else if (g.i === -3) g.s.visible = this.powered; else if (g.i === -2) g.s.material.opacity = Math.sin(t * 2.2 + g.s.position.z) > 0.2 ? 1 : 0.1; else if (NIGHT) { g.s.visible = this.lightOn; g.s.material.opacity = 0.55 + 0.45 * Math.sin(t * 2.2); } else g.s.material.opacity = Math.sin(t * 2.2) > 0.2 ? 1 : 0.08;
    // only the nearest lamps really light the scene
    const near = lamps.map((l, i) => ({ l, i, d: Math.hypot(l.x - eye.x, l.z - eye.z) - l.range * 0.4 })).sort((a, b) => a.d - b.d);
    if (this.main !== near[0].i) { const old = near.findIndex((n) => n.i === this.main); if (old > 0 && near[0].d > near[old].d - 1.5) near.unshift(...near.splice(old, 1)); else { this.main = near[0].i; this.lights[0].shadow.needsUpdate = true; } } // do not flicker between two lamps
    this.lights.forEach((p, k) => { const { l, i, d } = near[k]; p.position.set(l.x, l.y - 0.1, l.z); p.color.setHex(l.color); p.distance = l.range; const seen = d < 0 || k === 0 || sees(eye.x, eye.y, eye.z, l.x, l.y - 0.15, l.z) ? 1 : 0; this.reach[k] += (seen - this.reach[k]) * (1 - Math.exp(-dt * 7)); p.intensity = this.reach[k] * l.power * Math.min(1, Math.max(0, (38 - d) / 8)) * (l.group === 'power' && !this.powered ? 0 : 1) * (!NIGHT && i === FLICKER && !this.lightOn ? 0.55 + 0.45 * Math.sin(t * 23) * Math.sin(t * 7.1) : 1); });
    if (tick % 2 === 0) { const q = 60 / 2048 * 8, x = Math.round(eye.x / q) * q, z = Math.round(eye.z / q) * q; this.sun.target.position.set(x, 0, z); this.sun.position.copy(SUN).multiplyScalar(62).add(this.sun.target.position); this.sun.shadow.needsUpdate = true; } else if (tick % 6 === 1 || tick < 8) this.lights[0].shadow.needsUpdate = near[0].d < 12 || tick < 8;
    return true;
  }
}
