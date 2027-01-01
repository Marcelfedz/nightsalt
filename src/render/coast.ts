/** Everything that is not played on but has to be believed: the land around, rocks, dry grass, and a sea that knows where the bottom is. */
import { MISSION } from '../sim/map.ts';
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { FLAT, inland, land, levelled, PORT, POWER, rough, SHELF, SEA } from '../sim/land.ts';
import { NOISE, patch, swap } from './patch.ts';
const tex = new THREE.TextureLoader(), get = (n: string, colour = false) => { const t = tex.load(`assets/tex/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; };
/** Repeats exactly, so the coast is the same every time. */
export function dice(seed: number) { return () => { let t = (seed += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** The island: fine near the player, coarse far away. Sand by the water, dry grass above, rock where it is steep. */
export function terrain() {
  const NX = 250, NZ = 300, warp = (u: number, near: number, far: number) => Math.sign(u) * (near * Math.abs(u) + far * Math.abs(u) ** 3.2), pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = 8 + warp(i / NX * 2 - 1, 130, 190), z = -6 + warp(j / NZ * 2 - 1, 130, 300); pos.push(x, land(x, z), z); uv.push(x / 5, z / 5); }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1, mx = (pos[a * 3] + pos[d * 3]) / 2, mz = (pos[a * 3 + 2] + pos[d * 3 + 2]) / 2; if (mx > FLAT.x0 + 3 && mx < FLAT.x1 - 3 && mz > FLAT.z0 + 3 && mz < FLAT.z1 - 3) continue; if ([PORT, SHELF, POWER].some((f) => mx > f.x0 + 4 && mx < f.x1 - 4 && mz > f.z0 + 4 && mz < f.z1 - 4)) continue; /* never under a floor */ idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const sand = { c: get('damp_sand_c', true), n: get('damp_sand_n') }, rock = { c: get('cliff_side_c', true), n: get('cliff_side_n') }, scree = get('rocks_ground_01_c', true), m = new THREE.MeshStandardMaterial({ color: MISSION === 2 ? 0x66728a : 0xffffff, map: get('withered_grass_c', true), normalMap: get('withered_grass_n'), roughness: 0.95, metalness: 0 });
  patch(m, { key: 'terrain', run: (s) => { Object.assign(s.uniforms, { sandC: { value: sand.c }, sandN: { value: sand.n }, rockC: { value: rock.c }, rockN: { value: rock.n }, screeC: { value: scree } });
    s.vertexShader = swap(swap(s.vertexShader, 'common', 'varying vec3 vW; varying vec3 vUp;'), 'begin_vertex', 'vW = position; vUp = normal;');
    s.fragmentShader = swap(swap(swap(swap(s.fragmentShader, 'common', `varying vec3 vW; varying vec3 vUp; uniform sampler2D sandC, sandN, rockC, rockN, screeC; ${NOISE}\nfloat kSand, kRock, kWet, kScree; vec2 side(float s) { vec3 n = abs(normalize(vUp)); return (n.x > n.z ? vec2(vW.z, vW.y) : vec2(vW.x, vW.y)) * s; }`),
      'map_fragment', `{ float n = fbm(vW.xz * .16), n2 = fbm(vW.xz * .9); kSand = 1. - smoothstep(.12, .75, vW.y + (n - .5) * 1.4); float slope = 1. - normalize(vUp).y + (n2 - .5) * .2; kRock = smoothstep(.17, .3, slope) * smoothstep(-.3, .3, vW.y); kScree = smoothstep(.09, .16, slope + (n - .5) * .12) * (1. - kRock) * smoothstep(1.5, 4., vW.y); kWet = 1. - smoothstep(${SEA.toFixed(2)}, ${(SEA + 0.3).toFixed(2)}, vW.y + (n2 - .5) * .12);
        float dry = smoothstep(.36, .62, fbm(vW.xz * .045 + 3.)); vec3 grass = texture2D(map, vMapUv).rgb * mix(vec3(.4, .46, .3), vec3(.86, .74, .55), dry) * (.4 + .8 * texture2D(map, vMapUv * .13).g) * (.7 + .5 * n), sand = texture2D(sandC, vW.xz * .25).rgb, rock = mix(texture2D(rockC, side(.085)).rgb, texture2D(rockC, side(.31) + .4).rgb, .42); rock = mix(vec3(dot(rock, vec3(.34))), rock, .38) * vec3(1.16, 1.08, 1.) * (.62 + .75 * fbm(vW.xz * .06)); vec3 loose = texture2D(screeC, vW.xz * .3).rgb * vec3(.82, .78, .74); rock = mix(rock, grass * .8, smoothstep(.55, .7, n) * .35);
        diffuseColor.rgb *= mix(mix(mix(grass, loose, kScree * .85), rock, kRock), sand, kSand * (1. - kRock)) * mix(1., .5, kWet); }`, 'instead'),
      'roughnessmap_fragment', 'float roughnessFactor = mix(roughness, .16, kWet);', 'instead'),
      'normal_fragment_maps', '{ vec3 a = texture2D(sandN, vW.xz * .25).xyz * 2. - 1., b = texture2D(rockN, side(.085)).xyz * 2. - 1., f = texture2D(rockN, side(.31) + .4).xyz * 2. - 1.; vec2 e = mix(vec2(0.), a.xy, kSand) + (b.xy * 1.9 + f.xy * 1.1) * kRock + f.yx * kScree * .7; normal = normalize(mix(normal, normalize(vNormal), max(kSand, kRock)) + tbn[0] * e.x + tbn[1] * e.y); }');
  } }); return new THREE.Mesh(g, m);
}

/** The sea reads the depth under it: clear and pale over the sand, dark outside, with foam that comes and goes along every shore. */
export class Sea {
  mesh: THREE.Mesh; private time = { value: 0 };
  constructor(waves: THREE.Texture) {
    const N = 384, R = { x: -170, z: -150, w: 400, d: 400 }, data = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = R.x + (i + 0.5) / N * R.w, z = R.z + (j + 0.5) / N * R.d, quay = x > FLAT.x0 && x < FLAT.x1 && z > FLAT.z0 && z < FLAT.z1 ? 1 : land(x, z) - SEA; data[j * N + i] = Math.max(0, Math.min(255, 128 + quay * 26)); }
    const depth = new THREE.DataTexture(data, N, N, THREE.RedFormat); depth.minFilter = depth.magFilter = THREE.LinearFilter; depth.needsUpdate = true;
    const g = new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2), m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.13, metalness: 0, normalMap: waves, normalScale: new THREE.Vector2(0.42, 0.42), envMapIntensity: MISSION === 2 ? 0.7 : 1.35, transparent: true });
    patch(m, { key: 'sea', run: (s) => { Object.assign(s.uniforms, { bed: { value: depth }, clock: this.time });
      s.vertexShader = swap(swap(s.vertexShader, 'common', 'varying vec3 vW;'), 'begin_vertex', 'vW = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = swap(swap(swap(swap(s.fragmentShader, 'common', `varying vec3 vW; uniform sampler2D bed; uniform float clock; ${NOISE}\nfloat foam;`),
        'map_fragment', `{ vec2 q = (vW.xz - vec2(${R.x}., ${R.z}.)) / vec2(${R.w}., ${R.d}.); float inside = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.), deep = mix(7., (128. / 255. - texture2D(bed, q).r) * 255. / 26., inside), n = fbm(vW.xz * .7 + vec2(clock * .06, 0.)), n2 = fbm(vW.xz * 3.1 - vec2(0., clock * .11));
          float swell = sin(clock * .55 + fbm(vW.xz * .07) * 9.) * .5 + .5, line = deep - .1 - swell * .22, wash = smoothstep(.34, .0, abs(line - .05)) , set = smoothstep(.12, 0., abs(fract(deep * .55 - clock * .1 + n * .35) - .5)) * smoothstep(2.6, .4, deep); foam = clamp((wash * 1.25 + set * .55) * smoothstep(.36, .62, n2 + wash * .22), 0., 1.) * inside;
          vec3 c = mix(vec3(.12, .2, .21), vec3(.022, .045, .066), smoothstep(.2, 3.5, deep)); diffuseColor.rgb = mix(c, vec3(.86, .84, .86), foam); diffuseColor.a = max(foam * .92, mix(.32, .97, smoothstep(0., 2.2, deep))) * smoothstep(-.06, .05, deep + swell * .1); }`, 'instead'),
        'roughnessmap_fragment', 'float roughnessFactor = mix(roughness, .8, foam);', 'instead'),
        'normal_fragment_maps', '{ vec2 a = texture2D(normalMap, vW.xz * .045 + vec2(clock * .006, clock * .009)).xy + texture2D(normalMap, vW.zx * .11 - vec2(clock * .011, 0.)).xy - 1.; float far = smoothstep(260., 20., length(vViewPosition)); normal = normalize(normalize(vNormal) + (viewMatrix * vec4(a.x, 0., a.y, 0.)).xyz * mix(.18, .62, far)); }', 'instead');
    } }); this.mesh = new THREE.Mesh(g, m); this.mesh.scale.set(2600, 1, 2600); this.mesh.position.y = SEA; this.mesh.renderOrder = -1; this.mesh.receiveShadow = true;
  }
  update(t: number) { this.time.value = t; }
}

/** Copies of a model scattered by a list of places. Sinks each one a little and sizes it in metres. */
export function scatter(model: GLTF, places: { x: number; y: number; z: number; size: number; turn: number; lean?: number; squash?: number }[], colour?: number, casts = false) {
  const root = model.scene, out = new THREE.Group(); root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(root, true), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), big = Math.max(s.x, s.y, s.z), m = new THREE.Matrix4(), q = new THREE.Matrix4(), e = new THREE.Euler();
  root.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const mat = o.material as THREE.MeshStandardMaterial; if (colour) mat.color.setHex(colour); const im = new THREE.InstancedMesh(o.geometry, mat, places.length); places.forEach((p, i) => { const k = p.size / big; m.makeTranslation(p.x, p.y, p.z).multiply(q.makeRotationFromEuler(e.set(p.lean ?? 0, p.turn, (p.lean ?? 0) * 0.6))).multiply(q.makeScale(k, k * (p.squash ?? 1), k)).multiply(q.makeTranslation(-c.x, -bb.min.y, -c.z)).multiply(o.matrixWorld); im.setMatrixAt(i, m); }); im.castShadow = casts; im.receiveShadow = true; im.computeBoundingSphere(); out.add(im); }); return out;
}
/** Rocks where the land meets the water, thicker on the open west side. */
export function rocks(rnd: () => number) { const out: Parameters<typeof scatter>[1][] = [[], [], []]; for (let n = 0; n < 5200; n++) { const x = -150 + rnd() * 330, z = -200 + rnd() * 330, d = inland(x, z); if (d < -7 || d > 9 || (x > -34 && x < 26 && z > 55) || levelled(x, z, 0.6)) continue; const crowd = rough(x / 11, z / 11); if (crowd < 0.47 || rnd() > 0.3) continue; const size = 0.5 + rnd() ** 3 * 4.6; out[size > 1.6 ? Math.floor(rnd() * 2) : 2].push({ x, y: land(x, z) - size * 0.22, z, size, turn: rnd() * 6.3, lean: (rnd() - 0.5) * 0.7, squash: 0.75 + rnd() * 0.4 }); } return out; }
/** Outcrops: pieces of real cliff set into the steep places, facing downhill. */
export function outcrops(rnd: () => number) {
  const out: Parameters<typeof scatter>[1][] = [[], [], []]; for (let n = 0; n < 9000 && out[0].length + out[1].length + out[2].length < 150; n++) { const x = -110 + rnd() * 320, z = -350 + rnd() * 420, h = land(x, z); if (h < 3 || levelled(x, z, 4) || (Math.abs(x) < 16 && z > -112 && z < -66)) continue; const e = 3, gx = (land(x + e, z) - land(x - e, z)) / (2 * e), gz = (land(x, z + e) - land(x, z - e)) / (2 * e), steep = Math.hypot(gx, gz); if (steep < 0.5 || rnd() > steep * 0.7) continue; const size = 6 + rnd() * 9; if (land(x + gx / steep * size * 0.7, z + gz / steep * size * 0.7) < h + size * 0.3 || land(x + gx / steep * size * 1.2, z + gz / steep * size * 1.2) < h + size * 0.3) continue; /* only where the hill goes on above it */ if (out.some((l) => l.some((p) => Math.hypot(p.x - x, p.z - z) < (p.size + size) * 0.42))) continue; out[Math.floor(rnd() * 3)].push({ x, y: h - size * 0.42, z, size, turn: Math.atan2(-gx, -gz) + (rnd() - 0.5) * 0.5, lean: 0, squash: 0.8 + rnd() * 0.3 }); }
  return out;
}
/** Boulders tipped against the foot of the quay, half in the water. */
export function riprap(rnd: () => number, line: [number, number, number, number][]) { const out: Parameters<typeof scatter>[1][] = [[], [], []]; for (const [x0, z0, x1, z1] of line) { const len = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / len, nz = -(x1 - x0) / len; for (let n = 0; n < len * 3.4; n++) { const t = rnd(), o = rnd() ** 1.3 * 4.6, size = 0.9 + rnd() * 1.5; out[n % 3].push({ x: x0 + (x1 - x0) * t + nx * o, y: SEA - 0.55 + (1 - o / 4.6) * 0.75 - size * 0.25, z: z0 + (z1 - z0) * t + nz * o, size, turn: rnd() * 6.3, lean: (rnd() - 0.5) * 1.2 }); } } return out; }

/** Tufts of dry grass: crossed blades drawn once, thousands of times. They lean with the wind. */
export function grass(places: { x: number; y: number; z: number; size: number }[], clock: { value: number }) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!, rnd = dice(5); x.lineCap = 'round'; for (let i = 0; i < 95; i++) { const b = 20 + rnd() * 216, h = 80 + rnd() * 165, l = (rnd() - 0.5) * 110, v = rnd(); x.strokeStyle = `rgb(${120 + v * 85},${104 + v * 72},${62 + v * 48})`; x.lineWidth = 1.6 + rnd() * 2.4; x.beginPath(); x.moveTo(b, 256); x.quadraticCurveTo(b + l * 0.15, 256 - h * 0.6, b + l, 256 - h); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.BufferGeometry(), p: number[] = [], u: number[] = [], n: number[] = []; for (const a of [0, 1.05, 2.1]) { const cx = Math.cos(a) / 2, cz = Math.sin(a) / 2; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { p.push(cx * s, y, cz * s); u.push((s + 1) / 2, y); n.push(0, 1, 0); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  const m = patch(new THREE.MeshStandardMaterial({ map: t, color: MISSION === 1 ? 0xc4b896 : 0x5a6068, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1 }), { key: 'grass', run: (s) => { s.uniforms.clock = clock; s.vertexShader = swap(swap(s.vertexShader, 'common', 'uniform float clock;'), 'begin_vertex', 'vec3 root = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; transformed.x += position.y * position.y * (sin(clock * 1.7 + root.x * .4 + root.z * .3) * .09 + .06);'); s.fragmentShader = swap(s.fragmentShader, 'normal_fragment_begin', 'normal = normalize(vNormal);'); } });
  const im = new THREE.InstancedMesh(g, m, places.length), o = new THREE.Object3D(); places.forEach((q, i) => { o.position.set(q.x, q.y - 0.03, q.z); o.rotation.y = i * 1.7; o.scale.set(q.size * 1.5, q.size, q.size * 1.5); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.receiveShadow = true; im.computeBoundingSphere(); return im;
}
