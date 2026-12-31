/** Small additions to three's standard material that can be stacked on the same material. */
import * as THREE from 'three';
import { AO, AO_FILE } from '../sim/aogrid.ts';
type Shader = Parameters<THREE.Material['onBeforeCompile']>[0];
import { MISSION } from '../sim/map.ts';
export interface Patch { key: string; run: (s: Shader) => void }
export const swap = (code: string, chunk: string, extra: string, where: 'after' | 'before' | 'instead' = 'after') => { const c = `#include <${chunk}>`; if (!code.includes(c)) throw new Error(`no ${chunk} in the shader`); return code.replace(c, where === 'after' ? `${c}\n${extra}` : where === 'before' ? `${extra}\n${c}` : extra); };
export function patch<M extends THREE.Material>(m: M, ...add: Patch[]) {
  const list = (m.userData.patches ??= []) as Patch[]; list.push(...add); m.onBeforeCompile = (s) => { for (const p of list) p.run(s); }; m.customProgramCacheKey = () => list.map((p) => p.key).join('|'); m.needsUpdate = true; return m;
}
export const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);} float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*9.1)*.08;}`;
/** The same normal map again, much finer, where the camera is close: a wall at arm's length keeps its grain. */
export const detail = (times = 5.3, power = 0.75): Patch => ({ key: `detail${times},${power}`, run: (s) => { s.fragmentShader = swap(s.fragmentShader, 'normal_fragment_maps', `{ float near = smoothstep(7., 1., length(vViewPosition)); if (near > 0.) { vec2 g = (texture2D(normalMap, vNormalMapUv * ${times.toFixed(2)} + .37).xy * 2. - 1.) * normalScale * near * ${power.toFixed(2)}; normal = normalize(normal + tbn[0] * g.x + tbn[1] * g.y); } }`); } });
/** Years of weather on a wall: large lighter and darker patches, streaks that run down, and dirt along the foot. */
export const aged = (power = 1): Patch => ({ key: `aged${power}`, run: (s) => { s.fragmentShader = swap(swap(s.fragmentShader, 'common', `#ifndef AGED\n#define AGED\n${NOISE.replaceAll('h2(', 'ah(').replaceAll('vn(', 'av(').replaceAll('fbm(', 'afbm(')}\n#endif`), 'map_fragment', `{ mat3 aw = transpose(mat3(viewMatrix)); vec3 p = cameraPosition - aw * vViewPosition, up = aw * normalize(vNormal); float wall = 1. - smoothstep(.3, .7, abs(up.y)), a = (p.x + p.z); float wide = afbm(vec2(a * .23, p.y * .31) + up.xz * 5.), run = av(vec2(a * 5.2, p.y * .35 + 3.)) * av(vec2(a * 1.1, p.y * .12)); float k = mix(1., .72 + .56 * wide, ${power.toFixed(2)}); k *= 1. - wall * smoothstep(.34, .62, run) * .34 * ${power.toFixed(2)}; diffuseColor.rgb *= k; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.05, .97, .86), smoothstep(.5, .7, wide)); }`); } });
/** Cloth weave for skinned bodies that have no texture layout: projected from the resting pose along three axes. */
export const weave = (map: THREE.Texture, scale: number, bump: number): Patch => ({ key: `weave${scale},${bump}`, run: (s) => {
  s.uniforms.weaveMap = { value: map }; s.vertexShader = swap(swap(s.vertexShader, 'common', 'varying vec3 vRest; varying vec3 vRestN;'), 'begin_vertex', 'vRest = position; vRestN = normal;');
  s.fragmentShader = swap(swap(swap(s.fragmentShader, 'common', `varying vec3 vRest; varying vec3 vRestN; uniform sampler2D weaveMap;\nfloat weaveAt() { vec3 w = pow(abs(normalize(vRestN)), vec3(4.)); w /= w.x + w.y + w.z; vec3 p = vRest * ${scale.toFixed(3)}; return texture2D(weaveMap, p.yz).r * w.x + texture2D(weaveMap, p.xz).r * w.y + texture2D(weaveMap, p.xy).r * w.z; }\nfloat weaveH;`), 'map_fragment', 'weaveH = weaveAt(); diffuseColor.rgb *= .62 + .76 * weaveH;'), 'normal_fragment_maps', `{ vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, normal), r2 = cross(normal, a); float det = dot(a, r1) * faceDirection; vec2 g = vec2(dFdx(weaveH), dFdy(weaveH)) * ${bump.toFixed(4)} * smoothstep(16., 3., length(vViewPosition)); normal = normalize(abs(det) * normal - sign(det) * (g.x * r1 + g.y * r2)); }`);
} });

/** World position and normal of the pixel, from what the standard material already has. */
const WHERE = 'mat3 toWorld = transpose(mat3(viewMatrix)); vec3 atW = cameraPosition - toWorld * vViewPosition, upW = normalize(toWorld * normal);';
/** Baked sky visibility (scripts/bake.mjs): how much of the ambient light reaches each place. */
/** A spot under the open sky, to compare with. */
const OPEN = MISSION === 2 ? [44, 2, -108] : [0, 1, -20];
export class Sky {
  map = { value: null as THREE.Data3DTexture | null }; open = 1; private data!: Uint8Array;
  async load() {
    const b = await createImageBitmap(await (await fetch(`assets/${AO_FILE}.webp`)).blob(), { colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(b, 0, 0); const p = x.getImageData(0, 0, b.width, b.height).data; this.data = new Uint8Array(b.width * b.height); for (let i = 0; i < this.data.length; i++) this.data[i] = p[i * 4]; b.close();
    const t = new THREE.Data3DTexture(this.data as Uint8Array<ArrayBuffer>, AO.nx, AO.ny, AO.nz); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; this.map.value = t; this.open = this.raw(OPEN[0], OPEN[1], OPEN[2]);
  }
  private raw(x: number, y: number, z: number) { const i = Math.floor((x - AO.x) / AO.cell), j = Math.floor(y / AO.cell), k = Math.floor((z - AO.z) / AO.cell); return i < 0 || j < 0 || k < 0 || i >= AO.nx || j >= AO.ny || k >= AO.nz ? 1 : this.data[(k * AO.ny + j) * AO.nx + i] / 255; }
  /** 0 in a closed room, 1 under the open sky. */
  at(x: number, y: number, z: number) { return Math.min(1, this.raw(x, y, z) / this.open); }
  patch = (): Patch => ({ key: 'sky', run: (s) => { s.uniforms.skyMap = this.map; s.fragmentShader = swap(swap(s.fragmentShader, 'common', 'precision highp sampler3D; uniform sampler3D skyMap;'), 'aomap_fragment', `{ ${WHERE} vec3 q = (atW + upW * .33 - vec3(${AO.x.toFixed(3)}, 0., ${AO.z.toFixed(3)})) / vec3(${(AO.nx * AO.cell).toFixed(3)}, ${(AO.ny * AO.cell).toFixed(3)}, ${(AO.nz * AO.cell).toFixed(3)}); vec3 o = abs(q - .5); o.y = q.y - .5; float sky = clamp(texture(skyMap, q).r / ${this.open.toFixed(3)}, 0., 1.); sky = mix(sky, 1., smoothstep(.485, .5, max(o.x, max(o.y, o.z)))); sky = .12 + .88 * pow(sky, 1.2); reflectedLight.indirectDiffuse *= sky; reflectedLight.indirectSpecular *= sky * smoothstep(.1, .75, sky); }`); } });
}

/**
 * Shadows that are sharp where they touch and blur with distance, like real ones. Four wide looks at the map find how far
 * what casts the shadow is (each asks for a deeper gap), and eight more blur by that much. Replaces three's fixed blur.
 */
export function softShadows(metresPerMap: number, depth: number) {
  const c = THREE.ShaderChunk.shadowmap_pars_fragment, from = c.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), to = c.indexOf(') * 0.2;', from) + 8; if (from < 0 || to < 8) throw new Error('the shadow code of three has changed');
  THREE.ShaderChunk.shadowmap_pars_fragment = c.slice(0, from) + `
    float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2, unit = 1. / ${metresPerMap.toFixed(1)}, gap = 0.;
    for ( int i = 0; i < 4; i ++ ) { float g = float( i * i ) * .9 + .25; gap = max( gap, g * ( 1. - textureLod( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 4, phi ) * unit * ( .12 + g * .07 ), shadowCoord.z - g / ${depth.toFixed(1)} ), 0. ) ) ); }
    float blur = unit * clamp( .035 + gap * .075, .035, .6 ); shadow = 0.; if ( gap < .01 ) { for ( int i = 0; i < 3; i ++ ) shadow += textureLod( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 3, phi ) * blur, shadowCoord.z ), 0. ); shadow /= 3.; } // nothing casts here: three looks are enough
    else { for ( int i = 0; i < 8; i ++ ) shadow += textureLod( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 8, phi ) * blur, shadowCoord.z ), 0. ); shadow *= .125; }` + c.slice(to);
}

/**
 * Water on whatever faces up. `amount` 0..1 is how much of the surface is under puddles; around them it is only damp: darker and
 * smoother. The puddles fill the dark, low parts of the texture first. `shore` adds a beach that shines more towards the sea.
 */
export const wet = (amount: number, shore = false): Patch => ({ key: `wet${amount}${shore}`, run: (s) => {
  s.fragmentShader = swap(swap(swap(swap(s.fragmentShader, 'common', `${NOISE}\nfloat damp, pool;`),
    'map_fragment', `{ mat3 toW = transpose(mat3(viewMatrix)); vec3 w = cameraPosition - toW * vViewPosition; float up = smoothstep(.7, .95, (toW * normalize(vNormal)).y), low = 1. - dot(diffuseColor.rgb, vec3(.33)) * 1.6, lie = fbm(w.xz * .19 + 11.) + (fbm(w.xz * 1.3) - .5) * .16 + (low - .5) * .1${shore ? ' + smoothstep(56.6, 60.2, w.z) * .5' : ''};
      float edge = ${(0.74 - amount * 0.3).toFixed(3)}; pool = smoothstep(edge, edge + .035, lie) * up; damp = max(pool, smoothstep(edge - .13, edge, lie) * up); diffuseColor.rgb *= mix(1., .5, damp) * mix(1., .55, pool); }`),
    'roughnessmap_fragment', 'roughnessFactor = mix(mix(roughnessFactor, roughnessFactor * .55, damp), .035, pool);'),
    'normal_fragment_maps', '{ vec3 flatN = normalize(vNormal); normal = normalize(mix(normal, flatN, pool * .97)); }');
} });
