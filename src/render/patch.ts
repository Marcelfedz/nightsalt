/** Small additions to three's standard material that can be stacked on the same material. */
import type * as THREE from 'three';
type Shader = Parameters<THREE.Material['onBeforeCompile']>[0];
export interface Patch { key: string; run: (s: Shader) => void }
export const swap = (code: string, chunk: string, extra: string, where: 'after' | 'before' | 'instead' = 'after') => { const c = `#include <${chunk}>`; if (!code.includes(c)) throw new Error(`no ${chunk} in the shader`); return code.replace(c, where === 'after' ? `${c}\n${extra}` : where === 'before' ? `${extra}\n${c}` : extra); };
export function patch<M extends THREE.Material>(m: M, ...add: Patch[]) {
  const list = (m.userData.patches ??= []) as Patch[]; list.push(...add); m.onBeforeCompile = (s) => { for (const p of list) p.run(s); }; m.customProgramCacheKey = () => list.map((p) => p.key).join('|'); m.needsUpdate = true; return m;
}
export const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);} float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*9.1)*.08;}`;
/** The same normal map again, much finer, where the camera is close: a wall at arm's length keeps its grain. */
export const detail = (times = 5.3, power = 0.75): Patch => ({ key: `detail${times},${power}`, run: (s) => { s.fragmentShader = swap(s.fragmentShader, 'normal_fragment_maps', `{ float near = smoothstep(7., 1., length(vViewPosition)); if (near > 0.) { vec2 g = (texture2D(normalMap, vNormalMapUv * ${times.toFixed(2)} + .37).xy * 2. - 1.) * normalScale * near * ${power.toFixed(2)}; normal = normalize(normal + tbn[0] * g.x + tbn[1] * g.y); } }`); } });
/** Cloth weave for skinned bodies that have no texture layout: projected from the resting pose along three axes. */
export const weave = (map: THREE.Texture, scale: number, bump: number): Patch => ({ key: `weave${scale},${bump}`, run: (s) => {
  s.uniforms.weaveMap = { value: map }; s.vertexShader = swap(swap(s.vertexShader, 'common', 'varying vec3 vRest; varying vec3 vRestN;'), 'begin_vertex', 'vRest = position; vRestN = normal;');
  s.fragmentShader = swap(swap(swap(s.fragmentShader, 'common', `varying vec3 vRest; varying vec3 vRestN; uniform sampler2D weaveMap;\nfloat weaveAt() { vec3 w = pow(abs(normalize(vRestN)), vec3(4.)); w /= w.x + w.y + w.z; vec3 p = vRest * ${scale.toFixed(3)}; return texture2D(weaveMap, p.yz).r * w.x + texture2D(weaveMap, p.xz).r * w.y + texture2D(weaveMap, p.xy).r * w.z; }\nfloat weaveH;`), 'map_fragment', 'weaveH = weaveAt(); diffuseColor.rgb *= .62 + .76 * weaveH;'), 'normal_fragment_maps', `{ vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, normal), r2 = cross(normal, a); float det = dot(a, r1) * faceDirection; vec2 g = vec2(dFdx(weaveH), dFdy(weaveH)) * ${bump.toFixed(4)} * smoothstep(16., 3., length(vViewPosition)); normal = normalize(abs(det) * normal - sign(det) * (g.x * r1 + g.y * r2)); }`);
} });
