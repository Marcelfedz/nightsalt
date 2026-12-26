/**
 * Light that can be seen in the air. The scene is drawn to a picture with its depth; a small second pass walks from the eye to each
 * surface, asking at every step whether the sun reaches it, and adds what the dust and the sea haze would scatter towards the camera.
 * The last pass joins both and applies the ACES film curve.
 */
import * as THREE from 'three';
import { AO } from '../sim/aogrid.ts';
import { LAMPS, SUN } from './world.ts';
const STEPS = 11, FAR = 46, VERT = 'varying vec2 uv0; void main() { uv0 = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
export class Volume {
  private main: THREE.WebGLRenderTarget; private air: THREE.WebGLRenderTarget; private quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private scene = new THREE.Scene(); private cam = new THREE.Camera(); private march: THREE.ShaderMaterial; private join: THREE.ShaderMaterial;
  constructor(sky: { value: THREE.Data3DTexture | null }, open: number) {
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.air = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    const three = (n: number) => Array.from({ length: n }, () => new THREE.Vector3());
    this.march = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VERT, uniforms: { depth: { value: this.main.depthTexture }, sunMap: { value: null }, sunMatrix: { value: new THREE.Matrix4() }, unproject: { value: new THREE.Matrix4() }, world: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, sunDir: { value: SUN }, sunColour: { value: new THREE.Color() }, skyMap: sky, lampAt: { value: three(LAMPS) }, lampColour: { value: three(LAMPS) }, lampReach: { value: Array(LAMPS).fill(1) }, shift: { value: 0 } },
      fragmentShader: `precision highp sampler3D; precision highp sampler2DShadow; varying vec2 uv0; uniform sampler2D depth; uniform sampler2DShadow sunMap; uniform sampler3D skyMap; uniform mat4 sunMatrix, unproject, world; uniform vec3 eye, sunDir, sunColour, lampAt[${LAMPS}], lampColour[${LAMPS}]; uniform float lampReach[${LAMPS}], shift;
        void main() {
          vec4 v = unproject * vec4(uv0 * 2. - 1., texture2D(depth, uv0).r * 2. - 1., 1.); v.xyz /= v.w; vec3 ray = (world * vec4(v.xyz, 0.)).xyz; float whole = length(ray), len = min(whole, ${FAR.toFixed(1)}); ray /= whole;
          float c = dot(ray, sunDir), g = .62, phase = .035 + .1 * (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5), stepLen = len / ${STEPS.toFixed(1)}, jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + shift), sun = 0., lost = 1.;
          for (int i = 0; i < ${STEPS}; i++) {
            float t = (float(i) + jitter) * stepLen; vec3 p = eye + ray * t; vec3 q = (p - vec3(${AO.x.toFixed(3)}, 0., ${AO.z.toFixed(3)})) / vec3(${(AO.nx * AO.cell).toFixed(3)}, ${(AO.ny * AO.cell).toFixed(3)}, ${(AO.nz * AO.cell).toFixed(3)}); float inside = q.y < 1. && q.x > 0. && q.x < 1. && q.z > 0. && q.z < 1. ? 1. - clamp(texture(skyMap, q).r / ${open.toFixed(3)}, 0., 1.) : 0.;
            float thick = mix(.0021 * exp(-max(p.y, 0.) * .2), .085, smoothstep(.35, .8, inside)); vec4 s = sunMatrix * vec4(p, 1.); s.xyz /= s.w; float lit = all(greaterThan(s.xyz, vec3(0.))) && all(lessThan(s.xyz, vec3(1.))) ? texture(sunMap, vec3(s.xy, s.z - .001)) : 1.; lost *= exp(-thick * stepLen); sun += lit * thick * stepLen * lost;
          }
          vec3 sum = sunColour * sun * phase;
          for (int i = 0; i < ${LAMPS}; i++) { vec3 o = lampAt[i] - eye; float b = dot(o, ray), h = sqrt(max(dot(o, o) - b * b, .02)); sum += lampColour[i] * (atan((len - b) / h) + atan(b / h)) / h * .0011 * smoothstep(lampReach[i], 0., h); } // light around a lamp, exact for even air
          gl_FragColor = vec4(sum, whole);
        }` });
    this.join = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VERT, uniforms: { picture: { value: this.main.texture }, air: { value: this.air.texture }, depth: { value: this.main.depthTexture }, unproject: this.march.uniforms.unproject, texel: { value: new THREE.Vector2() }, glare: { value: 1 } },
      fragmentShader: `varying vec2 uv0; uniform sampler2D picture, air, depth; uniform mat4 unproject; uniform vec2 texel; uniform float glare;
        void main() {
          vec4 v = unproject * vec4(uv0 * 2. - 1., texture2D(depth, uv0).r * 2. - 1., 1.); float whole = length(v.xyz / v.w); vec3 sum = vec3(0.); float w = 0.;
          for (int i = 0; i < 9; i++) { vec4 a = texture2D(air, uv0 + (vec2(i % 3, i / 3) - 1.) * texel); float k = 1. / (.04 + abs(a.a - whole) / (whole + .5)); sum += a.rgb * k; w += k; } // blur the small pass, but never across an edge
          bool sky = texture2D(depth, uv0).r > .99999; sum /= w; vec3 seen = texture2D(picture, uv0).rgb; seen = mix(vec3(0.), min(seen, 60.), vec3(greaterThan(seen, vec3(0.)))); gl_FragColor = vec4(seen + sum, 1.);
          #include <tonemapping_fragment>
          if (sky) gl_FragColor.rgb = min(seen * glare + sum * .4, 1.); // the sky is a photograph: it already went through a camera
          #include <colorspace_fragment>
          gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
        }` });
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), this.march); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  size(w: number, h: number) { this.main.setSize(w, h); const a = Math.max(1, Math.round(w / 3)), b = Math.max(1, Math.round(h / 3)); this.air.setSize(a, b); this.join.uniforms.texel.value.set(1 / a, 1 / b); }
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, sun: THREE.DirectionalLight, lamps: THREE.PointLight[], tick: number) {
    renderer.setRenderTarget(this.main); renderer.clear(); renderer.render(scene, camera); const u = this.march.uniforms;
    u.sunMap.value = sun.shadow.map?.depthTexture ?? null; u.sunMatrix.value.copy(sun.shadow.matrix); u.unproject.value.copy(camera.projectionMatrixInverse); u.world.value.copy(camera.matrixWorld); u.eye.value.setFromMatrixPosition(camera.matrixWorld); u.sunColour.value.copy(sun.color).multiplyScalar(sun.intensity); u.shift.value = (tick % 8) * 0.618 % 1; lamps.forEach((l, i) => { u.lampAt.value[i].copy(l.position); u.lampColour.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity); u.lampReach.value[i] = l.distance; });
    this.quad.material = this.march; renderer.setRenderTarget(this.air); renderer.render(this.scene, this.cam); this.join.uniforms.glare.value = renderer.toneMappingExposure ** 0.75; this.quad.material = this.join; renderer.setRenderTarget(null); renderer.render(this.scene, this.cam);
  }
}
